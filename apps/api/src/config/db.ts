import mongoose from 'mongoose';
import { env } from './env';

export async function connectDatabase(uri = env.MONGODB_URI) {
  mongoose.set('strictQuery', true);
  // In development the database may still be starting (or downloading) alongside the API.
  const attempts = env.NODE_ENV === 'development' ? 60 : 3;
  for (let i = 1; ; i += 1) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      return;
    } catch (error) {
      if (i >= attempts) throw error;
      console.log('Waiting for MongoDB...');
    }
  }
}
