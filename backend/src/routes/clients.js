import { Router } from 'express';
import { Client } from '../models/Client.js';
import { Booking } from '../models/Booking.js';
import { tenantContext } from '../middleware/tenant.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router({ mergeParams: true });

router.use(tenantContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const clients = await Client.find({ businessId: req.businessId })
      .sort({ updatedAt: -1 })
      .limit(200);
    res.json({ clients });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const client = await Client.findOne({
      _id: req.params.id,
      businessId: req.businessId,
    });
    if (!client) throw createError('Client not found', 404);

    const bookings = await Booking.find({ clientId: client._id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ client, bookings });
  })
);

export default router;
