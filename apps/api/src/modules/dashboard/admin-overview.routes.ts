import { Router } from 'express';
import type { AdminOverview, AdminStudentRef } from '@udvexa/shared';
import { ok } from '../../utils/http';
import { Course } from '../catalogue/catalogue.models';
import { Blog, Faculty } from '../content/content.models';
import { Enquiry } from '../enquiries/enquiry.model';
import { istDay, Lesson, LessonProgress, TestAttempt } from '../lessons/lesson.routes';
import { User } from '../users/user.model';

/**
 * The admin dashboard: students, activity, classes, tests and enquiries, all counted from the database.
 * Mounted under /admin, which only admins can reach.
 */
export const adminOverviewRoutes = Router();

const DAY = 86_400_000;
const round1 = (n: number) => Math.round(n * 10) / 10;
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : null);
const mean = (list: number[]) => (list.length ? round1(list.reduce((n, x) => n + x, 0) / list.length) : null);

adminOverviewRoutes.get('/', async (_req, res) => {
  const now = Date.now();
  const since30 = new Date(now - 30 * DAY), since7 = new Date(now - 7 * DAY);

  const [students, courses, facultyCount, posts, newEnquiries, enquiries30, byStatus, byCourse, recentEnquiries] = await Promise.all([
    User.find({ role: 'student', isActive: true }).select('name rollNumber currentClass courses createdAt'),
    Course.find({ isPublished: true }).select('title slug'),
    Faculty.countDocuments({ isPublished: true }),
    Blog.countDocuments({ isPublished: true }),
    Enquiry.countDocuments({ status: 'new' }),
    Enquiry.find({ createdAt: { $gte: since30 } }).select('status createdAt'),
    Enquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Enquiry.aggregate([{ $group: { _id: '$interestedCourse', count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }, { $limit: 6 }]),
    Enquiry.find().sort({ createdAt: -1 }).limit(6),
  ]);
  const ref = (u: any): AdminStudentRef => ({ id: String(u._id), name: u.name, rollNumber: u.rollNumber ?? '', className: u.currentClass ?? '' });
  const studentOf = new Map(students.map((s) => [String(s._id), s]));
  const enrolledIn = (courseId: unknown) => students.filter((s) => (s.courses ?? []).some((c: unknown) => String(c) === String(courseId)));

  const lessons = await Lesson.find({ course: { $in: courses.map((c) => c._id) }, isPublished: true, kind: { $in: ['live', 'test'] }, startsAt: { $ne: null } })
    .select('course kind title teacher startsAt durationMinutes questions marksCorrect');
  const endsAt = (l: any) => l.startsAt.getTime() + (l.durationMinutes + 30) * 60_000;
  const attempts = await TestAttempt.find({ submittedAt: { $ne: null } }).select('lesson user score submittedAt');
  const progress = await LessonProgress.find({ $or: [{ lastPlayedAt: { $gte: since30 } }, { completedAt: { $gte: since30 } }, { attendedLive: true }] }).select('user lesson attendedLive completedAt lastPlayedAt days');
  const studentAttempts = attempts.filter((a) => studentOf.has(String(a.user)));
  const studentProgress = progress.filter((p) => studentOf.has(String(p.user)));

  /* ---- Each student's activity, scores and attendance ---- */
  const lastActive = new Map<string, number>();
  const touch = (id: string, d?: Date | null) => { if (d && d.getTime() > (lastActive.get(id) ?? 0)) lastActive.set(id, d.getTime()); };
  for (const p of studentProgress) { touch(String(p.user), p.lastPlayedAt); touch(String(p.user), p.completedAt); }
  for (const a of studentAttempts) touch(String(a.user), a.submittedAt);

  const totalOf = (l: any) => l.questions.length * l.marksCorrect;
  const lessonById = new Map(lessons.map((l) => [String(l._id), l]));
  const percentOf = (a: any) => { const l = lessonById.get(String(a.lesson)); return l && totalOf(l) ? (a.score / totalOf(l)) * 100 : null; };
  const scoresBy = new Map<string, number[]>();
  for (const a of studentAttempts) { const p = percentOf(a); if (p !== null) scoresBy.set(String(a.user), [...(scoresBy.get(String(a.user)) ?? []), p]); }

  const held = lessons.filter((l) => l.kind === 'live' && endsAt(l) < now);
  const held30 = held.filter((l) => l.startsAt >= since30);
  const attendedSet = new Set(studentProgress.filter((p) => p.attendedLive).map((p) => `${p.user}/${p.lesson}`));
  // A class counts for a student who was enrolled in its course and had joined by then.
  const expected = (l: any) => enrolledIn(l.course).filter((s) => (s.get('createdAt')?.getTime() ?? 0) <= l.startsAt.getTime() + DAY);
  const attendanceOf = (list: any[]) => {
    let due = 0, came = 0;
    for (const l of list) for (const s of expected(l)) { due++; if (attendedSet.has(`${s._id}/${l._id}`)) came++; }
    return pct(came, due);
  };

  /* ---- 30 days of activity, India time ---- */
  const dayKeys = Array.from({ length: 30 }, (_, i) => istDay(new Date(now - (29 - i) * DAY)));
  const activeByDay = new Map<string, Set<string>>(dayKeys.map((d) => [d, new Set()]));
  for (const p of studentProgress) for (const d of p.days as string[]) activeByDay.get(d)?.add(String(p.user));
  for (const a of studentAttempts) activeByDay.get(istDay(a.submittedAt))?.add(String(a.user));
  const countBy = (dates: Date[]) => { const m = new Map<string, number>(); for (const d of dates) { const k = istDay(d); m.set(k, (m.get(k) ?? 0) + 1); } return m; };
  const enquiriesByDay = countBy(enquiries30.map((e) => e.get('createdAt')));
  const signupsByDay = countBy(students.map((s) => s.get('createdAt')).filter((d) => d >= since30));

  /* ---- Today's classes and tests ---- */
  const today = istDay(new Date(now));
  const courseTitle = (id: unknown) => courses.find((c) => String(c._id) === String(id))?.title ?? '';
  const todays: AdminOverview['today'] = lessons.filter((l) => istDay(l.startsAt) === today).sort((a, b) => a.startsAt - b.startsAt).map((l) => {
    const start = l.startsAt.getTime();
    const state = l.kind === 'test' ? (start > now ? 'upcoming' : 'open') : endsAt(l) < now ? 'ended' : start - 15 * 60_000 <= now ? 'live' : 'upcoming';
    const count = l.kind === 'test' ? studentAttempts.filter((a) => String(a.lesson) === String(l._id)).length : studentProgress.filter((p) => p.attendedLive && String(p.lesson) === String(l._id)).length;
    return { id: String(l._id), kind: l.kind, title: l.title, course: courseTitle(l.course), startsAt: l.startsAt.toISOString(), durationMinutes: l.durationMinutes, teacher: l.teacher, state, count, enrolled: enrolledIn(l.course).length };
  });

  /* ---- Tests already opened, latest first ---- */
  const recentTests: AdminOverview['recentTests'] = lessons.filter((l) => l.kind === 'test' && l.startsAt.getTime() <= now).sort((a, b) => b.startsAt - a.startsAt).slice(0, 6).map((l) => {
    const list = studentAttempts.filter((a) => String(a.lesson) === String(l._id)).sort((a, b) => b.score - a.score);
    const top = list[0] && studentOf.get(String(list[0].user));
    return {
      id: String(l._id), title: l.title, course: courseTitle(l.course), startsAt: l.startsAt.toISOString(), takers: list.length, enrolled: enrolledIn(l.course).length,
      average: mean(list.map((a) => (totalOf(l) ? (a.score / totalOf(l)) * 100 : 0))), topper: top ? { ...ref(top), score: list[0].score, total: totalOf(l) } : null,
    };
  });

  /* ---- Top students by total test score ---- */
  const points = new Map<string, { points: number; tests: number }>();
  for (const a of studentAttempts) { const p = points.get(String(a.user)) ?? { points: 0, tests: 0 }; points.set(String(a.user), { points: p.points + a.score, tests: p.tests + 1 }); }
  const topStudents = [...points].sort((a, b) => b[1].points - a[1].points || b[1].tests - a[1].tests).slice(0, 8)
    .map(([id, p]) => ({ ...ref(studentOf.get(id)), ...p, average: mean(scoresBy.get(id) ?? []) ?? 0 }));

  /* ---- Enrolled students who may need a call ---- */
  const attention: AdminOverview['attention'] = [];
  for (const s of students.filter((x) => (x.courses ?? []).length)) {
    const id = String(s._id);
    const last = lastActive.get(id) ?? null;
    const avg = mean(scoresBy.get(id) ?? []);
    const theirs = held30.filter((l) => (s.courses ?? []).some((c: unknown) => String(c) === String(l.course)) && (s.get('createdAt')?.getTime() ?? 0) <= l.startsAt.getTime() + DAY);
    const att = theirs.length ? pct(theirs.filter((l) => attendedSet.has(`${id}/${l._id}`)).length, theirs.length) : null;
    const joinedLongAgo = (s.get('createdAt')?.getTime() ?? now) < now - 7 * DAY;
    const reason = joinedLongAgo && (last === null || last < now - 7 * DAY) ? 'inactive' : avg !== null && avg < 40 && (scoresBy.get(id)?.length ?? 0) >= 2 ? 'low-score' : att !== null && theirs.length >= 3 && att < 50 ? 'absent' : null;
    if (reason) attention.push({ ...ref(s), reason, lastActive: last ? new Date(last).toISOString() : null, average: avg, attendance: att });
  }
  attention.sort((a, b) => (a.lastActive ?? '').localeCompare(b.lastActive ?? ''));

  /* ---- Per course ---- */
  const courseRows: AdminOverview['courses'] = courses.map((c) => {
    const mine = lessons.filter((l) => String(l.course) === String(c._id));
    const tests = new Set(mine.filter((l) => l.kind === 'test').map((l) => String(l._id)));
    const scores = studentAttempts.filter((a) => tests.has(String(a.lesson))).map(percentOf).filter((p): p is number => p !== null);
    return {
      id: String(c._id), title: c.title, slug: c.slug, enrolled: enrolledIn(c._id).length,
      held30d: mine.filter((l) => held30.includes(l)).length, attendance: attendanceOf(mine.filter((l) => held30.includes(l))), avgScore: mean(scores),
      upcoming: mine.filter((l) => l.startsAt.getTime() > now && l.startsAt.getTime() < now + 7 * DAY).length,
    };
  }).sort((a, b) => b.enrolled - a.enrolled || a.title.localeCompare(b.title));

  const attempts30 = studentAttempts.filter((a) => a.submittedAt >= since30);
  const data: AdminOverview = {
    kpis: {
      students: students.length, newStudents30d: students.filter((s) => s.get('createdAt') >= since30).length, enrolled: students.filter((s) => (s.courses ?? []).length).length,
      active7d: [...lastActive.values()].filter((t) => t >= since7.getTime()).length,
      newEnquiries, enquiries30d: enquiries30.length, enrolledFromEnquiries30d: enquiries30.filter((e) => e.status === 'enrolled').length,
      tests30d: attempts30.length, avgScore30d: mean(attempts30.map(percentOf).filter((p): p is number => p !== null)), attendance30d: attendanceOf(held30),
      lectures7d: studentProgress.filter((p) => !p.attendedLive && p.completedAt && p.completedAt >= since7).length,
      courses: courses.length, faculty: facultyCount, posts,
    },
    daily: dayKeys.map((date) => ({ date, activeStudents: activeByDay.get(date)!.size, enquiries: enquiriesByDay.get(date) ?? 0, signups: signupsByDay.get(date) ?? 0 })),
    today: todays, recentTests, topStudents, attention: attention.slice(0, 8), courses: courseRows,
    enquiries: { byStatus: byStatus.map((i) => ({ label: i._id, count: i.count })), byCourse: byCourse.map((i) => ({ label: i._id, count: i.count })), recent: recentEnquiries as any },
  };
  res.set('Cache-Control', 'private, no-store');
  ok(res, data);
});
