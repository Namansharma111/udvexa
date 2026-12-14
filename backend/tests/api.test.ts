/** End-to-end API tests against a real, throwaway MongoDB database. Start the database first: npm run dev:db */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = 'admin@example.test';
process.env.ADMIN_PASSWORD = 'test-admin-password-1';
// Blank so a developer's real mail and image accounts are never touched by tests.
process.env.SMTP_HOST = '';
process.env.CLOUDINARY_API_KEY = '';

const { default: mongoose } = await import('mongoose');
const { createApp } = await import('../src/app');
const { seedDatabase } = await import('../src/seed/seed');
const { Session } = await import('../src/modules/auth/session.model');

let server: Server;
let base = '';
let adminToken = '';

async function call(method: string, path: string, opts: { body?: unknown; token?: string; headers?: Record<string, string> } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(opts.body !== undefined && { 'content-type': 'application/json' }),
      ...(opts.token && { authorization: `Bearer ${opts.token}` }),
      ...opts.headers,
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  return { status: res.status, json: (await res.json()) as any, cookie: res.headers.get('set-cookie') ?? '' };
}

const student = { name: 'Test Student', email: 'student@example.test', mobile: '+91 98765 43210', currentClass: 'Class 11', password: 'password1' };
const enquiry = { studentName: 'Test Student', mobile: '9876543210', currentClass: 'Class 11', interestedCourse: 'JEE Class 11', preferredMode: 'Online' };
const mobile = { 'x-client': 'mobile' };

before(async () => {
  await mongoose.connect('mongodb://127.0.0.1:27018/udvexa_test', { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  await seedDatabase();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
  const login = await call('POST', '/auth/login', { body: { identifier: 'admin@example.test', password: 'test-admin-password-1' } });
  adminToken = login.json.data.accessToken;
});
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

test('public catalogue lists, filters and finds courses', async () => {
  assert.equal((await call('GET', '/categories')).json.data.length, 3);
  const all = await call('GET', '/courses');
  assert.equal(all.json.meta.total, 11);
  const jee = await call('GET', '/courses?category=jee');
  assert.deepEqual(jee.json.data.map((c: any) => c.category.slug), ['jee', 'jee', 'jee']);
  assert.equal((await call('GET', '/courses/neet-class-12')).json.data.title, 'NEET Class 12');
  const missing = await call('GET', '/courses/nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.json.success, false);
});

test('registration validates, normalises and never leaks the password hash', async () => {
  const bad = await call('POST', '/auth/register', { body: { ...student, password: 'short', mobile: '12' } });
  assert.equal(bad.status, 422);
  assert.ok(bad.json.error.details.some((d: any) => d.field === 'mobile'));

  const res = await call('POST', '/auth/register', { body: { ...student, role: 'admin' } });
  assert.equal(res.status, 201);
  assert.equal(res.json.data.user.role, 'student', 'role cannot be chosen by the caller');
  assert.equal(res.json.data.user.mobile, '9876543210');
  assert.equal(res.json.data.user.passwordHash, undefined);
  assert.equal(res.json.data.refreshToken, undefined, 'browsers get the refresh token only as a cookie');
  assert.match(res.cookie, /HttpOnly/);
  assert.equal((await call('POST', '/auth/register', { body: student })).status, 409);
});

test('login works by email or mobile and rejects bad passwords and operator injection', async () => {
  for (const identifier of ['Student@Example.test', '98765 43210']) {
    assert.equal((await call('POST', '/auth/login', { body: { identifier, password: 'password1' } })).status, 200);
  }
  assert.equal((await call('POST', '/auth/login', { body: { identifier: student.email, password: 'wrong' } })).status, 401);
  assert.equal((await call('POST', '/auth/login', { body: { identifier: { $gt: '' }, password: 'x' } })).status, 422);
});

test('refresh tokens rotate, and replaying an old one ends the session', async () => {
  const login = await call('POST', '/auth/login', { headers: mobile, body: { identifier: student.email, password: 'password1' } });
  const first = login.json.data.refreshToken;
  const second = (await call('POST', '/auth/refresh', { headers: mobile, body: { refreshToken: first } })).json.data.refreshToken;
  assert.ok(second && second !== first);
  await Session.updateMany({ replacedAt: { $ne: null } }, { replacedAt: new Date(Date.now() - 60_000) });
  assert.equal((await call('POST', '/auth/refresh', { headers: mobile, body: { refreshToken: first } })).status, 401);
  assert.equal((await call('POST', '/auth/refresh', { headers: mobile, body: { refreshToken: second } })).status, 401);
});

test('admin routes refuse visitors and students', async () => {
  const token = (await call('POST', '/auth/login', { body: { identifier: student.email, password: 'password1' } })).json.data.accessToken;
  for (const path of ['stats', 'courses', 'enquiries', 'users', 'blogs', 'faqs']) {
    assert.equal((await call('GET', `/admin/${path}`)).status, 401, path);
    assert.equal((await call('GET', `/admin/${path}`, { token })).status, 403, path);
  }
});

test('faculty can manage blog posts but nothing else', async () => {
  const body = { name: 'Test Faculty', email: 'faculty@example.test', mobile: '9876500000', password: 'password1', role: 'faculty' };
  assert.equal((await call('POST', '/admin/users', { token: adminToken, body })).status, 201);
  const token = (await call('POST', '/auth/login', { body: { identifier: body.email, password: 'password1' } })).json.data.accessToken;
  assert.equal((await call('GET', '/admin/blogs', { token })).status, 200);
  assert.equal((await call('GET', '/admin/users', { token })).status, 403);
  assert.equal((await call('GET', '/admin/enquiries', { token })).status, 403);
});

test('enquiries are validated, saved, searched, updated and protected from bots', async () => {
  assert.equal((await call('POST', '/enquiries', { body: { ...enquiry, mobile: '123' } })).status, 422);
  assert.equal((await call('POST', '/enquiries', { body: enquiry })).status, 201);
  assert.equal((await call('POST', '/enquiries', { body: { ...enquiry, studentName: 'Spam Bot', website: 'http://spam' } })).status, 201);
  const list = await call('GET', '/admin/enquiries?q=test&status=new', { token: adminToken });
  assert.equal(list.json.meta.total, 1, 'the bot submission is not stored');
  const id = list.json.data[0].id;
  const patched = await call('PATCH', `/admin/enquiries/${id}`, { token: adminToken, body: { status: 'contacted', notes: 'Called' } });
  assert.equal(patched.json.data.status, 'contacted');
  assert.equal((await call('GET', '/admin/stats', { token: adminToken })).json.data.newEnquiries, 0);
});

test('a logged-in student sees their own enquiries without staff notes', async () => {
  const token = (await call('POST', '/auth/login', { body: { identifier: student.email, password: 'password1' } })).json.data.accessToken;
  await call('POST', '/enquiries', { token, body: enquiry });
  const mine = await call('GET', '/auth/me/enquiries', { token });
  assert.equal(mine.json.data.length, 1);
  assert.equal(mine.json.data[0].notes, undefined);
});

test('admin can add, edit, unpublish and delete a course', async () => {
  const [category] = (await call('GET', '/admin/categories', { token: adminToken })).json.data;
  const body = {
    title: 'Crash Course', category: category.id, classLevel: 'Class 12', summary: 'Short', description: 'Long',
    duration: '3 months', targetStudents: 'Everyone', modes: ['Online'],
  };
  const made = await call('POST', '/admin/courses', { token: adminToken, body });
  assert.equal(made.status, 201);
  assert.equal(made.json.data.slug, 'crash-course');
  const path = `/admin/courses/${made.json.data.id}`;
  assert.equal((await call('PUT', path, { token: adminToken, body: { ...body, isPublished: false } })).status, 200);
  assert.equal((await call('GET', '/courses/crash-course')).status, 404, 'unpublished courses are hidden');
  assert.equal((await call('DELETE', `/admin/categories/${category.id}`, { token: adminToken })).status, 409, 'categories in use are kept');
  assert.equal((await call('DELETE', path, { token: adminToken })).status, 200);
});

test('course pages carry full details, lists stay light, and edits keep every field', async () => {
  const courses = (await call('GET', '/courses?limit=100')).json.data;
  const syllabuses = new Set<string>();
  for (const { slug } of courses) {
    const c = (await call('GET', `/courses/${slug}`)).json.data;
    for (const key of ['syllabus', 'classes', 'practice', 'support', 'schedule', 'batches', 'faqs']) assert.ok(c[key].length, `${slug} ${key}`);
    assert.ok(c.pricing.price > 0 && c.pricing.isDemo, slug);
    syllabuses.add(JSON.stringify(c.syllabus));
  }
  assert.equal(syllabuses.size, 11, 'every syllabus is different');
  assert.equal(courses[0].syllabus, undefined);

  const before = (await call('GET', `/admin/courses/${courses[0].id}`, { token: adminToken })).json.data;
  assert.equal((await call('PUT', `/admin/courses/${before.id}`, { token: adminToken, body: before })).status, 200);
  const afterEdit = (await call('GET', `/admin/courses/${before.id}`, { token: adminToken })).json.data;
  assert.deepEqual({ ...afterEdit, updatedAt: '' }, { ...before, updatedAt: '' });
  const bad = await call('PUT', `/admin/courses/${before.id}`, { token: adminToken, body: { ...before, pricing: { ...before.pricing, price: -5 } } });
  assert.equal(bad.status, 422);
  assert.equal((await call('GET', '/faculty?limit=100')).json.data.every((f: any) => f.isDemo), true);
});

test('brochures upload, download, survive an edit and can be removed', async () => {
  const [{ id, slug }] = (await call('GET', '/courses?limit=100')).json.data;
  const url = `${base}/admin/courses/${id}/brochure`;
  const put = (bytes: string, token = adminToken) => {
    const form = new FormData();
    form.append('brochure', new Blob([bytes], { type: 'application/pdf' }), 'Brochure.pdf');
    return fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
  };
  const file = () => fetch(`${base}/courses/${slug}/brochure`);
  assert.equal((await file()).status, 404);
  assert.equal((await put('not a pdf')).status, 400);
  assert.equal((await put('%PDF-1.4 x', 'nonsense')).status, 401);
  assert.equal((await put('%PDF-1.4 hello')).status, 201);
  const got = await file();
  assert.equal(got.headers.get('content-type'), 'application/pdf');
  assert.match(got.headers.get('content-disposition')!, /^attachment; filename="udvexa-/);
  assert.equal(await got.text(), '%PDF-1.4 hello');
  const doc = (await call('GET', `/admin/courses/${id}`, { token: adminToken })).json.data;
  await call('PUT', `/admin/courses/${id}`, { token: adminToken, body: doc });
  assert.equal((await call('GET', `/courses/${slug}`)).json.data.brochure.name, 'Brochure.pdf');
  assert.equal((await call('DELETE', `/admin/courses/${id}/brochure`, { token: adminToken })).status, 200);
  assert.equal((await file()).status, 404);
  assert.equal((await call('GET', `/courses/${slug}`)).json.data.brochure, null);
});

test('course cards have their own details, and enrolment requests are stored', async () => {
  const courses = (await call('GET', '/courses?limit=100')).json.data;
  for (const c of courses) assert.ok(c.targetLabel && c.startMonth && c.endMonth && c.scheduleSummary && c.pricing.registrationFee && c.objectives.length, c.slug);
  const sent = await call('POST', '/enquiries', { body: { type: 'enrol', studentName: 'Enrol Test', parentName: 'Parent', mobile: '9876543210', email: 'e@example.com', currentClass: 'Class 11', interestedCourse: courses[0].title, preferredMode: 'Online' } });
  assert.equal(sent.status, 201);
  assert.ok(sent.json.data.id);
  assert.equal((await call('GET', '/admin/enquiries?type=enrol', { token: adminToken })).json.meta.total, 1);
});

test('USAT details are public, editable by admins, and registrations are stored', async () => {
  const usat = (await call('GET', '/site/usat')).json.data;
  assert.equal(usat.name, 'USAT 2027');
  assert.ok(usat.testDates.length && usat.pattern.length && usat.slabs.length && usat.faqs.length);
  assert.equal((await call('PUT', '/admin/site/usat', { body: usat })).status, 401);
  assert.equal((await call('PUT', '/admin/site/usat', { token: adminToken, body: { ...usat, name: '' } })).status, 422);
  assert.equal((await call('PUT', '/admin/site/usat', { token: adminToken, body: { ...usat, isOpen: false } })).status, 200);
  assert.equal((await call('GET', '/site/usat')).json.data.isOpen, false);
  const sent = await call('POST', '/enquiries', { body: { type: 'usat', studentName: 'Usat Test', mobile: '9876543210', currentClass: 'Class 10', interestedCourse: 'USAT 2027: JEE', preferredMode: 'Online', message: 'Test date: Sunday' } });
  assert.equal(sent.status, 201);
  assert.equal((await call('GET', '/admin/enquiries?type=usat', { token: adminToken })).json.meta.total, 1);
});

test('classes are listed without links, and only free or enrolled students can play them', async () => {
  const seeded = (await call('GET', '/courses/jee-class-11/lessons')).json.data;
  assert.equal(seeded.enrolled, false);
  assert.ok(seeded.lessons.some((l: any) => l.kind === 'live') && seeded.lessons.some((l: any) => l.kind === 'recorded'));
  const course = (await call('GET', '/courses/jee-class-11')).json.data.id;
  const add = (body: object) => call('POST', '/admin/lessons', { token: adminToken, body: { course, kind: 'recorded', title: 'Vectors, part 1', subject: 'Physics', ...body } });
  assert.equal((await add({ videoUrl: 'http://example.com/x' })).status, 422);
  assert.equal((await add({ kind: 'live' })).status, 422);
  const locked = (await add({ videoUrl: 'https://youtu.be/dQw4w9WgXcQ' })).json.data.id;
  const free = (await add({ title: 'Free lecture', isFree: true, videoUrl: 'https://vimeo.com/76979871' })).json.data.id;
  const live = (await add({ kind: 'live', title: 'Doubt class', startsAt: '2099-01-05T16:00', videoUrl: 'https://meet.google.com/abc-defg-hij' })).json.data;
  assert.equal(live.startsAt, '2099-01-05T10:30:00.000Z');

  const list = (await call('GET', '/courses/jee-class-11/lessons')).json.data.lessons;
  assert.ok(list.every((l: any) => !('videoUrl' in l)));
  assert.equal(list.find((l: any) => l.id === locked).hasVideo, true);
  const play = (id: string, token?: string) => call('GET', `/courses/jee-class-11/lessons/${id}/play`, { token });
  const freePlay = await play(free);
  assert.deepEqual([freePlay.status, freePlay.json.data.src], [200, 'https://player.vimeo.com/video/76979871']);
  assert.equal((await play(locked)).status, 401);

  const studentToken = (await call('POST', '/auth/login', { body: { identifier: student.email, password: student.password } })).json.data.accessToken;
  assert.equal((await play(locked, studentToken)).status, 403);
  const me = (await call('GET', '/auth/me', { token: studentToken })).json.data;
  const users = (await call('GET', `/admin/users?q=${encodeURIComponent(student.email)}`, { token: adminToken })).json.data;
  assert.equal((await call('PUT', `/admin/users/${users[0].id}`, { token: adminToken, body: { name: me.name, role: 'student', isActive: true, currentClass: me.currentClass, courses: [course] } })).status, 200);
  assert.equal((await call('GET', '/courses/jee-class-11/lessons', { token: studentToken })).json.data.enrolled, true);
  const watched = await play(locked, studentToken);
  assert.deepEqual([watched.status, watched.json.data.type, watched.json.data.src], [200, 'iframe', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1']);
  const early = await play(live.id, studentToken);
  assert.deepEqual([early.status, early.json.error.code], [403, 'NOT_STARTED']);
  assert.equal((await play(live.id, adminToken)).json.data.type, 'link');
  const past = (await add({ kind: 'live', title: 'Old class', startsAt: '2020-01-06T16:00', videoUrl: 'https://meet.google.com/abc-defg-hij' })).json.data.id;
  assert.equal((await play(past, studentToken)).json.error.code, 'NO_VIDEO');
  assert.equal((await call('PUT', `/admin/lessons/${past}`, { token: adminToken, body: { course, kind: 'live', title: 'Old class', startsAt: '2020-01-06T16:00', videoUrl: 'https://meet.google.com/abc-defg-hij', recordingUrl: 'https://youtu.be/dQw4w9WgXcQ' } })).status, 200);
  assert.equal((await play(past, studentToken)).json.data.type, 'iframe');
  assert.equal((await call('GET', '/courses/jee-class-11/lessons')).json.data.lessons.find((l: any) => l.id === past).hasRecording, true);
  // Free demo live classes are open to visitors, but only from shortly before they start.
  const freeLive = (await add({ kind: 'live', title: 'Demo class', isFree: true, startsAt: '2099-01-05T16:00', videoUrl: 'https://meet.google.com/abc-defg-hij' })).json.data.id;
  assert.equal((await play(freeLive)).json.error.code, 'NOT_STARTED');

  // Tests: any signed-in student, once, answers hidden until submitted.
  const questions = [
    { text: '2 + 2 = ?', options: ['3', '4', '5', '6'], answer: 1, explanation: 'Add them.' },
    { text: 'Unit of force?', options: ['Joule', 'Watt', 'Newton', 'Pascal'], answer: 2 },
    { text: 'Skipped one', options: ['a', 'b', 'c', 'd'], answer: 0 },
  ];
  assert.equal((await add({ kind: 'test', title: 'No questions', startsAt: '2020-01-06T16:00' })).status, 422);
  const later = (await add({ kind: 'test', title: 'Later test', startsAt: '2099-01-06T16:00', questions })).json.data.id;
  const testId = (await add({ kind: 'test', title: 'Chapter test', startsAt: '2020-01-06T16:00', durationMinutes: 30, questions })).json.data.id;
  const listed = (await call('GET', '/courses/jee-class-11/lessons')).json.data.lessons.find((l: any) => l.id === testId);
  assert.deepEqual([listed.questionCount, 'questions' in listed, listed.myAttempt], [3, false, null]);
  const t = (id: string, step: string, token?: string, body?: object) => call(step === 'answers' ? 'PUT' : 'POST', `/courses/jee-class-11/lessons/${id}/test/${step}`, { token, body });
  assert.equal((await t(testId, 'start')).status, 401);
  assert.equal((await t(later, 'start', studentToken)).json.error.code, 'NOT_STARTED');
  const paper = (await t(testId, 'start', studentToken)).json.data;
  assert.equal(paper.status, 'open');
  assert.ok(paper.secondsLeft > 1700 && paper.questions.every((q: any) => !('answer' in q)));
  assert.equal((await t(testId, 'answers', studentToken, { answers: [1, 0, null] })).status, 200);
  assert.deepEqual((await t(testId, 'start', studentToken)).json.data.answers, [1, 0, null]);
  const result = (await t(testId, 'submit', studentToken, { answers: [1, 0, 'x'] })).json.data.result;
  assert.deepEqual([result.score, result.total, result.correct, result.wrong, result.skipped, result.questions[1].answer], [3, 12, 1, 1, 1, 2]);
  assert.equal((await t(testId, 'submit', studentToken, { answers: [1, 2, 0] })).json.data.result.score, 3);
  assert.deepEqual((await call('GET', '/courses/jee-class-11/lessons', { token: studentToken })).json.data.lessons.find((l: any) => l.id === testId).myAttempt, { submitted: true, score: 3, total: 12 });

  // Progress, the student dashboard and the admin results report.
  assert.equal((await call('POST', `/courses/jee-class-11/lessons/${locked}/complete`, { token: studentToken })).status, 200);
  assert.equal((await call('GET', '/courses/jee-class-11/lessons', { token: studentToken })).json.data.lessons.find((l: any) => l.id === locked).myProgress.completed, true);
  assert.equal((await call('GET', '/my/dashboard')).status, 401);
  const dash = (await call('GET', '/my/dashboard', { token: studentToken })).json.data;
  assert.match(dash.profile.rollNumber, /^UDX\d{7}$/);
  assert.deepEqual([dash.tests.taken, dash.tests.recent[0].score, dash.tests.recent[0].rank], [1, 3, 1]);
  assert.deepEqual(dash.rank.overall, { rank: 1, of: 1 });
  assert.ok(dash.lectures.completed >= 1 && dash.lectures.total >= dash.lectures.completed);
  assert.ok(dash.badges.find((b: any) => b.id === 'first-test').earned && !dash.badges.find((b: any) => b.id === 'perfect').earned);
  assert.deepEqual(Object.keys(dash.leaderboard[0]).sort(), ['className', 'isYou', 'name', 'points', 'rank', 'tests']);
  assert.equal(dash.leaderboard[0].isYou, true);
  // Analysis: compared with everyone who took the test; the only taker is the topper at the 100th percentile.
  assert.deepEqual([dash.tests.recent[0].percentile, dash.tests.recent[0].topper, dash.tests.recent[0].average], [100, 3, 3]);
  assert.equal(dash.activity.days.length, 84);
  for (const board of [dash.classLeaderboard, dash.weekLeaderboard]) for (const row of board) assert.deepEqual(Object.keys(row).sort(), ['className', 'isYou', 'name', 'points', 'rank', 'tests']);
  assert.equal(dash.goal.target, 5);
  assert.equal((await call('PUT', '/my/goal', { token: studentToken, body: { goal: 0 } })).status, 422);
  assert.equal((await call('PUT', '/my/goal', { body: { goal: 8 } })).status, 401);
  assert.equal((await call('PUT', '/my/goal', { token: studentToken, body: { goal: 8 } })).status, 200);
  assert.equal((await call('GET', '/my/dashboard', { token: studentToken })).json.data.goal.target, 8);
  // Admin dashboard: admins only, figures from the same activity.
  assert.equal((await call('GET', '/admin/overview', { token: studentToken })).status, 403);
  const overview = (await call('GET', '/admin/overview', { token: adminToken })).json.data;
  assert.ok(overview.kpis.students >= 1 && overview.kpis.enrolled >= 1 && overview.kpis.active7d >= 1);
  assert.equal(overview.daily.length, 30);
  const row = overview.recentTests.find((t: any) => t.id === testId);
  assert.deepEqual([row.takers, row.topper.score, row.topper.rollNumber], [1, 3, dash.profile.rollNumber]);
  assert.equal(overview.topStudents[0].rollNumber, dash.profile.rollNumber);
  assert.equal((await call('GET', `/admin/lessons/${testId}/results`, { token: studentToken })).status, 403);
  const report = (await call('GET', `/admin/lessons/${testId}/results`, { token: adminToken })).json.data;
  assert.deepEqual([report.rows.length, report.rows[0].rank, report.rows[0].score, report.rows[0].rollNumber], [1, 1, 3, dash.profile.rollNumber]);

  const mine = (await call('GET', '/my/courses', { token: studentToken })).json.data;
  assert.equal(mine.length, 1);
  assert.equal(mine[0].course.slug, 'jee-class-11');
  assert.ok(mine[0].recorded >= 2);
  assert.equal((await call('GET', '/my/courses')).status, 401);
});

test('callback requests are validated and stored', async () => {
  assert.equal((await call('POST', '/enquiries/callback', { body: { studentName: 'C', mobile: '123', interestedCourse: 'Cricket' } })).status, 422);
  const sent = await call('POST', '/enquiries/callback', { body: { studentName: 'Call Me', mobile: '9876543210', interestedCourse: 'NEET', preferredTime: 'Evening, 4 pm to 8 pm' } });
  assert.equal(sent.status, 201);
  const list = (await call('GET', '/admin/enquiries?type=callback', { token: adminToken })).json;
  assert.equal(list.meta.total, 1);
  assert.match(list.data[0].message, /Evening/);
});

test('every website form lands in "Forms filled", including new forms nobody set up', async () => {
  const { FormSubmission } = await import('../src/modules/forms/form.model');
  const { syncEnquiryForms } = await import('../src/modules/forms/form.service');
  const { Enquiry } = await import('../src/modules/enquiries/enquiry.model');
  const settle = () => new Promise((r) => setTimeout(r, 150)); // copies are saved just after the reply

  // A brand-new form, with no backend code of its own.
  const fields = { 'Your name': 'Franchise Person', Mobile: '9876500011', City: 'Kota', 'Has premises': true };
  const sent = await call('POST', '/forms/franchise-enquiry', { body: { title: 'Franchise enquiry', page: '/franchise', fields }, headers: { referer: 'https://evil.example/x' } });
  assert.equal(sent.status, 201);
  assert.equal((await call('POST', '/forms/Bad_Name!', { body: { title: 'X form', fields } })).status, 404);
  assert.equal((await call('POST', '/forms/empty-form', { body: { title: 'Empty form', fields: {} } })).status, 422);
  assert.equal((await call('POST', '/forms/too-long', { body: { title: 'Long form', fields: { Note: 'x'.repeat(2001) } } })).status, 422);
  assert.equal((await call('POST', '/forms/many', { body: { title: 'Many', fields: Object.fromEntries(Array.from({ length: 31 }, (_, i) => [`Q${i}`, 'a'])) } })).status, 422);
  assert.equal((await call('POST', '/forms/nested', { body: { title: 'Nested', fields: { Q: { $gt: '' } } } })).status, 422);
  const bot = await call('POST', '/forms/franchise-enquiry', { body: { title: 'Franchise enquiry', fields, website: 'spam' } });
  assert.equal(bot.status, 201);
  assert.equal(await FormSubmission.countDocuments({ form: 'franchise-enquiry' }), 1, 'the honeypot stores nothing');

  // Forms with their own routes are copied in too; sign-up never copies the password.
  await call('POST', '/enquiries', { body: { ...enquiry, type: 'demo', studentName: 'Demo Seeker', mobile: '9876500022' } });
  await call('POST', '/auth/register', { body: { ...student, email: 'forms@example.test', mobile: '9876500033' } });
  await settle();
  const signUp = await FormSubmission.findOne({ form: 'student-sign-up', email: 'forms@example.test' }).lean();
  assert.ok(signUp);
  assert.doesNotMatch(JSON.stringify(signUp), /password1/);

  // Admin only.
  assert.equal((await call('GET', '/admin/forms')).status, 401);
  const studentToken = (await call('POST', '/auth/login', { body: { identifier: 'forms@example.test', password: 'password1' } })).json.data.accessToken;
  assert.equal((await call('GET', '/admin/forms/summary', { token: studentToken })).status, 403);

  // The summary lists each form by itself, so a new form needs no admin change.
  const summary = (await call('GET', '/admin/forms/summary', { token: adminToken })).json.data;
  const franchise = summary.find((s: any) => s.form === 'franchise-enquiry');
  assert.deepEqual([franchise.title, franchise.total, franchise.unread], ['Franchise enquiry', 1, 1]);
  assert.ok(summary.some((s: any) => s.form === 'free-demo'));

  const list = (await call('GET', '/admin/forms?form=franchise-enquiry', { token: adminToken })).json;
  const item = list.data[0];
  assert.equal(item.name, 'Franchise Person');
  assert.equal(item.mobile, '9876500011');
  assert.equal(item.page, '/franchise');
  assert.deepEqual(item.fields.map((f: any) => f.label), ['Your name', 'Mobile', 'City', 'Has premises']);
  assert.equal(item.fields[3].value, 'true');
  assert.equal((await call('GET', '/admin/forms?q=Kota', { token: adminToken })).json.meta.total, 1, 'answers are searchable');

  assert.equal((await call('PATCH', `/admin/forms/${item.id}`, { token: adminToken, body: { isRead: true } })).json.data.isRead, true);
  assert.equal((await call('GET', '/admin/forms?isRead=false&form=franchise-enquiry', { token: adminToken })).json.meta.total, 0);
  await call('POST', '/admin/forms/read-all', { token: adminToken });
  assert.equal(await FormSubmission.countDocuments({ isRead: false }), 0);

  // Deleting an enquiry removes its copy; old enquiries are copied once, keeping their date.
  const demo = (await call('GET', '/admin/enquiries?q=Demo Seeker', { token: adminToken })).json.data[0];
  await call('DELETE', `/admin/enquiries/${demo.id}`, { token: adminToken });
  assert.equal(await FormSubmission.countDocuments({ enquiry: demo.id }), 0);
  const old = await Enquiry.create({ ...enquiry, type: 'contact', studentName: 'Old Contact', createdAt: new Date('2025-01-02T10:00:00Z') });
  await syncEnquiryForms();
  await syncEnquiryForms();
  const copies = await FormSubmission.find({ enquiry: old._id }).lean();
  assert.equal(copies.length, 1);
  assert.equal((copies[0] as any).createdAt.toISOString(), '2025-01-02T10:00:00.000Z');
  assert.equal((copies[0] as any).form, 'contact');

  assert.equal((await call('DELETE', `/admin/forms/${item.id}`, { token: adminToken })).status, 200);
  assert.equal((await call('DELETE', `/admin/forms/${item.id}`, { token: adminToken })).status, 404);
});

test('study material PDFs upload, open, download and are removed with their entry', async () => {
  assert.equal((await call('POST', '/admin/study-materials', { body: { title: 'x', category: 'neet' } })).status, 401);
  assert.equal((await call('POST', '/admin/study-materials', { token: adminToken, body: { title: 'State notes', category: 'state-board' } })).status, 422);
  const made = await call('POST', '/admin/study-materials', { token: adminToken, body: { title: 'Physics formula sheet', category: 'jee-main', subject: 'Physics' } });
  assert.equal(made.status, 201);
  const id = made.json.data.id;
  const put = (bytes: string) => {
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: 'application/pdf' }), 'Formulas.pdf');
    return fetch(`${base}/admin/study-materials/${id}/file`, { method: 'POST', headers: { Authorization: `Bearer ${adminToken}` }, body: form });
  };
  assert.equal((await fetch(`${base}/study-materials/${id}/file`)).status, 404);
  assert.equal((await put('nope')).status, 400);
  assert.equal((await put('%PDF-1.4 formulas')).status, 201);
  const listed = (await call('GET', '/study-materials?category=jee-main')).json;
  assert.equal(listed.meta.total, 1);
  assert.equal(listed.data[0].file.name, 'Formulas.pdf');
  assert.equal((await call('GET', '/study-materials?category=neet')).json.meta.total, 0);
  const open = await fetch(`${base}/study-materials/${id}/file`);
  assert.equal(open.headers.get('content-type'), 'application/pdf');
  assert.match(open.headers.get('content-disposition')!, /^inline; filename="udvexa-jee-main-physics-formula-sheet\.pdf"/);
  assert.equal(await open.text(), '%PDF-1.4 formulas');
  assert.match((await fetch(`${base}/study-materials/${id}/file?download=1`)).headers.get('content-disposition')!, /^attachment/);
  assert.equal((await call('DELETE', `/admin/study-materials/${id}`, { token: adminToken })).status, 200);
  assert.equal((await fetch(`${base}/study-materials/${id}/file`)).status, 404);
});

test('site content saves valid changes and refuses invalid ones', async () => {
  const site = (await call('GET', '/site')).json.data;
  site.contact.whatsapp = '+91 98765 43210';
  assert.equal((await call('PUT', '/admin/site', { token: adminToken, body: site })).status, 200);
  assert.equal((await call('GET', '/site')).json.data.contact.whatsapp, '919876543210');
  assert.equal((await call('PUT', '/admin/site', { token: adminToken, body: { ...site, social: { ...site.social, x: 'javascript:alert(1)' } } })).status, 422);
});

test('admins cannot lock themselves out, and deactivated accounts lose access at once', async () => {
  const users = (await call('GET', '/admin/users', { token: adminToken })).json.data;
  const me = users.find((u: any) => u.role === 'admin');
  const other = users.find((u: any) => u.email === student.email);
  assert.equal((await call('PUT', `/admin/users/${me.id}`, { token: adminToken, body: { ...me, role: 'student' } })).status, 400);
  const token = (await call('POST', '/auth/login', { body: { identifier: student.email, password: 'password1' } })).json.data.accessToken;
  assert.equal((await call('PUT', `/admin/users/${other.id}`, { token: adminToken, body: { ...other, isActive: false } })).status, 200);
  assert.equal((await call('GET', '/auth/me', { token })).status, 401);
});
