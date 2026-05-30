import { Router } from 'express';
import { Specialist } from '../models/Specialist.js';
import { tenantContext } from '../middleware/tenant.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router({ mergeParams: true });

router.use(tenantContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = { businessId: req.businessId, isActive: true };
    if (req.query.branchId) filter.branchId = req.query.branchId;
    const specialists = await Specialist.find(filter).populate('services', 'name');
    res.json({ specialists });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const specialist = await Specialist.create({
      ...req.body,
      businessId: req.businessId,
    });
    res.status(201).json({ specialist });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const specialist = await Specialist.findOneAndUpdate(
      { _id: req.params.id, businessId: req.businessId },
      { $set: req.body },
      { new: true }
    );
    if (!specialist) throw createError('Specialist not found', 404);
    res.json({ specialist });
  })
);

export default router;
