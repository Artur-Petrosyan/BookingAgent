import { Router } from 'express';
import { Branch } from '../models/Branch.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

function getBusinessId(req) {
  if (req.user.role === 'business_admin') return req.user.businessId;
  return req.params.businessId || req.body.businessId;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const businessId = getBusinessId(req);
    const branches = await Branch.find({ businessId, isActive: true });
    res.json({ branches });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const businessId = getBusinessId(req);
    const branch = await Branch.create({ ...req.body, businessId });
    res.status(201).json({ branch });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const businessId = getBusinessId(req);
    const branch = await Branch.findOneAndUpdate(
      { _id: req.params.id, businessId },
      { $set: req.body },
      { new: true }
    );
    if (!branch) throw createError('Branch not found', 404);
    res.json({ branch });
  })
);

export default router;
