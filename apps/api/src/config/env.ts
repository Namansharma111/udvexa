import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

// Find the nearest .env above this file, whether running from source or from the bundle.
let dir = dirname(fileURLToPath(import.meta.url));
while (!existsSync(join(dir, '.env')) && dirname(dir) !== dir) dir = dirname(dir);
dotenv.config({ path: join(dir, '.env'), quiet: true });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // API_PORT wins because tools that start the website often set PORT for themselves.
  API_PORT: z.coerce.number().optional(),
  PORT: z.coerce.number().default(5000),
  WEB_ORIGINS: z.string().default('http://localhost:5173').transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean)),
  WEB_URL: z.url().default('http://localhost:5173'),
  TRUST_PROXY: z.coerce.number().default(0),
  MONGODB_URI: z.string().min(1, 'is required'),
  JWT_ACCESS_SECRET: z.string().min(32, 'must be at least 32 characters. Run "npm run setup".'),
  JWT_ACCESS_TTL_MINUTES: z.coerce.number().default(15),
  REFRESH_TTL_DAYS: z.coerce.number().default(30),
  ADMIN_EMAIL: z.string().default(''),
  ADMIN_PASSWORD: z.string().default(''),
  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  MAIL_FROM: z.string().default('Udvexa <info@udvexa.com>'),
  ENQUIRY_NOTIFY_TO: z.string().default(''),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Settings problem in .env:');
  for (const issue of parsed.error.issues) console.error(`  ${issue.path.join('.')} ${issue.message}`);
  process.exit(1);
}
export const env = { ...parsed.data, PORT: parsed.data.API_PORT ?? parsed.data.PORT };
export const isProduction = env.NODE_ENV === 'production';
