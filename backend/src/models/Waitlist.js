import mongoose from 'mongoose';

const waitlistSchema = new mongoose.Schema(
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
      required: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
    preferredDate: { type: String, required: true },
    preferredSpecialistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialist',
    },
    status: {
      type: String,
      enum: ['waiting', 'notified', 'fulfilled', 'cancelled'],
      default: 'waiting',
    },
    notifiedAt: { type: Date },
  },
  { timestamps: true }
);

export const Waitlist = mongoose.model('Waitlist', waitlistSchema);
