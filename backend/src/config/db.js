import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServerInstance = null;

export async function connectDB() {
  mongoose.set('strictQuery', true);

  if (env.mongoUri) {
    await mongoose.connect(env.mongoUri);
    console.log(`[DB] Connected to MongoDB at ${mongoose.connection.host}`);
    return { mode: 'external', uri: env.mongoUri };
  }

  if (env.useInMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServerInstance = await MongoMemoryServer.create({
      instance: { dbName: 'rentnest' },
    });
    const uri = memoryServerInstance.getUri();
    await mongoose.connect(uri);
    console.log('[DB] Connected to in-memory MongoDB server (dev mode)');
    return { mode: 'memory', uri };
  }

  throw new Error(
    'No MONGO_URI provided and USE_IN_MEMORY_DB is disabled. Please set MONGO_URI in backend/.env.'
  );
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
