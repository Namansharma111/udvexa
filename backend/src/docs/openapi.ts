import { z, type ZodType } from 'zod';
import * as s from '@udvexa/shared';

/** Request bodies come from the same schemas that validate them, so the docs cannot drift from the code. */
const body = (schema: ZodType) => ({
  required: true,
  content: { 'application/json': { schema: z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any', target: 'openapi-3.0' }) } },
});

const paths: Record<string, Record<string, unknown>> = {};
function route(method: string, path: string, tag: string, summary: string, opts: { body?: ZodType; secured?: boolean; query?: string[] } = {}) {
  const params = [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } }));
  const query = (opts.query ?? []).map((name) => ({ name, in: 'query', schema: { type: 'string' } }));
  (paths[path] ??= {})[method] = {
    tags: [tag], summary, parameters: [...params, ...query],
    ...(opts.body && { requestBody: body(opts.body) }),
    ...(opts.secured && { security: [{ bearerAuth: [] }] }),
    responses: {
      '2XX': { description: 'Success', content: { 'application/json': { schema: { $ref: '#/components/schemas/Success' } } } },
      default: { description: 'Error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
    },
  };
}

const paging = ['page', 'limit', 'q'];

route('get', '/health', 'System', 'Health check');

route('post', '/auth/register', 'Auth', 'Register a student', { body: s.registerSchema });
route('post', '/auth/login', 'Auth', 'Log in with email or mobile number', { body: s.loginSchema });
route('post', '/auth/refresh', 'Auth', 'Get a new access token (cookie on web, body.refreshToken on mobile)');
route('post', '/auth/logout', 'Auth', 'End this session');
route('post', '/auth/forgot-password', 'Auth', 'Email a password reset link', { body: s.forgotPasswordSchema });
route('post', '/auth/reset-password', 'Auth', 'Set a new password from a reset link', { body: s.resetPasswordSchema });
route('get', '/auth/me', 'Auth', 'Current user', { secured: true });
route('patch', '/auth/me', 'Auth', 'Update own profile', { secured: true, body: s.updateProfileSchema });
route('post', '/auth/change-password', 'Auth', 'Change own password', { secured: true, body: s.changePasswordSchema });
route('get', '/auth/me/enquiries', 'Auth', 'Own enquiries', { secured: true });

route('get', '/categories', 'Courses', 'Published categories');
route('get', '/categories/{slug}', 'Courses', 'One category');
route('get', '/courses', 'Courses', 'Published courses (category takes a slug)', { query: [...paging, 'category', 'isPopular'] });
route('get', '/courses/{slug}', 'Courses', 'One course');
route('get', '/faculty', 'Content', 'Published faculty profiles', { query: paging });
route('get', '/testimonials', 'Content', 'Published testimonials', { query: paging });
route('get', '/achievements', 'Content', 'Published results', { query: paging });
route('get', '/faqs', 'Content', 'Published FAQs', { query: [...paging, 'group'] });
route('get', '/blogs', 'Content', 'Published articles', { query: paging });
route('get', '/blogs/{slug}', 'Content', 'One article');
route('get', '/site', 'Content', 'Editable website content');
route('post', '/enquiries', 'Enquiries', 'Send an enquiry or demo request', { body: s.enquirySchema });

route('get', '/admin/stats', 'Admin', 'Dashboard figures', { secured: true });
route('get', '/admin/overview', 'Admin', 'Admin dashboard: students, activity, classes, tests and enquiries', { secured: true });
route('post', '/enquiries/callback', 'Enquiries', 'Request a callback');
route('post', '/forms/{form}', 'Forms', 'Send any website form: { title, page, fields: { question: answer } }. It appears on the admin "Forms filled" page');
route('get', '/admin/forms/summary', 'Admin', 'Each form that has been filled, with totals and how many are new', { secured: true });
route('get', '/admin/forms', 'Admin', 'Forms filled (filter with ?form=, ?isRead=, search with ?q=)', { secured: true });
route('patch', '/admin/forms/{id}', 'Admin', 'Mark a filled form as read or new: { isRead }', { secured: true });
route('post', '/admin/forms/read-all', 'Admin', 'Mark every new form as read (only one form with ?form=)', { secured: true });
route('delete', '/admin/forms/{id}', 'Admin', 'Delete a filled form', { secured: true });
route('get', '/study-materials', 'Study material', 'List published study material (filter with ?category=)');
route('get', '/study-materials/{id}/file', 'Study material', 'Open a study material PDF (add ?download=1 to save it)');
route('post', '/admin/study-materials/{id}/file', 'Admin', 'Upload a study material PDF (multipart field "file", up to 20 MB)', { secured: true });
route('delete', '/admin/study-materials/{id}/file', 'Admin', 'Remove a study material PDF', { secured: true });
route('get', '/courses/{slug}/lessons', 'Classes', 'List a course’s recorded lectures and live classes, without links, and whether the caller is enrolled');
route('get', '/courses/{slug}/lessons/{id}/play', 'Classes', 'Get the player or join link for a class (free lectures, enrolled students and staff)');
route('post', '/courses/{slug}/lessons/{id}/test/start', 'Classes', 'Start a test, or get its result if already submitted (any signed-in student, from its start time)', { secured: true });
route('post', '/courses/{slug}/lessons/{id}/complete', 'Classes', 'Mark a lecture or class recording as finished', { secured: true });
route('get', '/my/dashboard', 'Classes', 'The signed-in student\'s dashboard: ranks, tests, lectures, attendance, course progress and badges', { secured: true });
route('put', '/my/goal', 'Classes', 'Set the signed-in student\'s weekly goal (1 to 50 activities)', { secured: true });
route('get', '/admin/lessons/{id}/results', 'Admin', 'Results of one test, ranked', { secured: true });
route('put', '/courses/{slug}/lessons/{id}/test/answers', 'Classes', 'Save the answers given so far', { secured: true });
route('post', '/courses/{slug}/lessons/{id}/test/submit', 'Classes', 'Submit a test and get the score with the right answers', { secured: true });
route('get', '/my/courses', 'Classes', 'The signed-in student’s courses with their next live class', { secured: true });
route('get', '/admin/lessons', 'Admin', 'List classes (filter with ?course=, ?kind=)', { secured: true });
route('post', '/admin/lessons', 'Admin', 'Add a recorded lecture or live class', { secured: true });
route('put', '/admin/lessons/{id}', 'Admin', 'Update a class', { secured: true });
route('delete', '/admin/lessons/{id}', 'Admin', 'Delete a class', { secured: true });
route('get', '/site/usat', 'Site', 'Scholarship test (USAT) details');
route('put', '/admin/site/usat', 'Admin', 'Save the scholarship test (USAT) details', { secured: true });
route('get', '/courses/{slug}/brochure', 'Courses', 'Download a course brochure (PDF)');
route('post', '/admin/courses/{id}/brochure', 'Admin', 'Upload a course brochure (multipart field "brochure", PDF up to 10 MB)', { secured: true });
route('delete', '/admin/courses/{id}/brochure', 'Admin', 'Remove a course brochure', { secured: true });
route('post', '/admin/uploads', 'Admin', 'Upload an image (multipart field "image")', { secured: true });
route('put', '/admin/site', 'Admin', 'Replace website content', { secured: true, body: s.siteContentSchema });
route('get', '/admin/enquiries', 'Admin', 'List enquiries', { secured: true, query: [...paging, 'status', 'type'] });
route('patch', '/admin/enquiries/{id}', 'Admin', 'Update status and notes', { secured: true, body: s.enquiryUpdateSchema });
route('delete', '/admin/enquiries/{id}', 'Admin', 'Delete an enquiry', { secured: true });

const crud: [string, string, ZodType, ZodType?][] = [
  ['categories', 'category', s.categorySchema], ['courses', 'course', s.courseSchema], ['faculty', 'faculty profile', s.facultySchema],
  ['testimonials', 'testimonial', s.testimonialSchema], ['achievements', 'result', s.achievementSchema], ['faqs', 'FAQ', s.faqSchema],
  ['blogs', 'blog post', s.blogSchema], ['users', 'user', s.adminCreateUserSchema, s.adminUpdateUserSchema],
];
for (const [path, name, create, update] of crud) {
  route('get', `/admin/${path}`, 'Admin', `List ${path}`, { secured: true, query: paging });
  route('post', `/admin/${path}`, 'Admin', `Add a ${name}`, { secured: true, body: create });
  route('get', `/admin/${path}/{id}`, 'Admin', `Get one ${name}`, { secured: true });
  route('put', `/admin/${path}/{id}`, 'Admin', `Replace a ${name}`, { secured: true, body: update ?? create });
  route('delete', `/admin/${path}/{id}`, 'Admin', `Delete a ${name}`, { secured: true });
}

const str = { type: 'string' };
export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Udvexa API', version: '1.0.0', description: 'REST API for the Udvexa website and mobile apps.' },
  servers: [{ url: '/api/v1' }],
  paths,
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Success: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true }, message: str, data: {},
          meta: { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, totalPages: { type: 'integer' } } },
        },
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' }, message: str,
              details: { type: 'array', items: { type: 'object', properties: { field: str, message: str } } },
            },
          },
        },
      },
    },
  },
};
