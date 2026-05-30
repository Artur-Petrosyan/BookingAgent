import { Router } from 'express';
import { User } from '../models/User.js';
import { signToken, authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const login = String(email).trim();
    const loginLower = login.toLowerCase();

    let user = await User.findOne({ email: loginLower });
    if (!user && !login.includes('@')) {
      user = await User.findOne({ name: new RegExp(`^${login.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
    }
    if (!user || !user.isActive || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        businessId: user.businessId,
      },
    });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  })
);

export default router;
