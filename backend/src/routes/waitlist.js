import { Router } from 'express';
import { Waitlist } from '../models/Waitlist.js';
import { tenantContext } from '../middleware/tenant.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router({ mergeParams: true });

router.use(tenantContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const entries = await Waitlist.find({
      businessId: req.businessId,
      status: 'waiting',
    })
      .populate('clientId', 'name phone')
      .populate('serviceId', 'name');
    res.json({ waitlist: entries });
  })
);

export default router;
