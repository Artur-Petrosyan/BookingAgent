import { Router } from 'express';
import { Conversation } from '../models/Conversation.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import { adminReply } from '../services/conversationService.js';
import { getChannelAdapter } from '../channels/index.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

function getBusinessId(req) {
  if (req.user.role === 'business_admin') return req.user.businessId;
  return req.params.businessId;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = { businessId: getBusinessId(req) };
    if (req.query.status) filter.status = req.query.status;
    const conversations = await Conversation.find(filter)
      .populate('clientId', 'name phone email')
      .sort({ lastMessageAt: -1 })
      .limit(100);
    res.json({ conversations });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      businessId: getBusinessId(req),
    }).populate('clientId', 'name phone email stats');
    if (!conversation) throw createError('Conversation not found', 404);
    res.json({ conversation });
  })
);

router.post(
  '/:id/reply',
  asyncHandler(async (req, res) => {
    const { content } = req.body;
    if (!content) throw createError('content required');

    const conversation = await adminReply(
      req.params.id,
      req.user._id.toString(),
      content
    );

    const adapter = getChannelAdapter(conversation.channel);
    if (adapter) {
      await adapter.sendMessage({
        channelUserId: conversation.channelUserId,
        businessId: conversation.businessId,
        text: content,
      });
    }

    res.json({ conversation });
  })
);

router.post(
  '/:id/resolve-handoff',
  asyncHandler(async (req, res) => {
    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, businessId: getBusinessId(req) },
      { status: 'active', handoffReason: '' },
      { new: true }
    );
    if (!conversation) throw createError('Conversation not found', 404);
    res.json({ conversation });
  })
);

export default router;
