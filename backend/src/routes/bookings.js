import { Router } from 'express';
import { Booking } from '../models/Booking.js';
import { tenantContext } from '../middleware/tenant.js';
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

router.use(tenantContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = { businessId: req.businessId };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.from || req.query.to) {
      filter['services.0.startAt'] = {};
      if (req.query.from) filter['services.0.startAt'].$gte = new Date(req.query.from);
      if (req.query.to) filter['services.0.startAt'].$lte = new Date(req.query.to);
    }

    const limit = Math.min(Number(req.query.limit) || 100, 200);
    const skip = Math.max(Number(req.query.skip) || 0, 0);

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('clientId', 'name phone email stats')
        .sort({ 'services.0.startAt': 1 })
        .skip(skip)
        .limit(limit),
      Booking.countDocuments(filter),
    ]);
    res.json({ bookings, total, limit, skip });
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
      businessId: req.businessId,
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
    const { branchId, clientId, conversationId, services } = req.body;
    if (!branchId) throw createError('branchId required');
    if (!clientId) throw createError('clientId required');
    if (!Array.isArray(services) || services.length === 0) {
      throw createError('services must be a non-empty array');
    }
    const booking = await createReservation({
      businessId: req.businessId,
      branchId,
      clientId,
      conversationId,
      services,
      createdBy: 'admin',
    });
    res.status(201).json({ booking });
  })
);

router.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const result = await cancelBooking(req.params.id, req.businessId, req.body.reason);
    res.json(result);
  })
);

router.post(
  '/:id/reschedule',
  asyncHandler(async (req, res) => {
    const booking = await rescheduleBooking(req.params.id, req.businessId, req.body.services);
    res.json({ booking });
  })
);

router.post(
  '/:id/attendance',
  asyncHandler(async (req, res) => {
    const { attended } = req.body;
    if (typeof attended !== 'boolean') throw createError('attended boolean required');
    const booking = await markAttendance(req.params.id, req.businessId, attended);
    res.json({ booking });
  })
);

router.post(
  '/:id/confirm-manual',
  asyncHandler(async (req, res) => {
    const booking = await Booking.findOne({
      _id: req.params.id,
      businessId: req.businessId,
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
