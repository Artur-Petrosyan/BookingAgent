import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

export async function connectDb() {
  mongoose.set('strictQuery', true);

  if (env.useMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const uri = memoryServer.getUri('bookinagent');
    await mongoose.connect(uri);
    console.log('[db] In-memory MongoDB (dev)');
    return;
  }

  await mongoose.connect(env.mongoUri);
  console.log('[db] MongoDB connected');
}

export async function disconnectDb() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
