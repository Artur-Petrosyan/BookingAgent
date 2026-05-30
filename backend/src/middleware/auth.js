import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

export function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      businessId: user.businessId?.toString() || null,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const token = header.slice(7);
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub).select('-passwordHash');
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
}

export function requireBusinessAccess(req, res, next) {
  const businessId = req.params.businessId || req.body.businessId || req.query.businessId;
  if (req.user.role === 'super_admin') {
    return next();
  }
  if (req.user.role === 'business_admin') {
    if (!businessId || businessId === req.user.businessId?.toString()) {
      return next();
    }
    return res.status(403).json({ error: 'Access denied to this business' });
  }
  return res.status(403).json({ error: 'Forbidden' });
}
