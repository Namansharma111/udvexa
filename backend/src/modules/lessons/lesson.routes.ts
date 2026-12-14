import { Router, type Request } from 'express';
import { isValidObjectId, Schema, model, type Model } from 'mongoose';
import { lessonSchema, type LessonPlayback, type TestResult } from '@udvexa/shared';
import { optionalAuth, requireAuth } from '../../middleware/auth';
import { adminCrud, type Resource } from '../../utils/crud';
import { AppError, notFound, ok } from '../../utils/http';
import { baseOptions } from '../../utils/model';
import { Course } from '../catalogue/catalogue.models';

/** One class of a course: a recorded lecture, or a scheduled live session. */
export const Lesson = model('Lesson', new Schema({
  course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  kind: { type: String, enum: ['recorded', 'live', 'test'], required: true },
  title: { type: String, required: true },
  subject: { type: String, default: '' },
  chapter: { type: String, default: '' },
  teacher: { type: String, default: '' },
  startsAt: { type: Date, default: null },
  durationMinutes: { type: Number, default: 60 },
  // The video or class link. Never sent in public lists: only through the play route, after the access check.
  videoUrl: { type: String, default: '' },
  recordingUrl: { type: String, default: '' },
  isFree: { type: Boolean, default: false },
  isDemo: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  isPublished: { type: Boolean, default: true },
  // A test's questions. The answers never leave the server until the student submits.
  questions: { type: [{ _id: false, text: String, options: [String], answer: Number, explanation: { type: String, default: '' } }], default: [] },
  marksCorrect: { type: Number, default: 4 },
  marksWrong: { type: Number, default: 1 },
}, baseOptions)) as unknown as Model<any>;

/** One student's go at a test. */
export const TestAttempt = model('TestAttempt', new Schema({
  lesson: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  startedAt: { type: Date, required: true },
  submittedAt: { type: Date, default: null },
  answers: { type: [Schema.Types.Mixed], default: [] },
  score: { type: Number, default: 0 },
}, baseOptions).index({ lesson: 1, user: 1 }, { unique: true })) as unknown as Model<any>;

/** What a student has watched and attended. Written by the server when it hands out a link, and when the student marks a lecture done. */
export const LessonProgress = model('LessonProgress', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  lesson: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
  course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  firstPlayedAt: { type: Date, required: true },
  lastPlayedAt: { type: Date, required: true },
  completedAt: { type: Date, default: null },
  attendedLive: { type: Boolean, default: false },
  /** India-time dates (2027-04-05) the student opened it, for streaks. */
  days: { type: [String], default: [] },
}, baseOptions).index({ user: 1, lesson: 1 }, { unique: true })) as unknown as Model<any>;

export const istDay = (d: Date) => new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 10);
async function track(req: Request, lesson: any, change: { attended?: boolean; completed?: boolean }) {
  if (req.user?.role !== 'student') return;
  const now = new Date();
  const doc = await LessonProgress.findOneAndUpdate(
    { user: req.user._id, lesson: lesson._id },
    { $setOnInsert: { course: lesson.course, firstPlayedAt: now }, $set: { lastPlayedAt: now, ...(change.attended ? { attendedLive: true } : {}) }, $addToSet: { days: istDay(now) } },
    { upsert: true, new: true },
  );
  if ((change.attended || change.completed) && !doc.completedAt) await LessonProgress.updateOne({ _id: doc._id }, { completedAt: now });
}

/** Admins type times in India time. A value with its own offset is kept as it is. */
const toDate = (value: string) => {
  if (!value) return null;
  const date = new Date(/(z|[+-]\d\d:\d\d)$/i.test(value) ? value : `${value.slice(0, 16)}:00+05:30`);
  return Number.isNaN(date.getTime()) ? null : date;
};

const resource: Resource = {
  name: 'Class', model: Lesson, schema: lessonSchema, search: ['title', 'subject', 'chapter', 'teacher'],
  filters: ['course', 'kind', 'isPublished'], sort: { kind: 1, startsAt: 1, order: 1, createdAt: 1 },
  populate: { path: 'course', select: 'title slug' },
  beforeSave: async (data) => {
    if (!(await Course.exists({ _id: data.course }))) {
      throw new AppError(422, 'VALIDATION_ERROR', 'Choose a course.', [{ field: 'course', message: 'Choose a course' }]);
    }
    data.startsAt = toDate(data.startsAt);
    if (data.kind !== 'test') data.questions = [];
  },
};
export const adminLessonRoutes = adminCrud(resource);
adminLessonRoutes.get('/:id/results', async (req, res) => {
  const id = String(req.params.id);
  const test = isValidObjectId(id) ? await Lesson.findOne({ _id: id, kind: 'test' }).populate({ path: 'course', select: 'title' }) : null;
  if (!test) throw notFound('Test');
  const attempts = await TestAttempt.find({ lesson: test._id }).populate({ path: 'user', select: 'name email rollNumber currentClass' });
  const done = attempts.filter((a) => a.submittedAt && a.user);
  const total = test.questions.length * test.marksCorrect;
  const rows = done.map((a) => {
    const r = resultOf(test, a);
    return { name: a.user.name, rollNumber: a.user.rollNumber ?? '', className: a.user.currentClass, email: a.user.email, score: r.score, total, percent: total ? Math.round((r.score / total) * 1000) / 10 : 0,
      correct: r.correct, wrong: r.wrong, skipped: r.skipped, minutes: Math.max(1, Math.round((a.submittedAt.getTime() - a.startedAt.getTime()) / 60_000)), submittedAt: a.submittedAt.toISOString() };
  }).sort((a, b) => b.score - a.score || a.minutes - b.minutes);
  const ranked = rows.map((r) => ({ rank: 1 + rows.filter((x) => x.score > r.score).length, ...r }));
  ok(res, {
    test: { id: test.id, title: test.title, course: test.course?.title ?? '', startsAt: test.startsAt?.toISOString() ?? null, questions: test.questions.length, total },
    average: rows.length ? Math.round((rows.reduce((n, r) => n + r.percent, 0) / rows.length) * 10) / 10 : null, rows: ranked, inProgress: attempts.length - done.length,
  });
});

/** Turns a YouTube, Vimeo or Google Drive link into its player, a video file into a video, and anything else (Zoom, Meet) into a link. */
export function playbackOf(url: string): Omit<LessonPlayback, 'title'> {
  let u: URL;
  try { u = new URL(url); } catch { return { type: 'link', src: url }; }
  const host = u.hostname.replace(/^(www|m)\./, '');
  const youtube = host === 'youtu.be' ? u.pathname.slice(1, 12)
    : /^(youtube|youtube-nocookie)\.com$/.test(host) ? (u.searchParams.get('v') ?? u.pathname.match(/^\/(embed|live|shorts)\/([\w-]{11})/)?.[2]) : null;
  if (youtube && /^[\w-]{11}$/.test(youtube)) return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${youtube}?rel=0&modestbranding=1` };
  const vimeo = host === 'vimeo.com' ? u.pathname.match(/^\/(\d+)(?:\/(\w+))?/) : null;
  if (vimeo) return { type: 'iframe', src: `https://player.vimeo.com/video/${vimeo[1]}${vimeo[2] ? `?h=${vimeo[2]}` : ''}` };
  if (host === 'player.vimeo.com') return { type: 'iframe', src: u.href };
  const drive = host === 'drive.google.com' ? u.pathname.match(/^\/file\/d\/([\w-]+)/) : null;
  if (drive) return { type: 'iframe', src: `https://drive.google.com/file/d/${drive[1]}/preview` };
  if (/\.(mp4|webm)$/i.test(u.pathname)) return { type: 'video', src: u.href };
  return { type: 'link', src: u.href };
}

/** Staff see every class. A student sees the classes of the courses an admin has enrolled them in. */
const canWatch = (req: Request, courseId: unknown) => {
  const user = req.user;
  if (!user) return false;
  return user.role !== 'student' || (user.courses ?? []).some((c) => String(c) === String(courseId));
};

const PUBLIC = '-videoUrl -recordingUrl -questions -isPublished -__v';
const shape = (doc: any, attempt?: any, progress?: any) => {
  const { videoUrl, recordingUrl, questions, ...rest } = doc.toJSON();
  return {
    ...rest, hasVideo: Boolean(videoUrl), hasRecording: Boolean(recordingUrl), questionCount: questions?.length ?? 0,
    myProgress: progress ? { completed: Boolean(progress.completedAt), attended: Boolean(progress.attendedLive) } : null,
    myAttempt: attempt ? { submitted: Boolean(attempt.submittedAt), score: attempt.score, total: (questions?.length ?? 0) * doc.marksCorrect } : null,
  };
};

export const courseLessonRoutes = Router();
courseLessonRoutes.get('/:slug/lessons', optionalAuth, async (req, res) => {
  const course = await Course.findOne({ slug: String(req.params.slug), isPublished: true }).select('_id');
  if (!course) throw notFound('Course');
  // videoUrl is read only to report whether a video exists; shape() leaves the link itself out.
  const lessons = await Lesson.find({ course: course._id, isPublished: true }).select('-isPublished -__v').sort({ order: 1, startsAt: 1, createdAt: 1 });
  const tests = lessons.filter((l) => l.kind === 'test').map((l) => l._id);
  const attempts = req.user && tests.length ? await TestAttempt.find({ user: req.user._id, lesson: { $in: tests } }) : [];
  const progress = req.user ? await LessonProgress.find({ user: req.user._id, course: course._id }) : [];
  const find = (list: any[], l: any) => list.find((a) => String(a.lesson) === String(l._id));
  ok(res, { enrolled: canWatch(req, course._id), loggedIn: Boolean(req.user), lessons: lessons.map((l) => shape(l, find(attempts, l), find(progress, l))) });
});

const EARLY_MINUTES = 15;
courseLessonRoutes.get('/:slug/lessons/:id/play', optionalAuth, async (req, res) => {
  const id = String(req.params.id);
  const course = await Course.findOne({ slug: String(req.params.slug), isPublished: true }).select('_id');
  const lesson = course && isValidObjectId(id) ? await Lesson.findOne({ _id: id, course: course._id, isPublished: true }) : null;
  if (!lesson) throw notFound('Class');
  // A live class gives its join link until it is over, then its recording.
  const live = lesson.kind === 'live' && lesson.startsAt;
  const ended = live && Date.now() > lesson.startsAt.getTime() + (lesson.durationMinutes + 30) * 60_000;
  const url: string = ended ? lesson.recordingUrl : lesson.videoUrl;
  if (!url) throw new AppError(404, 'NO_VIDEO', ended ? 'The recording of this class will be added soon.' : live ? 'The link for this class has not been added yet.' : 'This lecture will be added soon.');
  if (!lesson.isFree && !canWatch(req, course!._id)) {
    if (!req.user) throw new AppError(401, 'UNAUTHENTICATED', 'Log in to watch this class.');
    throw new AppError(403, 'NOT_ENROLLED', 'This class is for students enrolled in the course.');
  }
  if (live && !ended && (!req.user || req.user.role === 'student') && Date.now() < lesson.startsAt.getTime() - EARLY_MINUTES * 60_000) {
    throw new AppError(403, 'NOT_STARTED', `The class link opens ${EARLY_MINUTES} minutes before the class starts.`);
  }
  // Opening a live class while it is on counts as attending it.
  await track(req, lesson, { attended: Boolean(live && !ended) });
  res.set('Cache-Control', 'private, no-store');
  ok(res, { title: lesson.title, ...playbackOf(url) });
});

/** The student marks a lecture or a class recording as finished. */
courseLessonRoutes.post('/:slug/lessons/:id/complete', requireAuth, async (req, res) => {
  const id = String(req.params.id);
  const course = await Course.findOne({ slug: String(req.params.slug), isPublished: true }).select('_id');
  const lesson = course && isValidObjectId(id) ? await Lesson.findOne({ _id: id, course: course._id, isPublished: true, kind: { $ne: 'test' } }) : null;
  if (!lesson) throw notFound('Class');
  if (!lesson.isFree && !canWatch(req, course!._id)) throw new AppError(403, 'NOT_ENROLLED', 'This class is for students enrolled in the course.');
  await track(req, lesson, { completed: true });
  ok(res, { completed: req.user!.role === 'student' }, 'Marked as completed.');
});

/* ---------- Tests: any signed-in student can take one, once, from its start time ---------- */
const GRACE = 2 * 60_000;
const findTest = async (req: Request) => {
  const id = String(req.params.id);
  const course = await Course.findOne({ slug: String(req.params.slug), isPublished: true }).select('_id');
  const test = course && isValidObjectId(id) ? await Lesson.findOne({ _id: id, course: course._id, kind: 'test', isPublished: true }) : null;
  if (!test) throw notFound('Test');
  return test;
};
const cleanAnswers = (value: unknown, n: number) => Array.from({ length: n }, (_, i) => {
  const a = Array.isArray(value) ? value[i] : null;
  return Number.isInteger(a) && a >= 0 && a <= 3 ? a : null;
});
const endsAt = (test: any, attempt: any) => attempt.startedAt.getTime() + test.durationMinutes * 60_000;

async function finish(test: any, attempt: any) {
  let score = 0;
  test.questions.forEach((q: any, i: number) => {
    const a = attempt.answers[i];
    if (a === null || a === undefined) return;
    score += a === q.answer ? test.marksCorrect : -test.marksWrong;
  });
  attempt.score = score;
  attempt.submittedAt = new Date();
  await attempt.save();
}
function resultOf(test: any, attempt: any): TestResult {
  const yours = (i: number) => attempt.answers[i] ?? null;
  const qs = test.questions.map((q: any, i: number) => ({ text: q.text, options: q.options, answer: q.answer, explanation: q.explanation, yours: yours(i) }));
  const correct = qs.filter((q: any) => q.yours === q.answer).length;
  const skipped = qs.filter((q: any) => q.yours === null).length;
  return {
    title: test.title, score: attempt.score, total: qs.length * test.marksCorrect, correct, wrong: qs.length - correct - skipped, skipped,
    marksCorrect: test.marksCorrect, marksWrong: test.marksWrong, submittedAt: attempt.submittedAt.toISOString(), questions: qs,
  };
}

courseLessonRoutes.post('/:slug/lessons/:id/test/start', requireAuth, async (req, res) => {
  const test = await findTest(req);
  res.set('Cache-Control', 'private, no-store');
  let attempt = await TestAttempt.findOne({ lesson: test._id, user: req.user!._id });
  if (!attempt) {
    if (req.user!.role === 'student' && test.startsAt && Date.now() < test.startsAt.getTime()) throw new AppError(403, 'NOT_STARTED', 'This test has not started yet. It opens at the time shown.');
    attempt = await TestAttempt.create({ lesson: test._id, user: req.user!._id, startedAt: new Date(), answers: cleanAnswers([], test.questions.length) });
  }
  if (!attempt.submittedAt && Date.now() > endsAt(test, attempt) + GRACE) await finish(test, attempt);
  if (attempt.submittedAt) return ok(res, { status: 'submitted', result: resultOf(test, attempt) });
  ok(res, {
    status: 'open', title: test.title, durationMinutes: test.durationMinutes, marksCorrect: test.marksCorrect, marksWrong: test.marksWrong,
    secondsLeft: Math.max(0, Math.round((endsAt(test, attempt) - Date.now()) / 1000)),
    questions: test.questions.map((q: any) => ({ text: q.text, options: q.options })), answers: cleanAnswers(attempt.answers, test.questions.length),
  });
});

/** Saves answers as the student goes, and submits them when asked. Answers sent after the time is up are not counted. */
const answerRoute = (submit: boolean) => async (req: Request, res: any) => {
  const test = await findTest(req);
  const attempt = await TestAttempt.findOne({ lesson: test._id, user: req.user!._id });
  if (!attempt) throw new AppError(409, 'NOT_STARTED', 'Start the test first.');
  if (attempt.submittedAt) return ok(res, { status: 'submitted', result: resultOf(test, attempt) });
  const inTime = Date.now() <= endsAt(test, attempt) + GRACE;
  if (inTime) {
    attempt.answers = cleanAnswers(req.body?.answers, test.questions.length);
    attempt.markModified('answers');
  }
  if (submit || !inTime) {
    await finish(test, attempt);
    return ok(res, { status: 'submitted', result: resultOf(test, attempt) });
  }
  await attempt.save();
  ok(res, { saved: true });
};
courseLessonRoutes.put('/:slug/lessons/:id/test/answers', requireAuth, answerRoute(false));
courseLessonRoutes.post('/:slug/lessons/:id/test/submit', requireAuth, answerRoute(true));

/** The signed-in student's courses, each with its next live class. */
export const myRoutes = Router();
myRoutes.get('/courses', requireAuth, async (req, res) => {
  const ids = req.user!.courses ?? [];
  const courses = await Course.find({ _id: { $in: ids }, isPublished: true }).select('title slug summary image artwork classLevel category').populate({ path: 'category', select: 'name slug' });
  const upcoming = await Lesson.find({ course: { $in: courses.map((c) => c._id) }, kind: 'live', isPublished: true, startsAt: { $gte: new Date(Date.now() - 3 * 3600_000) } })
    .select(PUBLIC).sort({ startsAt: 1 });
  const counts = await Lesson.aggregate([{ $match: { course: { $in: courses.map((c) => c._id) }, kind: 'recorded', isPublished: true } }, { $group: { _id: '$course', n: { $sum: 1 } } }]);
  ok(res, courses.map((c) => ({
    course: c,
    nextLive: upcoming.find((l) => String(l.course) === String(c._id)) ?? null,
    recorded: counts.find((x) => String(x._id) === String(c._id))?.n ?? 0,
  })));
});
