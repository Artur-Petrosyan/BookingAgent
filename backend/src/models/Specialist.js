import mongoose from 'mongoose';

const timeSlotSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
  },
  { _id: false }
);

const exceptionSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    reason: { type: String, default: '' },
    unavailable: { type: Boolean, default: true },
  },
  { _id: false }
);

const specialistSchema = new mongoose.Schema(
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
    name: { type: String, required: true },
    description: { type: String, default: '' },
    experience: { type: String, default: '' },
    services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    schedule: [timeSlotSchema],
    exceptions: [exceptionSchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Specialist = mongoose.model('Specialist', specialistSchema);
