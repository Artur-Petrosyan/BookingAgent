import { Router } from 'express';
import { Service } from '../models/Service.js';
import { tenantContext } from '../middleware/tenant.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router({ mergeParams: true });

router.use(tenantContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const services = await Service.find({
      businessId: req.businessId,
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
      businessId: req.businessId,
    });
    res.status(201).json({ service });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, businessId: req.businessId },
      { $set: req.body },
      { new: true }
    );
    if (!service) throw createError('Service not found', 404);
    res.json({ service });
  })
);

export default router;
