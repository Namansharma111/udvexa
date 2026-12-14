import { Schema, model } from 'mongoose';
import { usatSchema, siteContentSchema } from '@udvexa/shared';
import { env } from '../config/env';
import { hashPassword } from '../modules/auth/auth.service';
import { Course, CourseCategory } from '../modules/catalogue/catalogue.models';
import { Achievement, Blog, FAQ, Faculty, Testimonial } from '../modules/content/content.models';
import { SiteContent } from '../modules/site/site.model';
import { usatContent } from './usat';
import { Lesson } from '../modules/lessons/lesson.routes';
import { User } from '../modules/users/user.model';
import { courseCards, extraPractice } from './courseCards';
import { courseDetails, faculty } from './courseDetails';
import { achievements, blogs, categories, courses, faqs, siteContent, testimonials } from './data';

/** Safe to run repeatedly: each collection is filled only when it is empty, so admin edits are never overwritten. */
export async function seedDatabase() {
  if (!(await CourseCategory.exists({}))) await CourseCategory.insertMany(categories);
  if (!(await Course.exists({}))) {
    const saved = await CourseCategory.find();
    const idOf = Object.fromEntries(saved.map((c) => [c.slug, c._id]));
    await Course.insertMany(courses.map((c, order) => ({ ...c, ...courseDetails[c.slug], category: idOf[c.category], order })));
  }
  if (!(await FAQ.exists({}))) await FAQ.insertMany(faqs.map((f, order) => ({ ...f, order })));
  if (!(await Testimonial.exists({}))) await Testimonial.insertMany(testimonials.map((t, order) => ({ ...t, order })));
  if (!(await Achievement.exists({}))) await Achievement.insertMany(achievements.map((a, order) => ({ ...a, order })));
  if (!(await Blog.exists({}))) await Blog.insertMany(blogs);
  if (!(await SiteContent.exists({ key: 'site' }))) await SiteContent.create({ key: 'site', content: siteContentSchema.parse(siteContent) });

  if (!(await User.exists({ role: 'admin' }))) {
    if (!env.ADMIN_EMAIL || env.ADMIN_PASSWORD.length < 10) {
      console.warn('No admin account created: set ADMIN_EMAIL and ADMIN_PASSWORD (10 or more characters) in .env, then run the seed again.');
    } else {
      await User.create({
        name: 'Udvexa Admin', email: env.ADMIN_EMAIL.toLowerCase(), mobile: '0000000000',
        role: 'admin', passwordHash: await hashPassword(env.ADMIN_PASSWORD),
      });
      console.log(`Admin account created for ${env.ADMIN_EMAIL}. The password is in .env.`);
    }
  }
  await upgradeDatabase();
  console.log('Seed complete.');
}

const Upgrade = model('Upgrade', new Schema({ key: { type: String, unique: true } }));
async function once(key: string, run: () => Promise<void>) {
  if (await Upgrade.exists({ key })) return;
  await run();
  await Upgrade.create({ key });
}

/** One-time additions for databases created by an earlier version. Anything already filled in is left alone. */
export async function upgradeDatabase() {
  await once('course-details', async () => {
    for (const [slug, { subjects, ...rest }] of Object.entries(courseDetails)) {
      await Course.collection.updateOne({ slug, syllabus: { $exists: false } }, { $set: { subjects, ...rest } });
    }
  });
  await once('course-cards', async () => {
    for (const [slug, c] of Object.entries(courseCards)) {
      const doc = await Course.collection.findOne({ slug, targetLabel: { $in: [null, ''] } });
      if (!doc) continue;
      const practice = (doc.practice ?? []).map((p: any) => ({ ...p, kind: /test|quiz/i.test(p.title) ? 'test' : 'material' }));
      const extra = extraPractice(slug).filter((e) => !practice.some((p: any) => p.title === e.title));
      await Course.collection.updateOne({ slug }, { $set: {
        targetLabel: c.target, startMonth: c.start, endMonth: c.end, scheduleSummary: c.schedule, badge: c.badge ?? '', objectives: c.objectives,
        'pricing.registrationFee': c.fee, practice: [...practice, ...extra],
      } });
    }
  });
  await once('usat', async () => {
    if (!(await SiteContent.exists({ key: 'usat' }))) await SiteContent.create({ key: 'usat', content: usatSchema.parse(usatContent) });
  });
  await once('demo-faculty', async () => {
    if (!(await Faculty.exists({}))) await Faculty.insertMany(faculty);
  });
  // Demo classes so the course pages show how lectures and live classes appear. No video links: those come from the admin.
  await once('demo-lessons', async () => {
    if (await Lesson.exists({})) return;
    const docs: Record<string, unknown>[] = [];
    const day = new Date(); day.setUTCHours(10, 30, 0, 0); // 4 pm in India
    for (const course of await Course.find({ isPublished: true })) {
      course.syllabus.forEach((s: any, si: number) => s.topics.slice(0, 2).forEach((topic: string, ti: number) => docs.push({
        course: course._id, kind: 'recorded', title: topic, subject: s.subject, chapter: topic, durationMinutes: 70 + ti * 15, isDemo: true, order: si * 10 + ti,
      })));
      course.syllabus.slice(0, 3).forEach((s: any, i: number) => docs.push({
        course: course._id, kind: 'live', title: `${s.subject}: ${s.topics[2] ?? s.topics[0]}`, subject: s.subject, chapter: s.topics[2] ?? s.topics[0],
        startsAt: new Date(day.getTime() + (i + 2) * 86_400_000), durationMinutes: 90, isDemo: true,
      }));
    }
    if (docs.length) await Lesson.insertMany(docs);
  });
}
