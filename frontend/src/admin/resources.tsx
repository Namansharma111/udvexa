import type { ZodType } from 'zod';
import { Link } from 'react-router-dom';
import * as s from '@udvexa/shared';
import { formatDate } from '@/utils/format';
import { Badge, type Column, type Filter } from './ui';
import type { FieldDef } from './FormFields';

/** Everything the admin area needs to know to list and edit one kind of record. */
export interface Resource {
  title: string;
  singular: string;
  schema: ZodType;
  /** Different rules when editing, if any. */
  editSchema?: ZodType;
  fields: FieldDef[];
  editFields?: FieldDef[];
  columns: Column<any>[];
  filters?: Filter[];
  defaults: Record<string, unknown>;
  /** Public caches to refresh after a change. */
  invalidates?: string[];
  nameOf: (row: any) => string;
}

const published: FieldDef = { name: 'isPublished', label: 'Show on website', type: 'toggle' };
const orderField: FieldDef = { name: 'order', label: 'Display order', type: 'number', hint: 'Lower numbers come first.' };
const slugField: FieldDef = { name: 'slug', label: 'Web address', optional: true, hint: 'Leave blank to create it from the title.' };
const artwork: FieldDef = { name: 'artwork', label: 'Illustration', type: 'select', options: s.ARTWORKS, hint: 'Shown when there is no image.' };
const demo: FieldDef = { name: 'isDemo', label: 'Mark as demo content', type: 'toggle' };

const statusColumn: Column<any> = { label: 'Status', render: (r) => <div className="flex gap-1.5"><Badge tone={r.isPublished ? 'green' : 'grey'}>{r.isPublished ? 'Published' : 'Hidden'}</Badge>{r.isDemo && <Badge tone="amber">Demo</Badge>}</div> };
const publishedFilter: Filter = { key: 'isPublished', label: 'Status', options: [{ value: 'true', label: 'Published' }, { value: 'false', label: 'Hidden' }] };
const orderColumn: Column<any> = { label: 'Order', render: (r) => r.order };

const userFields: FieldDef[] = [
  { name: 'name', label: 'Full name' },
  { name: 'role', label: 'Role', type: 'select', options: s.ROLES, hint: 'Faculty can manage blog posts. Admins can manage everything.' },
];
const classField: FieldDef = { name: 'currentClass', label: 'Current class', type: 'select', options: ['', ...s.CURRENT_CLASSES] };

const titledFields: FieldDef[] = [{ name: 'title', label: 'Title', wide: true }, { name: 'text', label: 'Description', type: 'textarea', rows: 2, wide: true }];
const heading = (label: string): FieldDef => ({ name: `heading-${label}`, label, type: 'heading', wide: true });
const rowsField = (name: string, label: string, fields: FieldDef[], blank: Record<string, unknown>): FieldDef => ({ name, label, type: 'rows', wide: true, fields, blank });
const courseDetailFields: FieldDef[] = [
  heading('Course card'),
  { name: 'targetLabel', label: 'Target year', optional: true, hint: 'For example, Target 2028.' }, { name: 'badge', label: 'Badge', type: 'select', options: s.COURSE_BADGES },
  { name: 'startMonth', label: 'Starts', optional: true, hint: 'For example, April 2027.' }, { name: 'endMonth', label: 'Ends', optional: true },
  { name: 'scheduleSummary', label: 'Class timings in brief', optional: true, hint: 'For example, Mon to Fri, 3 hrs.' },
  { name: 'scheduleIsDemo', label: 'Mark dates and timings as demo', type: 'toggle' },
  { name: 'brochure', label: 'Brochure', type: 'brochure', wide: true },
  heading('Fees'),
  { name: 'pricing.originalPrice', label: 'Original price (₹)', type: 'number' }, { name: 'pricing.price', label: 'Price after discount (₹)', type: 'number', hint: 'Enter 0 to hide the fee.' },
  { name: 'pricing.registrationFee', label: 'Registration fee (₹)', type: 'number', hint: 'Enter 0 to hide it.' }, { name: 'pricing.note', label: 'Note under the fee', optional: true }, { name: 'pricing.isDemo', label: 'Mark fee as demo', type: 'toggle', wide: true },
  rowsField('pricing.plans', 'Payment plans', [{ name: 'name', label: 'Plan' }, { name: 'amount', label: 'Amount (₹)', type: 'number' }, { name: 'unit', label: 'How often', optional: true }, { name: 'detail', label: 'Detail', optional: true }], { name: '', amount: 0, unit: '', detail: '' }),
  heading('Course page sections'),
  rowsField('syllabus', 'Syllabus', [{ name: 'subject', label: 'Subject' }, { name: 'focus', label: 'Teaching focus', optional: true }, { name: 'topics', label: 'Chapters', type: 'list', rows: 8, wide: true }], { subject: '', focus: '', topics: [] }),
  rowsField('classes', 'Live and recorded classes', [{ name: 'title', label: 'Title' }, { name: 'kind', label: 'Type', type: 'select', options: s.CLASS_KINDS }, { name: 'text', label: 'Description', type: 'textarea', rows: 2, wide: true }, { name: 'isAvailable', label: 'Show on the course page', type: 'toggle', wide: true }], { title: '', kind: 'live', text: '', isAvailable: true }),
  rowsField('batches', 'Batches', [{ name: 'name', label: 'Batch' }, { name: 'starts', label: 'Starts', optional: true }, { name: 'days', label: 'Days', optional: true }, { name: 'timing', label: 'Timing', optional: true }, { name: 'mode', label: 'Mode', type: 'select', options: s.LEARNING_MODES }], { name: '', starts: '', days: '', timing: '', mode: 'Online' }),
  rowsField('schedule', 'Weekly schedule', [{ name: 'day', label: 'Days' }, { name: 'time', label: 'Time' }, { name: 'detail', label: 'What happens', optional: true, wide: true }], { day: '', time: '', detail: '' }),
  rowsField('practice', 'Study material and tests', [{ name: 'kind', label: 'Type', type: 'select', options: s.PRACTICE_KINDS }, ...titledFields], { kind: 'material', title: '', text: '' }),
  rowsField('support', 'Support and progress', titledFields, { title: '', text: '' }),
  rowsField('faqs', 'Questions and answers', [{ name: 'question', label: 'Question', wide: true }, { name: 'answer', label: 'Answer', type: 'textarea', rows: 3, wide: true }], { question: '', answer: '' }),
  heading('Display'),
];

export const resources: Record<string, Resource> = {
  users: {
    title: 'Students and staff', singular: 'user', schema: s.adminCreateUserSchema, editSchema: s.adminUpdateUserSchema, nameOf: (r) => r.name,
    defaults: { name: '', email: '', mobile: '', password: '', role: 'student', currentClass: '', isActive: true },
    fields: [...userFields, { name: 'email', label: 'Email' }, { name: 'mobile', label: 'Mobile number' }, { name: 'password', label: 'Password', type: 'password', hint: 'At least 8 characters, with a letter and a number.' }, classField],
    editFields: [...userFields, classField, { name: 'rollNumber', label: 'Roll number', optional: true, hint: 'Given to each student automatically. Change it only to match your own records.' }, { name: 'isActive', label: 'Account is active', type: 'toggle' }, { name: 'courses', label: 'Enrolled courses', type: 'courses', wide: true, hint: 'The student can watch the recorded lectures and join the live classes of these courses.' }],
    columns: [
      { label: 'Name', render: (r) => <><span className="block">{r.name}</span>{r.rollNumber && <span className="text-muted tabular-nums">{r.rollNumber}</span>}</> },
      { label: 'Contact', render: (r) => <><span className="block">{r.email}</span><span className="text-muted">{r.mobile}</span></> },
      { label: 'Role', render: (r) => <Badge tone={r.role === 'admin' ? 'amber' : r.role === 'faculty' ? 'blue' : 'grey'}>{r.role[0].toUpperCase() + r.role.slice(1)}</Badge> },
      { label: 'Class', render: (r) => r.currentClass, className: 'whitespace-nowrap' },
      { label: 'Courses', render: (r) => r.courses?.length || '' },
      { label: 'Joined', render: (r) => formatDate(r.createdAt), className: 'whitespace-nowrap' },
      { label: 'Status', render: (r) => <Badge tone={r.isActive ? 'green' : 'grey'}>{r.isActive ? 'Active' : 'Deactivated'}</Badge> },
    ],
    filters: [{ key: 'role', label: 'Role', options: [{ value: 'student', label: 'Students' }, { value: 'faculty', label: 'Faculty' }, { value: 'admin', label: 'Admins' }] }, { key: 'isActive', label: 'Status', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Deactivated' }] }],
  },
  courses: {
    title: 'Courses', singular: 'course', schema: s.courseSchema, nameOf: (r) => r.title, invalidates: ['courses'],
    defaults: { title: '', slug: '', category: '', classLevel: '', summary: '', description: '', duration: '', targetStudents: '', modes: ['Online'], subjects: [], objectives: [], outcomes: [], features: [], studyMaterial: '', testSeries: '', targetLabel: '', badge: '', startMonth: '', endMonth: '', scheduleSummary: '', pricing: { originalPrice: 0, price: 0, registrationFee: 0, isDemo: false, note: '', plans: [] }, syllabus: [], classes: [], batches: [], schedule: [], scheduleIsDemo: false, practice: [], support: [], faqs: [], image: '', artwork: 'projectile', order: 0, isPopular: false, isPublished: true },
    fields: [
      { name: 'title', label: 'Course title' }, { name: 'category', label: 'Category', type: 'category' },
      { name: 'classLevel', label: 'Class level', hint: 'For example, Class 11.' }, { name: 'duration', label: 'Duration' },
      { name: 'summary', label: 'Short summary', type: 'textarea', rows: 2, wide: true, hint: 'One sentence, shown on course cards.' },
      { name: 'description', label: 'Description', type: 'textarea', rows: 7, wide: true, hint: 'Leave a blank line between paragraphs.' },
      { name: 'targetStudents', label: 'Who it is for', type: 'textarea', rows: 2, wide: true },
      { name: 'subjects', label: 'Subjects', type: 'list' }, { name: 'objectives', label: 'Course objectives', type: 'list' }, { name: 'outcomes', label: 'Learning outcomes', type: 'list' },
      { name: 'features', label: 'What is included', type: 'list' }, { name: 'modes', label: 'Learning modes', type: 'checks', options: s.LEARNING_MODES },
      { name: 'studyMaterial', label: 'Study material', type: 'textarea', optional: true }, { name: 'testSeries', label: 'Test series', type: 'textarea', optional: true },
      ...courseDetailFields,
      { name: 'image', label: 'Course photo', type: 'image', wide: true }, artwork, orderField, slugField,
      { name: 'isPopular', label: 'Show in popular courses', type: 'toggle' }, published,
    ],
    columns: [
      { label: 'Course', render: (r) => r.title }, { label: 'Category', render: (r) => r.category?.name ?? 'None' }, { label: 'Class', render: (r) => r.classLevel, className: 'whitespace-nowrap' }, orderColumn,
      { label: 'Status', render: (r) => <div className="flex gap-1.5"><Badge tone={r.isPublished ? 'green' : 'grey'}>{r.isPublished ? 'Published' : 'Hidden'}</Badge>{r.isPopular && <Badge tone="blue">Popular</Badge>}{r.pricing?.isDemo && <Badge tone="amber">Demo fee</Badge>}</div> },
    ],
    filters: [publishedFilter],
  },
  categories: {
    title: 'Course categories', singular: 'category', schema: s.categorySchema, nameOf: (r) => r.name, invalidates: ['categories', 'courses'],
    defaults: { name: '', slug: '', tagline: '', description: '', highlights: [], image: '', artwork: 'projectile', order: 0, isPublished: true },
    fields: [{ name: 'name', label: 'Name' }, slugField, { name: 'tagline', label: 'One-line summary', wide: true }, { name: 'description', label: 'Description', type: 'textarea', rows: 6, wide: true, hint: 'Leave a blank line between paragraphs.' }, { name: 'highlights', label: 'Highlights', type: 'list', wide: true, rows: 4 }, { name: 'image', label: 'Image', type: 'image', wide: true }, artwork, orderField, published],
    columns: [{ label: 'Category', render: (r) => r.name }, { label: 'Summary', render: (r) => <span className="line-clamp-1 max-w-md">{r.tagline}</span> }, orderColumn, statusColumn],
  },
  faculty: {
    title: 'Faculty profiles', singular: 'faculty profile', schema: s.facultySchema, nameOf: (r) => r.name, invalidates: ['faculty'],
    defaults: { name: '', subject: '', qualification: '', experience: '', bio: '', image: '', isDemo: false, order: 0, isPublished: true },
    fields: [{ name: 'name', label: 'Name' }, { name: 'subject', label: 'Subject' }, { name: 'qualification', label: 'Qualification', optional: true }, { name: 'experience', label: 'Experience', optional: true }, { name: 'bio', label: 'About', type: 'textarea', optional: true, wide: true }, { name: 'image', label: 'Photo', type: 'image', wide: true }, orderField, demo, published],
    columns: [{ label: 'Name', render: (r) => r.name }, { label: 'Subject', render: (r) => r.subject }, { label: 'Qualification', render: (r) => r.qualification }, orderColumn, statusColumn],
    filters: [publishedFilter],
  },
  achievements: {
    title: 'Results', singular: 'result', schema: s.achievementSchema, nameOf: (r) => `${r.studentName}, ${r.exam}`, invalidates: ['achievements'],
    defaults: { studentName: '', exam: '', result: '', year: '', note: '', image: '', isDemo: false, order: 0, isPublished: true },
    fields: [{ name: 'studentName', label: 'Student name' }, { name: 'exam', label: 'Exam' }, { name: 'result', label: 'Result', hint: 'For example, a rank or percentile.' }, { name: 'year', label: 'Year', optional: true }, { name: 'note', label: 'Note for staff', type: 'textarea', rows: 2, optional: true, wide: true }, { name: 'image', label: 'Photo', type: 'image', wide: true }, orderField, demo, published],
    columns: [{ label: 'Student', render: (r) => r.studentName }, { label: 'Exam', render: (r) => r.exam }, { label: 'Result', render: (r) => r.result }, { label: 'Year', render: (r) => r.year }, statusColumn],
    filters: [publishedFilter],
  },
  testimonials: {
    title: 'Testimonials', singular: 'testimonial', schema: s.testimonialSchema, nameOf: (r) => r.name, invalidates: ['testimonials'],
    defaults: { name: '', detail: '', quote: '', image: '', isDemo: false, order: 0, isPublished: true },
    fields: [{ name: 'name', label: 'Name' }, { name: 'detail', label: 'Course or exam' }, { name: 'quote', label: 'Testimonial', type: 'textarea', wide: true }, { name: 'image', label: 'Photo', type: 'image', wide: true }, orderField, demo, published],
    columns: [{ label: 'Name', render: (r) => r.name }, { label: 'Course or exam', render: (r) => r.detail }, { label: 'Testimonial', render: (r) => <span className="line-clamp-1 max-w-sm">{r.quote}</span> }, statusColumn],
    filters: [publishedFilter],
  },
  blogs: {
    title: 'Blog posts', singular: 'blog post', schema: s.blogSchema, nameOf: (r) => r.title, invalidates: ['blogs'],
    defaults: { title: '', slug: '', excerpt: '', body: '', author: 'Udvexa Team', tags: [], image: '', isPublished: false },
    fields: [{ name: 'title', label: 'Title', wide: true }, { name: 'excerpt', label: 'Short excerpt', type: 'textarea', rows: 2, wide: true }, { name: 'body', label: 'Article', type: 'textarea', rows: 16, wide: true, hint: 'Use ## for a heading, **bold** for bold, and - for a list.' }, { name: 'author', label: 'Author' }, slugField, { name: 'tags', label: 'Tags', type: 'list', rows: 3 }, { name: 'image', label: 'Image', type: 'image' }, { ...published, label: 'Publish' }],
    columns: [{ label: 'Title', render: (r) => r.title }, { label: 'Author', render: (r) => r.author }, { label: 'Published', render: (r) => formatDate(r.publishedAt), className: 'whitespace-nowrap' }, { label: 'Status', render: (r) => <Badge tone={r.isPublished ? 'green' : 'grey'}>{r.isPublished ? 'Published' : 'Draft'}</Badge> }],
    filters: [publishedFilter],
  },
  lessons: {
    title: 'Classes', singular: 'class', schema: s.lessonSchema, nameOf: (r) => r.title, invalidates: ['lessons'],
    defaults: { course: '', kind: 'recorded', title: '', subject: '', chapter: '', teacher: '', startsAt: '', durationMinutes: 60, videoUrl: '', recordingUrl: '', isFree: false, isDemo: false, order: 0, isPublished: true, questions: [], marksCorrect: 4, marksWrong: 1 },
    fields: [
      { name: 'course', label: 'Course', type: 'course' },
      { name: 'kind', label: 'Type', type: 'select', options: [{ value: 'recorded', label: 'Recorded lecture' }, { value: 'live', label: 'Live class' }, { value: 'test', label: 'Test' }] },
      { name: 'title', label: 'Title', wide: true },
      { name: 'subject', label: 'Subject', optional: true, hint: 'As written in the course syllabus, for example Physics.' },
      { name: 'chapter', label: 'Chapter', optional: true, hint: 'Type the chapter name exactly as in the syllabus to show the lecture or test under it.' },
      { name: 'videoUrl', label: 'Video or class link', optional: true, wide: true, hint: 'A YouTube, Vimeo or Google Drive video, an .mp4 file, or a Zoom or Google Meet link for a live class. Only enrolled students get it, unless it is a free demo. Leave empty for a test.' },
      { name: 'recordingUrl', label: 'Recording of the live class', optional: true, wide: true, hint: 'Add it after the class. Students who missed the class watch it from the class schedule.' },
      { name: 'startsAt', label: 'Date and time', type: 'datetime', optional: true, hint: 'India time. Needed for live classes and tests. It sets the day the class or test appears on.' },
      { name: 'durationMinutes', label: 'Length in minutes', type: 'number', hint: 'For a test, the time limit.' },
      { name: 'teacher', label: 'Teacher', optional: true },
      orderField,
      { name: 'isFree', label: 'Free demo class: anyone can watch, no login or enrolment', type: 'toggle', wide: true }, demo, published,
      { name: 'questions', label: 'Test questions', type: 'questions', wide: true },
    ],
    columns: [
      { label: 'Title', render: (r) => <><span className="block">{r.title}</span><span className="text-muted">{[r.subject, r.chapter !== r.title && r.chapter].filter(Boolean).join(' · ')}</span></> },
      { label: 'Course', render: (r) => r.course?.title ?? '' },
      { label: 'Type', render: (r) => <Badge tone={r.kind === 'live' ? 'amber' : r.kind === 'test' ? 'green' : 'blue'}>{r.kind === 'live' ? 'Live' : r.kind === 'test' ? 'Test' : 'Recorded'}</Badge> },
      { label: 'When', render: (r) => (r.startsAt ? new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(r.startsAt)) : ''), className: 'whitespace-nowrap' },
      { label: 'Link', render: (r) => r.kind === 'test' ? <span className="flex items-center gap-2"><Badge tone="grey">{r.questions?.length ?? 0} questions</Badge><Link to={`/admin/lessons/${r.id}/results`} className="link whitespace-nowrap">Results</Link></span> : <div className="flex gap-1.5"><Badge tone={r.videoUrl ? 'green' : 'grey'}>{r.videoUrl ? (r.isFree ? 'Added, free demo' : 'Added') : 'Missing'}</Badge>{r.recordingUrl && <Badge tone="blue">Recording</Badge>}</div> },
      statusColumn,
    ],
    filters: [{ key: 'kind', label: 'Type', options: [{ value: 'recorded', label: 'Recorded' }, { value: 'live', label: 'Live' }, { value: 'test', label: 'Tests' }] }, publishedFilter],
  },
  faqs: {
    title: 'FAQs', singular: 'FAQ', schema: s.faqSchema, nameOf: (r) => r.question, invalidates: ['faqs'],
    defaults: { question: '', answer: '', group: 'Admissions', order: 0, isPublished: true },
    fields: [{ name: 'question', label: 'Question', wide: true }, { name: 'answer', label: 'Answer', type: 'textarea', wide: true }, { name: 'group', label: 'Topic', type: 'select', options: ['Admissions', 'JEE', 'NEET', 'Foundation'] }, orderField, published],
    columns: [{ label: 'Question', render: (r) => r.question }, { label: 'Topic', render: (r) => r.group }, orderColumn, statusColumn],
    filters: [{ key: 'group', label: 'Topic', options: ['Admissions', 'JEE', 'NEET', 'Foundation'].map((v) => ({ value: v, label: v })) }, publishedFilter],
  },
};
