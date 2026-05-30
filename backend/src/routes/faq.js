import { Router } from 'express';
import { Faq } from '../models/Faq.js';
import { tenantContext } from '../middleware/tenant.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router({ mergeParams: true });

router.use(tenantContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const faqs = await Faq.find({ businessId: req.businessId, isActive: true });
    res.json({ faqs });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const faq = await Faq.create({
      ...req.body,
      businessId: req.businessId,
    });
    res.status(201).json({ faq });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const faq = await Faq.findOneAndUpdate(
      { _id: req.params.id, businessId: req.businessId },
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
      { _id: req.params.id, businessId: req.businessId },
      { isActive: false }
    );
    res.json({ ok: true });
  })
);

export default router;
