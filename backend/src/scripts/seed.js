import dotenv from 'dotenv';
import { connectDb, disconnectDb } from '../config/db.js';
import { runSeed } from './seedData.js';

dotenv.config();

async function seed() {
  await connectDb();
  await runSeed({ reset: true });
  await disconnectDb();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
