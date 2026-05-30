import { Router } from 'express';
import { Booking } from '../models/Booking.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import {
  createReservation,
  cancelBooking,
  rescheduleBooking,
  markAttendance,
} from '../services/bookingService.js';
import { getAvailableSlots } from '../services/slotService.js';
import {
  notifyClient,
  buildConfirmationMessage,
} from '../services/notificationService.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

function getBusinessId(req) {
  if (req.user.role === 'business_admin') return req.user.businessId;
  return req.params.businessId;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const businessId = getBusinessId(req);
    const filter = { businessId };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.from || req.query.to) {
      filter['services.0.startAt'] = {};
      if (req.query.from) filter['services.0.startAt'].$gte = new Date(req.query.from);
      if (req.query.to) filter['services.0.startAt'].$lte = new Date(req.query.to);
    }

    const bookings = await Booking.find(filter)
      .populate('clientId', 'name phone email stats')
      .sort({ 'services.0.startAt': 1 });
    res.json({ bookings });
  })
);

router.get(
  '/slots',
  asyncHandler(async (req, res) => {
    const { branchId, serviceIds, date, specialistId } = req.query;
    if (!branchId || !serviceIds || !date) {
      throw createError('branchId, serviceIds, date required');
    }
    const ids = Array.isArray(serviceIds) ? serviceIds : serviceIds.split(',');
    const slots = await getAvailableSlots({
      businessId: getBusinessId(req),
      branchId,
      serviceIds: ids,
      date,
      preferredSpecialistId: specialistId,
    });
    res.json({ slots });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const businessId = getBusinessId(req);
    const booking = await createReservation({
      businessId,
      ...req.body,
      createdBy: 'admin',
    });
    res.status(201).json({ booking });
  })
);

router.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const result = await cancelBooking(req.params.id, req.body.reason);
    res.json(result);
  })
);

router.post(
  '/:id/reschedule',
  asyncHandler(async (req, res) => {
    const booking = await rescheduleBooking(req.params.id, req.body.services);
    res.json({ booking });
  })
);

router.post(
  '/:id/attendance',
  asyncHandler(async (req, res) => {
    const { attended } = req.body;
    if (typeof attended !== 'boolean') throw createError('attended boolean required');
    const booking = await markAttendance(req.params.id, attended);
    res.json({ booking });
  })
);

router.post(
  '/:id/confirm-manual',
  asyncHandler(async (req, res) => {
    const booking = await Booking.findOne({
      _id: req.params.id,
      businessId: getBusinessId(req),
    });
    if (!booking) throw createError('Booking not found', 404);
    booking.status = 'confirmed';
    booking.paymentStatus = 'paid';
    booking.confirmedAt = new Date();
    await booking.save();
    await notifyClient(booking, buildConfirmationMessage(booking));
    res.json({ booking });
  })
);

export default router;
