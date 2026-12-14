import mongoose from 'mongoose';
import { connectDatabase } from '../config/db';
import { seedDatabase } from './seed';

await connectDatabase();
await seedDatabase();
await mongoose.disconnect();
