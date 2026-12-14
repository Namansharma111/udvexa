import { Router } from 'express';
import { weeklyGoalSchema, type BadgeTier, type DashBadge, type DashLeader, type DashScheduleItem, type DashTest, type StudentDashboard } from '@udvexa/shared';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { ok } from '../../utils/http';
import { Course } from '../catalogue/catalogue.models';
import { istDay, Lesson, LessonProgress, TestAttempt } from '../lessons/lesson.routes';
import { nextRollNumber, User } from '../users/user.model';

/**
 * Everything on the student dashboard is worked out from what the student actually did:
 * tests submitted, lectures opened and finished, live classes joined. Nothing is estimated.
 */
export const dashboardRoutes = Router();

const DAY = 86_400_000;
const round1 = (n: number) => Math.round(n * 10) / 10;
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
/** "Riya Sharma" → "Riya S.", so leaderboards never show a full name to other students. */
const shortName = (name: string) => { const [first, ...rest] = name.trim().split(/\s+/); return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first; };
/** 1, 2, 2, 4: tied scores share a rank. */
const rankIn = (scores: number[], mine: number) => 1 + scores.filter((s) => s > mine).length;
/** Share of test-takers who scored the same or lower, as in the NTA percentile. The topper gets 100. */
const percentileOf = (scores: number[], mine: number) => Math.round((scores.filter((s) => s <= mine).length / scores.length) * 100);

const LEVELS = [{ name: 'Starter', at: 0 }, { name: 'Explorer', at: 200 }, { name: 'Achiever', at: 600 }, { name: 'Scholar', at: 1500 }, { name: 'Champion', at: 3000 }];
const courseRef = (c: any) => (c ? { id: String(c._id), title: c.title, slug: c.slug, category: c.category ? { name: c.category.name, slug: c.category.slug } : null } : null);

/** Sum of test scores per active student: the basis of every rank. */
async function standings(since?: Date) {
  const match: Record<string, unknown> = { submittedAt: since ? { $gte: since } : { $ne: null } };
  const totals = await TestAttempt.aggregate([{ $match: match }, { $group: { _id: '$user', points: { $sum: '$score' }, tests: { $sum: 1 } } }]);
  const users = await User.find({ _id: { $in: totals.map((t) => t._id) }, role: 'student', isActive: true }).select('name currentClass');
  return totals.flatMap((t) => {
    const u = users.find((x) => String(x._id) === String(t._id));
    return u ? [{ id: String(u._id), name: u.name, className: u.currentClass, points: t.points as number, tests: t.tests as number }] : [];
  }).sort((a, b) => b.points - a.points || b.tests - a.tests);
}
const leaders = (list: Awaited<ReturnType<typeof standings>>, me: string, take: number): DashLeader[] => {
  const scores = list.map((s) => s.points);
  const rows = list.map((s) => ({ rank: rankIn(scores, s.points), name: shortName(s.name), className: s.className, points: s.points, tests: s.tests, isYou: s.id === me }));
  const top = rows.slice(0, take);
  const mine = rows.find((r) => r.isYou);
  return mine && !top.includes(mine) ? [...top, mine] : top;
};

dashboardRoutes.put('/goal', requireAuth, validate(weeklyGoalSchema), async (req, res) => {
  await User.updateOne({ _id: req.user!._id }, { weeklyGoal: req.body.goal });
  ok(res, { target: req.body.goal }, 'Weekly goal saved.');
});

dashboardRoutes.get('/dashboard', requireAuth, async (req, res) => {
  const me = req.user!;
  const now = Date.now();
  if (me.role === 'student' && !me.rollNumber) {
    me.rollNumber = await nextRollNumber(me.get('createdAt') ?? new Date());
    await User.updateOne({ _id: me._id }, { rollNumber: me.rollNumber });
  }
  const myId = String(me._id);

  /* ---- Courses, their classes, and what this student did ---- */
  const courses = await Course.find({ _id: { $in: me.courses ?? [] }, isPublished: true }).select('title slug category').populate({ path: 'category', select: 'name slug' });
  const courseIds = courses.map((c) => c._id);
  const lessons = await Lesson.find({ course: { $in: courseIds }, isPublished: true }).select('course kind title subject chapter teacher startsAt durationMinutes videoUrl recordingUrl isFree questions marksCorrect');
  const progress = await LessonProgress.find({ user: me._id });
  const attempts = await TestAttempt.find({ user: me._id, submittedAt: { $ne: null } }).sort({ submittedAt: 1 });
  const progressOf = (id: unknown) => progress.find((p) => String(p.lesson) === String(id));
  const attemptOf = (id: unknown) => attempts.find((a) => String(a.lesson) === String(id));
  const courseOf = (id: unknown) => courses.find((c) => String(c._id) === String(id));

  const endsAt = (l: any) => l.startsAt.getTime() + (l.durationMinutes + 30) * 60_000;
  const isLecture = (l: any) => (l.kind === 'recorded' && l.videoUrl) || (l.kind === 'live' && l.startsAt && endsAt(l) < now && l.recordingUrl);
  const lectures = lessons.filter(isLecture);
  const joined = me.get('createdAt')?.getTime() ?? 0;
  const held = lessons.filter((l) => l.kind === 'live' && l.startsAt && endsAt(l) < now && l.startsAt.getTime() >= joined - DAY).sort((a, b) => b.startsAt - a.startsAt);
  const attendedCount = held.filter((l) => progressOf(l._id)?.attendedLive).length;

  /* ---- Tests, each compared with everyone who took it ---- */
  const testLessons = await Lesson.find({ _id: { $in: attempts.map((a) => a.lesson) } }).select('title subject chapter course questions marksCorrect durationMinutes')
    .populate({ path: 'course', select: 'title slug category', populate: { path: 'category', select: 'name slug' } });
  const allScores = await TestAttempt.aggregate([{ $match: { lesson: { $in: testLessons.map((t) => t._id) }, submittedAt: { $ne: null } } }, { $group: { _id: '$lesson', scores: { $push: '$score' } } }]);
  const subjects = new Map<string, { correct: number; attempted: number }>();
  const chapters = new Map<string, { subject: string; chapter: string; correct: number; attempted: number }>();
  const taken: DashTest[] = attempts.flatMap((a) => {
    const t = testLessons.find((x) => String(x._id) === String(a.lesson));
    if (!t) return [];
    const total = t.questions.length * t.marksCorrect;
    let correct = 0, wrong = 0;
    t.questions.forEach((q: any, i: number) => { const ans = a.answers[i]; if (ans === null || ans === undefined) return; if (ans === q.answer) correct++; else wrong++; });
    const subject = t.subject || 'General';
    const s = subjects.get(subject) ?? { correct: 0, attempted: 0 };
    subjects.set(subject, { correct: s.correct + correct, attempted: s.attempted + correct + wrong });
    if (t.chapter) {
      const key = `${subject}/${t.chapter}`;
      const c = chapters.get(key) ?? { subject, chapter: t.chapter, correct: 0, attempted: 0 };
      chapters.set(key, { ...c, correct: c.correct + correct, attempted: c.attempted + correct + wrong });
    }
    const scores: number[] = allScores.find((x) => String(x._id) === String(t._id))?.scores ?? [a.score];
    return [{
      id: String(t._id), title: t.title, subject: t.subject, chapter: t.chapter, course: courseRef(t.course), date: a.submittedAt.toISOString(), score: a.score, total,
      percent: total ? round1((a.score / total) * 100) : 0, rank: rankIn(scores, a.score), of: scores.length, correct, wrong, skipped: t.questions.length - correct - wrong,
      questions: t.questions.length, average: round1(scores.reduce((n, x) => n + x, 0) / scores.length), topper: Math.max(...scores),
      percentile: percentileOf(scores, a.score), minutes: Math.max(1, Math.min(t.durationMinutes, Math.round((a.submittedAt.getTime() - a.startedAt.getTime()) / 60_000))), limit: t.durationMinutes,
    }];
  });
  const percents = taken.map((t) => t.percent);
  const half = Math.min(3, Math.floor(taken.length / 2));
  const avg = (list: number[]) => round1(list.reduce((n, x) => n + x, 0) / list.length);
  const improvement = half ? { recent: avg(percents.slice(-half)), previous: avg(percents.slice(-2 * half, -half)), change: 0 } : null;
  if (improvement) improvement.change = round1(improvement.recent - improvement.previous);
  const podium = (n: number) => taken.filter((t) => t.of >= 3 && t.rank === n).length;
  const pending = lessons.filter((l) => l.kind === 'test' && l.startsAt && l.startsAt.getTime() <= now && !attemptOf(l._id))
    .sort((a, b) => b.startsAt - a.startsAt)
    .map((l) => ({ id: String(l._id), title: l.title, subject: l.subject, startsAt: l.startsAt.toISOString(), durationMinutes: l.durationMinutes, questions: l.questions.length, course: courseRef(courseOf(l.course))! }));

  /* ---- Course progress: lectures, classes held and tests open, each done or not ---- */
  const testsOpen = lessons.filter((l) => l.kind === 'test' && l.startsAt && l.startsAt.getTime() <= now);
  const courseList = courses.map((c) => {
    const items = lessons.filter((l) => String(l.course) === String(c._id) && (isLecture(l) || held.includes(l) || testsOpen.includes(l)));
    const done = items.filter((i) => (i.kind === 'test' ? attemptOf(i._id) : progressOf(i._id)?.completedAt || progressOf(i._id)?.attendedLive)).length;
    const next = lessons.filter((l) => String(l.course) === String(c._id) && l.kind === 'live' && l.startsAt && endsAt(l) > now).sort((a, b) => a.startsAt - b.startsAt)[0];
    return { course: courseRef(c)!, total: items.length, done, percent: pct(done, items.length), nextLive: next?.startsAt.toISOString() ?? null };
  });
  const allItems = courseList.reduce((n, c) => n + c.total, 0);
  const allDone = courseList.reduce((n, c) => n + c.done, 0);
  const coursesDone = courseList.filter((c) => c.total > 0 && c.done === c.total).length;

  /* ---- Lectures ---- */
  const lectureProgress = lectures.map((l) => progressOf(l._id)).filter(Boolean);
  const completedLectures = lectureProgress.filter((p) => p.completedAt).length;
  const lastOpen = progress.filter((p) => !p.completedAt && lectures.some((l) => String(l._id) === String(p.lesson))).sort((a, b) => b.lastPlayedAt - a.lastPlayedAt)[0];
  const lastLesson = lastOpen && lectures.find((l) => String(l._id) === String(lastOpen.lesson));

  /* ---- Activity, streaks and the weekly goal, in India time ---- */
  const perDay = new Map<string, number>();
  for (const d of progress.flatMap((p) => p.days as string[])) perDay.set(d, (perDay.get(d) ?? 0) + 1);
  for (const a of attempts) { const d = istDay(a.submittedAt); perDay.set(d, (perDay.get(d) ?? 0) + 1); }
  const today = istDay(new Date(now));
  const dayBefore = (d: string) => istDay(new Date(new Date(`${d}T12:00:00+05:30`).getTime() - DAY));
  let streak = 0;
  for (let d = perDay.has(today) ? today : dayBefore(today); perDay.has(d); d = dayBefore(d)) streak++;
  let best = 0, run = 0, prev = '';
  for (const d of [...perDay.keys()].sort()) { run = prev && dayBefore(d) === prev ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  const monday = new Date(`${today}T00:00:00+05:30`);
  monday.setTime(monday.getTime() - ((new Date(`${today}T12:00:00+05:30`).getUTCDay() + 6) % 7) * DAY);
  const weekOf = (start: number) => {
    const inWeek = (d?: Date | null) => Boolean(d) && d!.getTime() >= start && d!.getTime() < start + 7 * DAY;
    return {
      start: istDay(new Date(start)),
      lectures: progress.filter((p) => !p.attendedLive && inWeek(p.completedAt)).length,
      classes: progress.filter((p) => p.attendedLive && inWeek(p.completedAt)).length,
      tests: attempts.filter((a) => inWeek(a.submittedAt)).length,
    };
  };
  const weeks = Array.from({ length: 8 }, (_, i) => weekOf(monday.getTime() - (7 - i) * 7 * DAY));
  const thisWeek = weeks[weeks.length - 1];
  // 12 full weeks ending this Sunday, for the heatmap.
  const days = Array.from({ length: 84 }, (_, i) => { const date = istDay(new Date(monday.getTime() + (i - 77) * DAY + 12 * 3600_000)); return { date, count: perDay.get(date) ?? 0 }; });

  /* ---- Ranks, level, badges ---- */
  const table = await standings();
  const scores = table.map((s) => s.points);
  const mine = table.find((s) => s.id === myId);
  const classmates = table.filter((s) => s.className && s.className === me.currentClass);
  const points = mine?.points ?? 0;
  const xp = completedLectures * 10 + attendedCount * 15 + taken.length * 20 + taken.reduce((n, t) => n + Math.max(0, t.score), 0);
  const levelAt = [...LEVELS].reverse().find((l) => xp >= l.at)!;
  const nextLevel = LEVELS[LEVELS.indexOf(levelAt) + 1];

  const badge = (id: string, title: string, description: string, value: number, target: number, tier: BadgeTier, group: DashBadge['group']): DashBadge =>
    ({ id, title, description, earned: value >= target, value: Math.min(value, target), target, tier, group });
  const bestPercent = percents.length ? Math.max(...percents) : 0;
  const badges = [
    badge('first-lecture', 'First lecture', 'Finish your first recorded lecture.', completedLectures, 1, 'bronze', 'Learning'),
    badge('marathon', 'Lecture marathon', 'Finish 10 lectures.', completedLectures, 10, 'silver', 'Learning'),
    badge('scholar', 'Deep diver', 'Finish 50 lectures.', completedLectures, 50, 'gold', 'Learning'),
    badge('course', 'Course champion', 'Finish everything in a course so far.', coursesDone, 1, 'platinum', 'Learning'),
    badge('first-test', 'Test taker', 'Submit your first test.', taken.length, 1, 'bronze', 'Tests'),
    badge('regular', 'Test regular', 'Submit 10 tests.', taken.length, 10, 'silver', 'Tests'),
    badge('sharp', 'Sharp shooter', 'Score 90% or more in a test.', bestPercent >= 90 ? 1 : 0, 1, 'silver', 'Tests'),
    badge('podium', 'Podium finish', 'Finish in the top 3 of a test taken by 3 or more students.', podium(1) + podium(2) + podium(3) ? 1 : 0, 1, 'gold', 'Tests'),
    badge('perfect', 'Perfect score', 'Get every question right in a test.', bestPercent >= 100 ? 1 : 0, 1, 'gold', 'Tests'),
    badge('topper', 'Test topper', 'Come first in a test taken by 3 or more students.', podium(1) ? 1 : 0, 1, 'platinum', 'Tests'),
    badge('streak', 'On a roll', 'Study 7 days in a row.', best, 7, 'silver', 'Consistency'),
    badge('streak30', 'Unstoppable', 'Study 30 days in a row.', best, 30, 'platinum', 'Consistency'),
    badge('present', 'Always there', 'Attend 90% of at least 10 live classes.', held.length >= 10 && pct(attendedCount, held.length) >= 90 ? 1 : 0, 1, 'gold', 'Consistency'),
    badge('rising', 'Rising star', 'Raise your average test score by 10 points.', improvement && improvement.change >= 10 ? 1 : 0, 1, 'gold', 'Consistency'),
    badge('goal', 'Goal getter', 'Meet your weekly goal.', weeks.some((w) => w.lectures + w.classes + w.tests >= (me.weeklyGoal ?? 5)) ? 1 : 0, 1, 'bronze', 'Consistency'),
  ];

  /* ---- Timetable: the last week and the next two ---- */
  const schedule: DashScheduleItem[] = lessons
    .filter((l) => (l.kind === 'live' || l.kind === 'test') && l.startsAt && l.startsAt.getTime() > now - 7 * DAY && l.startsAt.getTime() < now + 14 * DAY)
    .sort((a, b) => a.startsAt - b.startsAt)
    .map((l) => {
      const a = attemptOf(l._id);
      const start = l.startsAt.getTime();
      const state = l.kind === 'test' ? (start > now ? 'upcoming' : 'open') : endsAt(l) < now ? 'ended' : start - 15 * 60_000 <= now ? 'live' : 'upcoming';
      return {
        id: String(l._id), kind: l.kind, title: l.title, subject: l.subject, teacher: l.teacher, startsAt: l.startsAt.toISOString(), durationMinutes: l.durationMinutes,
        course: courseRef(courseOf(l.course))!, isFree: l.isFree, state, attended: Boolean(progressOf(l._id)?.attendedLive), hasRecording: Boolean(l.recordingUrl),
        score: a ? a.score : null, total: a ? l.questions.length * l.marksCorrect : null,
      };
    });

  const data: StudentDashboard = {
    profile: { name: me.name, rollNumber: me.rollNumber ?? '', email: me.email, mobile: me.mobile, currentClass: me.currentClass, joinedAt: (me.get('createdAt') ?? new Date()).toISOString() },
    rank: {
      overall: mine ? { rank: rankIn(scores, mine.points), of: table.length } : null,
      class: mine && classmates.length ? { rank: rankIn(classmates.map((s) => s.points), mine.points), of: classmates.length, name: me.currentClass } : null,
      points, topPercent: mine ? Math.max(1, Math.ceil((rankIn(scores, mine.points) / table.length) * 100)) : null,
    },
    level: { xp, name: levelAt.name, next: nextLevel?.name ?? null, from: levelAt.at, to: nextLevel?.at ?? null },
    tests: {
      taken: taken.length, average: percents.length ? avg(percents) : null, best: percents.length ? bestPercent : null,
      percentile: taken.length ? Math.round(taken.reduce((n, t) => n + t.percentile, 0) / taken.length) : null,
      recent: [...taken].reverse(), improvement, pending,
      subjects: [...subjects].map(([subject, s]) => ({ subject, ...s, accuracy: pct(s.correct, s.attempted) })).sort((a, b) => b.attempted - a.attempted),
      chapters: [...chapters.values()].map((c) => ({ ...c, accuracy: pct(c.correct, c.attempted) })).sort((a, b) => a.accuracy - b.accuracy),
    },
    lectures: {
      total: lectures.length, played: lectureProgress.length, completed: completedLectures, remaining: lectures.length - completedLectures,
      continue: lastLesson ? { id: String(lastLesson._id), title: lastLesson.title, subject: lastLesson.subject, course: courseRef(courseOf(lastLesson.course))! } : null,
    },
    courses: { total: courses.length, completed: coursesDone, pending: courses.length - coursesDone, percent: allItems ? pct(allDone, allItems) : null, list: courseList },
    attendance: {
      held: held.length, attended: attendedCount, percent: held.length ? pct(attendedCount, held.length) : null,
      classes: held.slice(0, 30).map((l) => ({ id: String(l._id), title: l.title, startsAt: l.startsAt.toISOString(), attended: Boolean(progressOf(l._id)?.attendedLive), hasRecording: Boolean(l.recordingUrl), course: courseRef(courseOf(l.course))! })),
    },
    activity: { streak, best, activeToday: perDay.has(today), weeks, days },
    goal: { target: me.weeklyGoal ?? 5, done: thisWeek.lectures + thisWeek.classes + thisWeek.tests },
    badges,
    trophies: { gold: podium(1), silver: podium(2), bronze: podium(3) },
    leaderboard: leaders(table, myId, 10),
    classLeaderboard: leaders(classmates, myId, 10),
    weekLeaderboard: leaders(await standings(new Date(now - 7 * DAY)), myId, 10),
    weekChampions: [],
    upcoming: schedule.filter((s) => s.state === 'upcoming' || s.state === 'live').slice(0, 6).map(({ id, kind, title, startsAt, durationMinutes, course }) => ({ id, kind, title, startsAt, durationMinutes, course })),
    schedule,
  };
  data.weekChampions = data.weekLeaderboard.filter((l) => l.rank <= 3).slice(0, 3);
  res.set('Cache-Control', 'private, no-store');
  ok(res, data);
});
