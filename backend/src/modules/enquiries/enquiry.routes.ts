import { Router } from 'express';
import { isValidObjectId } from 'mongoose';
import { callbackSchema, enquirySchema, enquiryUpdateSchema } from '@udvexa/shared';
import { env } from '../../config/env';
import { optionalAuth } from '../../middleware/auth';
import { enquiryLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { sendEmail } from '../../services/email';
import { listResource, type Resource } from '../../utils/crud';
import { created, notFound, ok } from '../../utils/http';
import { FormSubmission } from '../forms/form.model';
import { enquiryForm, pageOf, recordFormQuietly } from '../forms/form.service';
import { Enquiry } from './enquiry.model';

export const enquiryRoutes = Router();

// Validated before it is counted, so typing mistakes do not use up the hourly allowance.
enquiryRoutes.post('/', validate(enquirySchema), enquiryLimiter, optionalAuth, async (req, res) => {
  const { website, ...data } = req.body;
  const thanks = 'Thank you. Our team will contact you soon.';
  if (website) return created(res, null, thanks); // honeypot filled in: look successful, store nothing

  const enquiry = await Enquiry.create({ ...data, user: req.user?._id ?? null });
  recordFormQuietly({ ...enquiryForm(enquiry), page: pageOf(req) });
  const label = data.type === 'demo' ? 'demo request' : data.type === 'enrol' ? 'enrolment request' : data.type === 'usat' ? 'USAT registration' : 'enquiry';
  void sendEmail({
    to: env.ENQUIRY_NOTIFY_TO,
    replyTo: data.email || undefined,
    subject: `New ${label}: ${data.interestedCourse}`,
    text: [
      `Student: ${data.studentName}`, `Parent: ${data.parentName || '-'}`, `Mobile: ${data.mobile}`, `Email: ${data.email || '-'}`,
      `Class: ${data.currentClass}`, `Course: ${data.interestedCourse}`, `Mode: ${data.preferredMode}`, '', data.message || '(no message)',
    ].join('\n'),
  });
  created(res, { id: enquiry.id }, thanks);
});

enquiryRoutes.post('/callback', validate(callbackSchema), enquiryLimiter, optionalAuth, async (req, res) => {
  const { website, preferredTime, ...data } = req.body;
  const thanks = 'Thank you. We will call you soon.';
  if (website) return created(res, null, thanks);
  const message = preferredTime ? `Preferred time to call: ${preferredTime}` : 'Any time';
  const enquiry = await Enquiry.create({ ...data, type: 'callback', message, user: req.user?._id ?? null });
  recordFormQuietly({ ...enquiryForm(enquiry), page: pageOf(req) });
  void sendEmail({
    to: env.ENQUIRY_NOTIFY_TO,
    subject: `Callback request: ${data.interestedCourse}`,
    text: [`Student: ${data.studentName}`, `Mobile: ${data.mobile}`, `Interested in: ${data.interestedCourse}`, message].join('\n'),
  });
  created(res, { id: enquiry.id }, thanks);
});

const resource: Resource = {
  name: 'Enquiry', model: Enquiry, schema: enquirySchema, search: ['studentName', 'parentName', 'mobile', 'email', 'interestedCourse'],
  filters: ['status', 'type'], sort: { createdAt: -1 },
};

export const adminEnquiryRoutes = Router();
adminEnquiryRoutes.get('/', (req, res) => listResource(resource, req, res));
adminEnquiryRoutes.patch('/:id', validate(enquiryUpdateSchema), async (req, res) => {
  const id = String(req.params.id);
  const doc = isValidObjectId(id) ? await Enquiry.findByIdAndUpdate(id, req.body, { returnDocument: 'after' }) : null;
  if (!doc) throw notFound('Enquiry');
  ok(res, doc, 'Enquiry saved.');
});
adminEnquiryRoutes.delete('/:id', async (req, res) => {
  const id = String(req.params.id);
  const doc = isValidObjectId(id) ? await Enquiry.findByIdAndDelete(id) : null;
  if (!doc) throw notFound('Enquiry');
  await FormSubmission.deleteMany({ enquiry: doc._id });
  ok(res, null, 'Enquiry deleted.');
});
