import { Router } from 'express';
import { Specialist } from '../models/Specialist.js';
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
    const filter = { businessId: getBusinessId(req), isActive: true };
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
      businessId: getBusinessId(req),
    });
    res.status(201).json({ specialist });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const specialist = await Specialist.findOneAndUpdate(
      { _id: req.params.id, businessId: getBusinessId(req) },
      { $set: req.body },
      { new: true }
    );
    if (!specialist) throw createError('Specialist not found', 404);
    res.json({ specialist });
  })
);

export default router;
