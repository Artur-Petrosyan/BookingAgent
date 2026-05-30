import mongoose from 'mongoose';

const clientSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    name: { type: String, default: '' },
    phone: { type: String, default: '', index: true },
    email: { type: String, default: '', lowercase: true, index: true },
    channelIds: {
      telegram: String,
      whatsapp: String,
      instagram: String,
      facebook: String,
      web: String,
    },
    stats: {
      totalBookings: { type: Number, default: 0 },
      cancellations: { type: Number, default: 0 },
      noShows: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

clientSchema.index({ businessId: 1, phone: 1 });
clientSchema.index({ businessId: 1, email: 1 });

export const Client = mongoose.model('Client', clientSchema);
