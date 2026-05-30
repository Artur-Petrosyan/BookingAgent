import { Router } from 'express';
import authRoutes from './auth.js';
import businessRoutes from './businesses.js';
import branchRoutes from './branches.js';
import serviceRoutes from './services.js';
import specialistRoutes from './specialists.js';
import bookingRoutes from './bookings.js';
import faqRoutes from './faq.js';
import conversationRoutes from './conversations.js';
import clientRoutes from './clients.js';
import channelRoutes from './channels.js';
import paymentRoutes from './payments.js';
import waitlistRoutes from './waitlist.js';
import aiRoutes from './ai.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/businesses', businessRoutes);
router.use('/channels', channelRoutes);
router.use('/payments', paymentRoutes);

router.use('/tenant/branches', branchRoutes);
router.use('/tenant/services', serviceRoutes);
router.use('/tenant/specialists', specialistRoutes);
router.use('/tenant/bookings', bookingRoutes);
router.use('/tenant/faq', faqRoutes);
router.use('/tenant/conversations', conversationRoutes);
router.use('/tenant/clients', clientRoutes);
router.use('/tenant/waitlist', waitlistRoutes);
router.use('/tenant/ai', aiRoutes);

export default router;
