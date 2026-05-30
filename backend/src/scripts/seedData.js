import { User } from '../models/User.js';
import { Business } from '../models/Business.js';
import { Branch } from '../models/Branch.js';
import { Service } from '../models/Service.js';
import { Specialist } from '../models/Specialist.js';
import { Faq } from '../models/Faq.js';

export async function runSeed({ reset = true } = {}) {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Business.deleteMany({}),
      Branch.deleteMany({}),
      Service.deleteMany({}),
      Specialist.deleteMany({}),
      Faq.deleteMany({}),
    ]);
  }

  const superHash = await User.hashPassword('superadmin123');
  await User.create({
    email: 'super@bookin.local',
    passwordHash: superHash,
    name: 'Super Admin',
    role: 'super_admin',
  });

  const business = await Business.create({
    name: 'Demo Beauty Studio',
    status: 'active',
    timezone: 'Europe/Moscow',
  });

  const adminHash = await User.hashPassword('admin123');
  await User.create({
    email: 'admin@demo.local',
    passwordHash: adminHash,
    name: 'Demo Admin',
    role: 'business_admin',
    businessId: business._id,
  });

  const arturHash = await User.hashPassword('1234');
  await User.create({
    email: 'artur@bookin.local',
    passwordHash: arturHash,
    name: 'Artur',
    role: 'business_admin',
    businessId: business._id,
  });

  const branch = await Branch.create({
    businessId: business._id,
    name: 'Центральный салон',
    address: 'ул. Примерная, 1',
  });

  const haircut = await Service.create({
    businessId: business._id,
    name: 'Стрижка',
    description: 'Классическая стрижка',
    price: 2500,
    durationMinutes: 45,
  });

  const coloring = await Service.create({
    businessId: business._id,
    name: 'Окрашивание',
    description: 'Полное окрашивание',
    price: 5000,
    durationMinutes: 90,
  });

  await Specialist.create({
    businessId: business._id,
    branchId: branch._id,
    name: 'Анна Иванова',
    description: 'Стилист с 8-летним опытом',
    experience: '8 лет',
    services: [haircut._id, coloring._id],
    schedule: [
      { dayOfWeek: 1, startTime: '09:00', endTime: '18:00' },
      { dayOfWeek: 2, startTime: '09:00', endTime: '18:00' },
      { dayOfWeek: 3, startTime: '09:00', endTime: '18:00' },
      { dayOfWeek: 4, startTime: '09:00', endTime: '18:00' },
      { dayOfWeek: 5, startTime: '09:00', endTime: '18:00' },
    ],
    exceptions: [],
  });

  await Faq.create([
    {
      businessId: business._id,
      question: 'Какие способы оплаты?',
      answer: 'Оплата по внешней ссылке после бронирования (карта, PayPal и др.).',
    },
    {
      businessId: business._id,
      question: 'Можно ли отменить запись?',
      answer: 'Да, напишите нам в чат за 24 часа до визита.',
    },
    {
      businessId: business._id,
      question: 'Где вы находитесь?',
      answer: 'ул. Примерная, 1 — филиал «Центральный салон».',
    },
  ]);

  console.log('[seed] Demo data ready');
  console.log('  admin@demo.local / admin123');
  console.log('  Business ID:', business._id.toString());

  return business;
}
