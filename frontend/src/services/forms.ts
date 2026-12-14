import { send } from '@/api/client';

export type FormAnswers = Record<string, string | number | boolean>;

/**
 * Sends any website form to the admin "Forms filled" page. No backend change is needed for a new form.
 *
 *   submitWebsiteForm('franchise-enquiry', 'Franchise enquiry', { 'Your name': name, Mobile: mobile, City: city })
 *
 * `form` is a short web-style name (lowercase letters, numbers and hyphens). Each key of `answers` is the question
 * as the visitor saw it. Never send passwords or card details.
 * The easiest way is the <WebsiteForm> component, which does this for you.
 */
export const submitWebsiteForm = (form: string, title: string, answers: FormAnswers, honeypot = '') =>
  send<{ id: string } | null>('post', `/forms/${encodeURIComponent(form)}`, { title, page: window.location.pathname, fields: answers, website: honeypot });
