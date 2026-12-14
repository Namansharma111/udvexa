import { Router } from 'express';
import { isValidObjectId } from 'mongoose';
import { FORM_KEY, formReadSchema, websiteFormSchema } from '@udvexa/shared';
import { optionalAuth } from '../../middleware/auth';
import { enquiryLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { listResource, type Resource } from '../../utils/crud';
import { AppError, created, notFound, ok } from '../../utils/http';
import { queryString } from '../../utils/text';
import { FormSubmission } from './form.model';
import { pageOf, recordForm } from './form.service';

/* ---------- Public: any form on the website ---------- */

export const formRoutes = Router();

formRoutes.post('/:form', validate(websiteFormSchema), enquiryLimiter, optionalAuth, async (req, res) => {
  const form = String(req.params.form).toLowerCase();
  if (!FORM_KEY.test(form)) throw new AppError(404, 'NOT_FOUND', 'This form does not exist.');
  const { title, page, fields, website } = req.body;
  const thanks = 'Thank you. We have received your details.';
  if (website) return created(res, null, thanks); // honeypot filled in: look successful, store nothing
  const doc = await recordForm({ form, title, fields, page: page || pageOf(req), user: req.user?._id });
  created(res, { id: doc.id }, thanks);
});

/* ---------- Admin: the "Forms filled" page ---------- */

const resource: Resource = {
  name: 'Form', model: FormSubmission, schema: websiteFormSchema,
  search: ['name', 'mobile', 'email', 'title', 'fields.value'], filters: ['form', 'isRead'], sort: { createdAt: -1 },
};

export const adminFormRoutes = Router();

/** One row per form that has ever been filled, so a new form shows up without any change here. */
adminFormRoutes.get('/summary', async (_req, res) => {
  const rows = await FormSubmission.aggregate([
    { $sort: { createdAt: -1 } },
    { $group: { _id: '$form', title: { $first: '$title' }, total: { $sum: 1 }, unread: { $sum: { $cond: ['$isRead', 0, 1] } }, last: { $first: '$createdAt' } } },
    { $sort: { last: -1 } },
  ]);
  ok(res, rows.map((r) => ({ form: r._id, title: r.title, total: r.total, unread: r.unread, last: r.last })));
});

adminFormRoutes.get('/', (req, res) => listResource(resource, req, res));

adminFormRoutes.post('/read-all', async (req, res) => {
  const form = queryString(req.query.form);
  const { modifiedCount } = await FormSubmission.updateMany({ isRead: false, ...(form && { form }) }, { isRead: true });
  ok(res, { updated: modifiedCount }, modifiedCount ? `Marked ${modifiedCount} as read.` : 'Nothing new to mark.');
});

adminFormRoutes.patch('/:id', validate(formReadSchema), async (req, res) => {
  const id = String(req.params.id);
  const doc = isValidObjectId(id) ? await FormSubmission.findByIdAndUpdate(id, { isRead: req.body.isRead }, { returnDocument: 'after' }) : null;
  if (!doc) throw notFound('Form');
  ok(res, doc, req.body.isRead ? 'Marked as read.' : 'Marked as new.');
});

adminFormRoutes.delete('/:id', async (req, res) => {
  const id = String(req.params.id);
  const doc = isValidObjectId(id) ? await FormSubmission.findByIdAndDelete(id) : null;
  if (!doc) throw notFound('Form');
  ok(res, null, 'Form deleted.');
});
