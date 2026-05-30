import { Router } from 'express';
import { handleInboundMessage } from '../services/conversationService.js';
import { getChannelAdapter } from '../channels/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.post(
  '/web/:businessId/message',
  asyncHandler(async (req, res) => {
    const { businessId } = req.params;
    const { channelUserId, content, clientData } = req.body;
    const result = await handleInboundMessage({
      businessId,
      channel: 'web',
      channelUserId: channelUserId || req.body.sessionId,
      content,
      clientData,
    });

    const adapter = getChannelAdapter('web');
    res.json({
      reply: result.reply,
      handoff: result.handoff,
      conversationId: result.conversation._id,
    });
  })
);

router.post(
  '/telegram/webhook/:businessId',
  asyncHandler(async (req, res) => {
    const adapter = getChannelAdapter('telegram');
    const normalized = adapter.normalizeInbound(req.body);
    const result = await handleInboundMessage({
      businessId: req.params.businessId,
      channel: 'telegram',
      ...normalized,
    });

    if (result.reply) {
      await adapter.sendMessage({
        channelUserId: normalized.channelUserId,
        businessId: req.params.businessId,
        text: result.reply,
      });
    }

    res.json({ ok: true });
  })
);

router.post(
  '/whatsapp/webhook/:businessId',
  asyncHandler(async (req, res) => {
    const { from, text } = req.body;
    const result = await handleInboundMessage({
      businessId: req.params.businessId,
      channel: 'whatsapp',
      channelUserId: from,
      content: text,
    });
    res.json({ reply: result.reply });
  })
);

export default router;
