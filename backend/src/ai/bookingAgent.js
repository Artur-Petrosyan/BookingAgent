import { Agent } from '@mastra/core/agent';
import { Faq } from '../models/Faq.js';
import { Service } from '../models/Service.js';
import { Branch } from '../models/Branch.js';
import { createBookingTools } from './tools.js';
import { getChatModel } from './modelProvider.js';

const BASE_INSTRUCTIONS = `You are a booking assistant for a specific business.

LANGUAGE: Always reply in the SAME language as the user's last message. If the user writes in Russian, answer in Russian.

ANSWERING FACTUAL QUESTIONS (services, prices, duration, address, branches, FAQ):
- Use ONLY the "BUSINESS DATA" provided below in this prompt.
- Copy names, prices and currency EXACTLY as given. Do NOT translate names, do NOT convert or invent prices/currency, do NOT add services that are not listed.
- If the requested info is not in BUSINESS DATA, say you don't have it and offer human handoff.

BOOKING (real-time only): use checkAvailability before offering times, then reserveBooking. Collect client name, phone and email before reserving. If no slots, suggest alternatives or use addToWaitlist.

HUMAN HANDOFF: use requestHumanHandoff when the user explicitly asks for a human, on repeated failures, or on booking errors.

Be concise and friendly. Never describe calling a tool in text — either call it or answer from BUSINESS DATA.`;

export async function buildBusinessContext(businessId) {
  const [faqs, services, branches] = await Promise.all([
    Faq.find({ businessId, isActive: true }).select('question answer').limit(20).lean(),
    Service.find({ businessId, isActive: true })
      .select('name description price durationMinutes')
      .limit(50)
      .lean(),
    Branch.find({ businessId, isActive: true }).select('name address').limit(20).lean(),
  ]);

  const servicesText = services.length
    ? services
        .map(
          (s) =>
            `- ${s.name} — ${s.price} (${s.durationMinutes} мин)${s.description ? `: ${s.description}` : ''}`
        )
        .join('\n')
    : 'нет данных';

  const branchesText = branches.length
    ? branches.map((b) => `- ${b.name}: ${b.address}`).join('\n')
    : 'нет данных';

  const faqText = faqs.length
    ? faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join('\n\n')
    : 'нет данных';

  return `SERVICES (name — price (duration)):\n${servicesText}\n\nBRANCHES:\n${branchesText}\n\nFAQ:\n${faqText}`;
}

function createBookingAgent(businessId, businessName, businessData, tools, model) {
  return new Agent({
    id: `booking-agent-${businessId}`,
    name: `${businessName} Booking Agent`,
    instructions: `${BASE_INSTRUCTIONS}\n\nBusiness: ${businessName}\n\n=== BUSINESS DATA ===\n${businessData}\n=== END BUSINESS DATA ===`,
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

  const businessData = await buildBusinessContext(businessId);
  const tools = createBookingTools(ctx);
  const agent = createBookingAgent(businessId, business.name, businessData, tools, model);

  const messages = [
    ...history.slice(-10).map((m) => ({
      role: m.role === 'admin' ? 'assistant' : m.role,
      content: m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  try {
    const result = await agent.generate(messages, { maxSteps: 5 });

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
