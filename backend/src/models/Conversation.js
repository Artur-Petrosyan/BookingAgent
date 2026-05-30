import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant', 'admin', 'system'],
      required: true,
    },
    content: { type: String, required: true },
    channel: { type: String, default: 'web' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const conversationSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
    },
    channel: {
      type: String,
      enum: ['telegram', 'instagram', 'whatsapp', 'facebook', 'web'],
      required: true,
    },
    channelUserId: { type: String, required: true, index: true },
    messages: [messageSchema],
    status: {
      type: String,
      enum: ['active', 'handoff', 'closed'],
      default: 'active',
      index: true,
    },
    handoffReason: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

conversationSchema.index({ businessId: 1, channel: 1, channelUserId: 1 }, { unique: true });

export const Conversation = mongoose.model('Conversation', conversationSchema);
