import { Router } from 'express';
import { Waitlist } from '../models/Waitlist.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

function getBusinessId(req) {
  if (req.user.role === 'business_admin') return req.user.businessId;
  return req.params.businessId;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const entries = await Waitlist.find({
      businessId: getBusinessId(req),
      status: 'waiting',
    })
      .populate('clientId', 'name phone')
      .populate('serviceId', 'name');
    res.json({ waitlist: entries });
  })
);

export default router;
