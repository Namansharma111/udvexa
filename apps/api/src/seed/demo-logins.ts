/**
 * Creates (or resets) one demo admin and one demo student, with fresh random passwords,
 * and writes them to DEMO-LOGINS.txt at the project root. That file is git-ignored.
 *
 *   npm run demo:logins -w @udvexa/api
 *
 * Running it again gives both accounts new passwords. To remove them, deactivate or delete
 * them in Admin → Students and staff.
 */
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db';
import { env } from '../config/env';
import { hashPassword } from '../modules/auth/auth.service';
import { Session } from '../modules/auth/session.model';
import { Course } from '../modules/catalogue/catalogue.models';
import { User } from '../modules/users/user.model';

if (env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  console.error('Refusing to create demo logins in production. Pass --force if you really mean it.');
  process.exit(1);
}

// Easy to read aloud and type: no 0/O or 1/l, with a symbol and a digit.
const word = () => Array.from(randomBytes(10), (b) => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 54]).join('');
const password = () => `${word().slice(0, 5)}-${word().slice(0, 5)}-${2 + (randomBytes(1)[0] % 8)}`;

await connectDatabase();
const course = await Course.findOne({ slug: 'jee-class-11', isPublished: true }) ?? await Course.findOne({ isPublished: true }).sort({ createdAt: 1 });

const accounts = [
  { label: 'Admin dashboard', url: '/admin', name: 'Demo Admin', email: 'demo-admin@udvexa.test', mobile: '9000000101', role: 'admin' as const, currentClass: '', courses: [] as mongoose.Types.ObjectId[] },
  { label: 'Student dashboard', url: '/dashboard', name: 'Demo Student', email: 'demo-student@udvexa.test', mobile: '9000000102', role: 'student' as const, currentClass: 'Class 11', courses: course ? [course._id as mongoose.Types.ObjectId] : [] },
];

const lines = [
  'Udvexa demo logins. Keep this file private: anyone with it can sign in.',
  `Created ${new Date().toISOString()}. Running the script again changes both passwords.`,
  '',
];
for (const a of accounts) {
  const pass = password();
  const existing = await User.findOne({ email: a.email });
  const fields = { name: a.name, mobile: a.mobile, role: a.role, currentClass: a.currentClass, isActive: true, passwordHash: await hashPassword(pass) };
  let user;
  if (existing) {
    existing.set(fields);
    if (a.role === 'student' && course && !existing.courses.some((c) => String(c) === String(course._id))) existing.courses.push(course._id);
    user = await existing.save();
    await Session.deleteMany({ user: user._id }); // Old sign-ins stop working with the old password.
  } else {
    user = await User.create({ ...fields, email: a.email, courses: a.courses });
  }
  lines.push(`${a.label}  (open ${a.url} after logging in)`, `  Email:    ${a.email}`, `  Mobile:   ${a.mobile}`, `  Password: ${pass}`, ...(a.role === 'student' ? [`  Roll no.: ${user.rollNumber ?? '(given on first visit)'}`, `  Course:   ${course?.title ?? 'none published yet'}`] : []), '');
}

const file = fileURLToPath(new URL('../../../../DEMO-LOGINS.txt', import.meta.url));
writeFileSync(file, lines.join('\n'), { mode: 0o600 });
console.log(`Demo admin and demo student are ready. Logins written to ${file}`);
await mongoose.disconnect();
