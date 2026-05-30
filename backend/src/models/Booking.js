import mongoose from 'mongoose';

const bookingServiceSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    specialistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialist',
      required: true,
    },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: true,
    },
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
      required: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
    },
    services: [bookingServiceSchema],
    status: {
      type: String,
      enum: ['reserved', 'confirmed', 'cancelled', 'expired'],
      default: 'reserved',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid'],
      default: 'pending',
    },
    paymentLink: { type: String, default: '' },
    paymentProviderRef: { type: String, default: '' },
    totalPrice: { type: Number, default: 0 },
    expiresAt: { type: Date, index: true },
    confirmedAt: { type: Date },
    cancelledAt: { type: Date },
    attended: { type: Boolean, default: null },
    noShowAskedAt: { type: Date },
    reminderSentAt: { type: Date },
    createdBy: {
      type: String,
      enum: ['ai', 'admin', 'channel'],
      default: 'ai',
    },
  },
  { timestamps: true }
);

bookingSchema.index({ businessId: 1, 'services.startAt': 1 });
bookingSchema.index({ status: 1, expiresAt: 1 });

export const Booking = mongoose.model('Booking', bookingSchema);
