import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

//Unknown fields in a query are removed instead of being passed to MongoDB.
mongoose.set('strictQuery', true);

export async function connectDatabase() {
  //Give up to 10 seconds, instead of the default 30, when the database cannot be reached.
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10_000 });
  logger.info('MongoDB connected');
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
