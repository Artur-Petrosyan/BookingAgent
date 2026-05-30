import { Client } from '../models/Client.js';
import { Conversation } from '../models/Conversation.js';
import { getChannelAdapter } from '../channels/index.js';

export async function notifyClient(booking, message) {
  const client = await Client.findById(booking.clientId).lean();
  if (!client) return;

  const conversation = booking.conversationId
    ? await Conversation.findById(booking.conversationId).lean()
    : await Conversation.findOne({ clientId: client._id }).sort({ lastMessageAt: -1 }).lean();

  if (!conversation) {
    console.log('[notify] No conversation for client', client._id, message);
    return;
  }

  const adapter = getChannelAdapter(conversation.channel);
  if (!adapter) return;

  await adapter.sendMessage({
    channelUserId: conversation.channelUserId,
    businessId: booking.businessId,
    text: message,
  });

  await Conversation.updateOne(
    { _id: conversation._id },
    {
      $push: {
        messages: {
          role: 'system',
          content: message,
          channel: conversation.channel,
        },
      },
      lastMessageAt: new Date(),
    }
  );
}

export function buildConfirmationMessage(booking) {
  const starts = booking.services.map((s) => new Date(s.startAt).toLocaleString());
  return `✅ Бронирование подтверждено!\nВремя: ${starts.join(', ')}\nСумма: ${booking.totalPrice}`;
}

export function buildReminderMessage(booking) {
  const start = new Date(booking.services[0].startAt).toLocaleString();
  return `⏰ Напоминание: ваша запись через 1 час (${start}).`;
}

export function buildPaymentLinkMessage(booking) {
  return `Для подтверждения оплатите в течение 15 минут:\n${booking.paymentLink}`;
}
