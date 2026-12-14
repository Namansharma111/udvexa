import mongoose from 'mongoose';
import { createApp } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';
import { CourseCategory } from './modules/catalogue/catalogue.models';
import { syncEnquiryForms } from './modules/forms/form.service';
import { seedDatabase, upgradeDatabase } from './seed/seed';

await connectDatabase();
// A fresh development database fills itself. In production, run the seed on purpose: npm run start:seed
if (env.NODE_ENV === 'development') await ((await CourseCategory.exists({})) ? upgradeDatabase() : seedDatabase());
// Enquiries made before the "Forms filled" page existed are copied into it once.
await syncEnquiryForms().catch((error) => console.error('Could not copy old enquiries to Forms filled:', error));

const server = createApp().listen(env.PORT, () => {
  console.log(`API ready: http://localhost:${env.PORT}/api/v1   Docs: http://localhost:${env.PORT}/api/docs`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(async () => { await mongoose.disconnect(); process.exit(0); });
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
