// Creates .env with random secrets the first time. Never overwrites an existing file.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const target = new URL('../.env', import.meta.url);
if (!existsSync(target)) {
  const set = (text, key, value) => text.replace(new RegExp(`^${key}=.*$`, 'm'), `${key}=${value}`);
  let env = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
  env = set(env, 'JWT_ACCESS_SECRET', randomBytes(48).toString('hex'));
  env = set(env, 'ADMIN_PASSWORD', `Udx${randomBytes(6).toString('hex')}7`);
  writeFileSync(target, env);
  console.log('Created .env. Your admin email and password are in that file.');
}