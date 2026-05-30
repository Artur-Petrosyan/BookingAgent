import { Router } from 'express';
import { Business } from '../models/Business.js';
import { User } from '../models/User.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    if (req.user.role === 'super_admin') {
      const businesses = await Business.find().sort({ createdAt: -1 });
      return res.json({ businesses });
    }
    const business = await Business.findById(req.user.businessId);
    res.json({ businesses: business ? [business] : [] });
  })
);

router.post(
  '/',
  requireRole('super_admin'),
  asyncHandler(async (req, res) => {
    const { name, adminEmail, adminPassword, adminName } = req.body;
    if (!name || !adminEmail || !adminPassword) {
      throw createError('name, adminEmail, adminPassword required');
    }

    const business = await Business.create({ name });
    const passwordHash = await User.hashPassword(adminPassword);
    await User.create({
      email: adminEmail.toLowerCase(),
      passwordHash,
      name: adminName || 'Business Admin',
      role: 'business_admin',
      businessId: business._id,
    });

    res.status(201).json({ business });
  })
);

router.patch(
  '/:id',
  requireRole('super_admin'),
  asyncHandler(async (req, res) => {
    const business = await Business.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!business) throw createError('Business not found', 404);
    res.json({ business });
  })
);

export default router;
