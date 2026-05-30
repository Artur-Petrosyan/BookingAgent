import { Router } from 'express';
import { env } from '../config/env.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import { confirmBookingByPaymentRef } from '../services/bookingService.js';
import {
  notifyClient,
  buildConfirmationMessage,
} from '../services/notificationService.js';
import { Booking } from '../models/Booking.js';

const router = Router();

function verifyWebhookSecret(req) {
  const secret = req.headers['x-webhook-secret'] || req.query.secret;
  if (secret !== env.paymentWebhookSecret) {
    throw createError('Invalid webhook secret', 401);
  }
}

router.get(
  '/status/:paymentRef',
  asyncHandler(async (req, res) => {
    const booking = await Booking.findOne({
      paymentProviderRef: req.params.paymentRef,
    }).select('status paymentStatus totalPrice services');
    if (!booking) throw createError('Not found', 404);
    res.json({ booking });
  })
);

router.post(
  '/webhook',
  asyncHandler(async (req, res) => {
    verifyWebhookSecret(req);
    const { paymentRef, provider, event } = req.body;
    if (!paymentRef) throw createError('paymentRef required');

    if (event === 'payment.completed' || event === 'checkout.session.completed') {
      const booking = await confirmBookingByPaymentRef(paymentRef);
      await notifyClient(booking, buildConfirmationMessage(booking));
      return res.json({ ok: true, bookingId: booking._id });
    }

    res.json({ ok: true, ignored: true });
  })
);

router.post(
  '/simulate/:paymentRef',
  asyncHandler(async (req, res) => {
    if (process.env.NODE_ENV === 'production') {
      throw createError('Not available in production', 403);
    }
    const booking = await confirmBookingByPaymentRef(req.params.paymentRef);
    await notifyClient(booking, buildConfirmationMessage(booking));
    res.json({ ok: true, booking });
  })
);

export default router;
