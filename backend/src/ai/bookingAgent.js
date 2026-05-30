import { Agent } from '@mastra/core/agent';
import { Faq } from '../models/Faq.js';
import { Service } from '../models/Service.js';
import { Branch } from '../models/Branch.js';
import { createBookingTools } from './tools.js';
import { getChatModel } from './modelProvider.js';

const BASE_INSTRUCTIONS = `You are a booking assistant for a specific business.
RULES (strict order):
1. FAQ first — use searchFaq before inventing any business facts.
2. Booking — use listServices, listBranches, listSpecialists, checkAvailability, reserveBooking.
3. Human handoff — use requestHumanHandoff when unsure, no FAQ answer, repeated failures, or booking errors.
NEVER hallucinate prices, hours, addresses, or policies not returned by tools.
Collect client name, phone, and email before reserving.
If no slots, suggest alternatives or addToWaitlist.
Be concise and friendly. Reply in the user's language.`;

export async function buildBusinessContext(businessId) {
  const faqs = await Faq.find({ businessId, isActive: true })
    .select('question answer')
    .limit(20)
    .lean();

  return faqs.length
    ? faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join('\n\n')
    : 'No FAQ entries loaded.';
}

function createBookingAgent(businessId, businessName, faqContext, tools, model) {
  return new Agent({
    id: `booking-agent-${businessId}`,
    name: `${businessName} Booking Agent`,
    instructions: `${BASE_INSTRUCTIONS}\n\nBusiness: ${businessName}\n\nFAQ snapshot:\n${faqContext}`,
    model,
    tools,
  });
}

async function fallbackReply(businessId, userMessage) {
  const q = userMessage.toLowerCase();
  const faqs = await Faq.find({ businessId, isActive: true }).lean();
  const match = faqs.find(
    (f) =>
      f.question.toLowerCase().includes(q) ||
      q.split(' ').some((w) => w.length > 3 && f.question.toLowerCase().includes(w))
  );
  if (match) {
    return { reply: match.answer, handoff: false };
  }

  const services = await Service.find({ businessId, isActive: true })
    .select('name price durationMinutes')
    .lean();
  const branches = await Branch.find({ businessId, isActive: true }).select('name address').lean();

  if (/услуг|service|цена|price|стоимость/i.test(userMessage)) {
    const list = services.map((s) => `• ${s.name} — ${s.price} (${s.durationMinutes} мин)`).join('\n');
    return {
      reply: `Наши услуги:\n${list || 'Список пуст. Обратитесь к администратору.'}`,
      handoff: false,
    };
  }

  if (/адрес|где|филиал|branch/i.test(userMessage)) {
    const list = branches.map((b) => `• ${b.name}: ${b.address}`).join('\n');
    return {
      reply: list || 'Адрес уточнит администратор.',
      handoff: false,
    };
  }

  if (/запис|бронь|book|время|slot/i.test(userMessage)) {
    return {
      reply:
        'Для записи укажите: услугу, желаемую дату, телефон и email. Я подберу свободное время.',
      handoff: false,
    };
  }

  return {
    reply:
      'Не могу ответить на этот вопрос. Передаю диалог администратору — он свяжется с вами.',
    handoff: true,
    reason: 'No FAQ match in fallback mode',
  };
}

export async function processMessageWithAI(ctx, userMessage, history = []) {
  const { businessId, business } = ctx;
  const model = getChatModel();

  if (!model) {
    return fallbackReply(businessId, userMessage);
  }

  const faqContext = await buildBusinessContext(businessId);
  const tools = createBookingTools(ctx);
  const agent = createBookingAgent(businessId, business.name, faqContext, tools, model);

  const messages = [
    ...history.slice(-10).map((m) => ({
      role: m.role === 'admin' ? 'assistant' : m.role,
      content: m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  try {
    const result = await agent.generate(messages);

    const steps = result.steps || [];
    for (const step of steps) {
      const toolResults = step.toolResults || [];
      for (const tr of toolResults) {
        const payload = tr.result || tr.output;
        if (tr.toolName === 'requestHumanHandoff' || payload?.handoff) {
          return {
            reply: result.text || 'Передаю вас администратору. Ожидайте ответа.',
            handoff: true,
            reason: payload?.reason || 'AI requested handoff',
          };
        }
      }
    }

    return { reply: result.text, handoff: false };
  } catch (err) {
    console.error('[ai] generate failed', err.message);
    const fallback = await fallbackReply(businessId, userMessage);
    if (!fallback.handoff) return fallback;
    return {
      reply: 'Извините, произошла ошибка. Передаю диалог администратору.',
      handoff: true,
      reason: err.message,
    };
  }
}
