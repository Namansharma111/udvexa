import type { Request } from 'express';
import { FORM_LIMITS, type FormField } from '@udvexa/shared';
import { Enquiry } from '../enquiries/enquiry.model';
import { FormSubmission } from './form.model';

/**
 * Every form on the website ends up here.
 *  - A new form needs no backend work: the website sends it to POST /api/v1/forms/<form-name> (see form.routes.ts)
 *    and it appears on the admin "Forms filled" page under its own heading.
 *  - A form with its own route (enquiries, sign-up) calls recordForm() after saving, as those routes do.
 */
export interface FormInput {
  form: string;
  title: string;
  /** Question → answer, in the order the visitor saw them. Empty answers are left out. Never pass passwords. */
  fields: Record<string, unknown>;
  page?: string;
  user?: unknown;
  enquiry?: unknown;
  createdAt?: Date;
}

const pick = (fields: FormField[], test: RegExp, skip?: RegExp) => fields.find((f) => test.test(f.label) && !skip?.test(f.label))?.value ?? '';

/** The path of the page a request came from, if the browser said. Only the path is kept. */
export function pageOf(req: Request) {
  try { return new URL(req.get('referer') ?? '').pathname.slice(0, 200); } catch { return ''; }
}

export function toFields(fields: Record<string, unknown>): FormField[] {
  return Object.entries(fields)
    .map(([label, value]) => ({ label: label.trim().slice(0, FORM_LIMITS.label), value: value == null ? '' : String(value).trim().slice(0, FORM_LIMITS.value) }))
    .filter((f) => f.label && f.value)
    .slice(0, FORM_LIMITS.fields);
}

export async function recordForm(input: FormInput) {
  const fields = toFields(input.fields);
  return FormSubmission.create({
    form: input.form, title: input.title, page: input.page ?? '', fields,
    name: pick(fields, /name/i, /parent|father|mother|guardian|school/i),
    mobile: pick(fields, /mobile|phone|whatsapp/i),
    email: pick(fields, /e-?mail/i),
    user: input.user ?? null, enquiry: input.enquiry ?? null,
    ...(input.createdAt && { createdAt: input.createdAt }),
  });
}

/** Saving the form copy must never make the visitor's own submission fail. */
export function recordFormQuietly(input: FormInput) {
  recordForm(input).catch((error) => console.error(`Could not record the "${input.form}" form:`, error));
}

/* ---------- Enquiries ---------- */

const ENQUIRY_FORMS: Record<string, { form: string; title: string }> = {
  enquiry: { form: 'enquiry', title: 'Enquiry form' },
  demo: { form: 'free-demo', title: 'Free demo booking' },
  contact: { form: 'contact', title: 'Contact form' },
  enrol: { form: 'enrolment', title: 'Enrolment form' },
  usat: { form: 'usat-registration', title: 'USAT registration' },
  callback: { form: 'callback', title: 'Call-back request' },
};

export function enquiryForm(e: any, extra: Record<string, unknown> = {}): FormInput {
  const kind = ENQUIRY_FORMS[e.type] ?? ENQUIRY_FORMS.enquiry;
  return {
    ...kind, user: e.user, enquiry: e._id, createdAt: e.createdAt,
    fields: {
      'Student name': e.studentName, 'Parent name': e.parentName, Mobile: e.mobile, Email: e.email,
      Class: e.currentClass, Course: e.interestedCourse, 'Learning mode': e.preferredMode, ...extra, Message: e.message,
    },
  };
}

/** Copies enquiries made before the "Forms filled" page existed, once. Safe to run on every start. */
export async function syncEnquiryForms() {
  const done = await FormSubmission.distinct('enquiry', { enquiry: { $ne: null } });
  const missing = await Enquiry.find({ _id: { $nin: done } }).lean();
  for (const e of missing) {
    try { await recordForm(enquiryForm(e)); } catch (error: any) { if (error?.code !== 11000) throw error; }
  }
  return missing.length;
}
