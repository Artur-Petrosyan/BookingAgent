import { Router } from 'express';
import { Faq } from '../models/Faq.js';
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
    const faqs = await Faq.find({ businessId: getBusinessId(req), isActive: true });
    res.json({ faqs });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const faq = await Faq.create({
      ...req.body,
      businessId: getBusinessId(req),
    });
    res.status(201).json({ faq });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const faq = await Faq.findOneAndUpdate(
      { _id: req.params.id, businessId: getBusinessId(req) },
      { $set: req.body },
      { new: true }
    );
    if (!faq) throw createError('FAQ not found', 404);
    res.json({ faq });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await Faq.updateOne(
      { _id: req.params.id, businessId: getBusinessId(req) },
      { isActive: false }
    );
    res.json({ ok: true });
  })
);

export default router;
