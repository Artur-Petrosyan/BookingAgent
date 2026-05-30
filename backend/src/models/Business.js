import mongoose from 'mongoose';

const businessSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
    timezone: { type: String, default: 'UTC' },
    channelConfig: {
      telegram: { botToken: String, enabled: Boolean },
      whatsapp: { token: String, enabled: Boolean },
      instagram: { token: String, enabled: Boolean },
      facebook: { pageToken: String, enabled: Boolean },
      web: { enabled: { type: Boolean, default: true } },
    },
    paymentProvider: {
      type: String,
      enum: ['stripe', 'paypal', 'idram', 'custom'],
      default: 'custom',
    },
  },
  { timestamps: true }
);

export const Business = mongoose.model('Business', businessSchema);
