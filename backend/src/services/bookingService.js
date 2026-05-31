import { v4 as uuidv4 } from 'uuid';
import { Booking } from '../models/Booking.js';
import { Service } from '../models/Service.js';
import { Client } from '../models/Client.js';
import { env } from '../config/env.js';
import { rangesOverlap } from '../utils/time.js';
import { createError } from '../middleware/errorHandler.js';

export async function validateSlotAvailability(businessId, services) {
  for (const item of services) {
    const conflicts = await Booking.find({
      businessId,
      status: { $in: ['reserved', 'confirmed'] },
      'services.specialistId': item.specialistId,
      $or: services.map((s) => ({
        'services.startAt': { $lt: new Date(s.endAt) },
        'services.endAt': { $gt: new Date(s.startAt) },
      })),
    });

    for (const booking of conflicts) {
      for (const bs of booking.services) {
        if (
          bs.specialistId.toString() === item.specialistId.toString() &&
          rangesOverlap(
            new Date(item.startAt),
            new Date(item.endAt),
            new Date(bs.startAt),
            new Date(bs.endAt)
          )
        ) {
          throw createError('Slot no longer available', 409);
        }
      }
    }
  }
}

export async function createReservation({
  businessId,
  branchId,
  clientId,
  conversationId,
  services,
  createdBy = 'ai',
}) {
  await validateSlotAvailability(businessId, services);

  const serviceDocs = await Service.find({
    _id: { $in: services.map((s) => s.serviceId) },
    businessId,
  }).lean();

  const totalPrice = serviceDocs.reduce((sum, s) => sum + s.price, 0);
  const expiresAt = new Date(Date.now() + env.reservationTtlMinutes * 60 * 1000);
  const paymentRef = uuidv4();

  const booking = await Booking.create({
    businessId,
    branchId,
    clientId,
    conversationId,
    services: services.map((s) => ({
      serviceId: s.serviceId,
      specialistId: s.specialistId,
      startAt: s.startAt,
      endAt: s.endAt,
    })),
    status: 'reserved',
    paymentStatus: 'pending',
    paymentLink: `${env.frontendUrl}/pay/${paymentRef}`,
    paymentProviderRef: paymentRef,
    totalPrice,
    expiresAt,
    createdBy,
  });

  return booking;
}

export async function confirmBookingByPaymentRef(paymentRef) {
  const booking = await Booking.findOne({ paymentProviderRef: paymentRef });
  if (!booking) throw createError('Booking not found', 404);
  if (booking.status === 'expired') throw createError('Booking expired', 410);
  if (booking.status === 'cancelled') throw createError('Booking cancelled', 410);

  booking.status = 'confirmed';
  booking.paymentStatus = 'paid';
  booking.confirmedAt = new Date();
  booking.expiresAt = undefined;
  await booking.save();

  await Client.updateOne(
    { _id: booking.clientId },
    { $inc: { 'stats.totalBookings': 1 } }
  );

  return booking;
}

export async function expireBooking(bookingId) {
  const booking = await Booking.findById(bookingId);
  if (!booking || booking.status !== 'reserved') return null;

  booking.status = 'expired';
  await booking.save();
  return booking;
}

export async function cancelBooking(bookingId, businessId, reason = '') {
  const booking = await Booking.findOne({ _id: bookingId, businessId });
  if (!booking) throw createError('Booking not found', 404);
  if (['cancelled', 'expired'].includes(booking.status)) {
    throw createError('Booking already closed', 400);
  }

  booking.status = 'cancelled';
  booking.cancelledAt = new Date();
  await booking.save();

  if (booking.paymentStatus !== 'paid') {
    await Client.updateOne(
      { _id: booking.clientId },
      { $inc: { 'stats.cancellations': 1 } }
    );
  }

  return { booking, reason };
}

export async function rescheduleBooking(bookingId, businessId, newServices) {
  const booking = await Booking.findOne({ _id: bookingId, businessId });
  if (!booking) throw createError('Booking not found', 404);
  if (!['reserved', 'confirmed'].includes(booking.status)) {
    throw createError('Cannot reschedule this booking', 400);
  }

  await validateSlotAvailability(booking.businessId, newServices);
  booking.services = newServices.map((s) => ({
    serviceId: s.serviceId,
    specialistId: s.specialistId,
    startAt: s.startAt,
    endAt: s.endAt,
  }));
  await booking.save();
  return booking;
}

export async function markAttendance(bookingId, businessId, attended) {
  const booking = await Booking.findOne({ _id: bookingId, businessId });
  if (!booking) throw createError('Booking not found', 404);

  booking.attended = attended;
  booking.noShowAskedAt = new Date();
  await booking.save();

  if (!attended) {
    await Client.updateOne(
      { _id: booking.clientId },
      { $inc: { 'stats.noShows': 1 } }
    );
  }

  return booking;
}
