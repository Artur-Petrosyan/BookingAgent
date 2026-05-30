import { Router } from 'express';
import { Branch } from '../models/Branch.js';
import { tenantContext } from '../middleware/tenant.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router({ mergeParams: true });

router.use(tenantContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const branches = await Branch.find({ businessId: req.businessId, isActive: true });
    res.json({ branches });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const branch = await Branch.create({ ...req.body, businessId: req.businessId });
    res.status(201).json({ branch });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const branch = await Branch.findOneAndUpdate(
      { _id: req.params.id, businessId: req.businessId },
      { $set: req.body },
      { new: true }
    );
    if (!branch) throw createError('Branch not found', 404);
    res.json({ branch });
  })
);

export default router;
