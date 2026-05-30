import { User } from '../models/User.js';
import { Business } from '../models/Business.js';

export async function ensureArturUser() {
  const business = await Business.findOne({ status: 'active' });
  if (!business) return;

  const existing = await User.findOne({
    $or: [{ email: 'artur@bookin.local' }, { name: /^Artur$/i }],
  });

  if (existing) {
    existing.passwordHash = await User.hashPassword('1234');
    existing.isActive = true;
    existing.businessId = business._id;
    existing.role = 'business_admin';
    await existing.save();
    console.log('[user] Artur updated — login: Artur или artur@bookin.local, пароль: 1234');
    return;
  }

  const passwordHash = await User.hashPassword('1234');
  await User.create({
    email: 'artur@bookin.local',
    passwordHash,
    name: 'Artur',
    role: 'business_admin',
    businessId: business._id,
  });
  console.log('[user] Artur создан — login: Artur или artur@bookin.local, пароль: 1234');
}
