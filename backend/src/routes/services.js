import { Router } from 'express';
import { Service } from '../models/Service.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

function getBusinessId(req) {
  if (req.user.role === 'business_admin') return req.user.businessId;
  return req.params.businessId;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const services = await Service.find({
      businessId: getBusinessId(req),
      isActive: true,
    });
    res.json({ services });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const service = await Service.create({
      ...req.body,
      businessId: getBusinessId(req),
    });
    res.status(201).json({ service });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, businessId: getBusinessId(req) },
      { $set: req.body },
      { new: true }
    );
    if (!service) throw createError('Service not found', 404);
    res.json({ service });
  })
);

export default router;
