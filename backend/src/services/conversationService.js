import { Conversation } from '../models/Conversation.js';
import { Business } from '../models/Business.js';
import { processMessageWithAI } from '../ai/bookingAgent.js';
import { findOrCreateClient } from './clientService.js';
import { broadcastToBusiness } from '../websocket/hub.js';

export async function getOrCreateConversation({
  businessId,
  channel,
  channelUserId,
  clientData = {},
}) {
  let conversation = await Conversation.findOne({
    businessId,
    channel,
    channelUserId,
  });

  if (!conversation) {
    const client = await findOrCreateClient(businessId, {
      ...clientData,
      channel,
      channelUserId,
    });

    conversation = await Conversation.create({
      businessId,
      clientId: client._id,
      channel,
      channelUserId,
      messages: [],
    });
  }

  return conversation;
}

export async function handleInboundMessage({
  businessId,
  channel,
  channelUserId,
  content,
  clientData,
}) {
  const business = await Business.findById(businessId);
  if (!business || business.status !== 'active') {
    throw new Error('Business not available');
  }

  const conversation = await getOrCreateConversation({
    businessId,
    channel,
    channelUserId,
    clientData,
  });

  conversation.messages.push({
    role: 'user',
    content,
    channel,
  });
  conversation.lastMessageAt = new Date();

  if (conversation.status === 'handoff') {
    await conversation.save();
    broadcastToBusiness(businessId, {
      type: 'conversation.message',
      conversationId: conversation._id,
      message: { role: 'user', content },
    });
    return { reply: null, handoff: true, conversation };
  }

  const history = conversation.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const aiResult = await processMessageWithAI(
    {
      businessId,
      business,
      conversation,
      channelUserId,
    },
    content,
    history
  );

  if (aiResult.handoff) {
    conversation.status = 'handoff';
    conversation.handoffReason = aiResult.reason || 'Escalation';
    conversation.messages.push({
      role: 'system',
      content: `Handoff: ${conversation.handoffReason}`,
      channel,
    });
    await conversation.save();

    broadcastToBusiness(businessId, {
      type: 'conversation.handoff',
      conversationId: conversation._id,
      reason: conversation.handoffReason,
    });

    return { reply: aiResult.reply, handoff: true, conversation };
  }

  conversation.messages.push({
    role: 'assistant',
    content: aiResult.reply,
    channel,
  });
  await conversation.save();

  broadcastToBusiness(businessId, {
    type: 'conversation.message',
    conversationId: conversation._id,
    message: { role: 'assistant', content: aiResult.reply },
  });

  return { reply: aiResult.reply, handoff: false, conversation };
}

export async function adminReply(conversationId, adminUserId, content) {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) throw new Error('Conversation not found');

  conversation.messages.push({
    role: 'admin',
    content,
    channel: conversation.channel,
    metadata: { adminUserId },
  });
  conversation.lastMessageAt = new Date();
  await conversation.save();

  broadcastToBusiness(conversation.businessId.toString(), {
    type: 'conversation.message',
    conversationId: conversation._id,
    message: { role: 'admin', content },
  });

  return conversation;
}
