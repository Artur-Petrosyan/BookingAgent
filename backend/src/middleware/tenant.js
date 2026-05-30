import { authenticate } from './auth.js';

export function resolveBusinessId(req) {
  if (req.user.role === 'business_admin') {
    return req.user.businessId;
  }
  return req.params.businessId || req.body?.businessId || req.query?.businessId;
}

export function tenantScope(req, res, next) {
  req.businessId = resolveBusinessId(req);
  next();
}

export const tenantContext = [authenticate, tenantScope];
