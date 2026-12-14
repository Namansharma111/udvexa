import { useState, type FormEvent, type ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { messageOf } from '@/api/client';
import { submitWebsiteForm, type FormAnswers } from '@/services/forms';

/** Controls whose answers are never sent, whatever the form. */
const NEVER_SEND = new Set(['password', 'file', 'hidden', 'submit', 'button', 'reset', 'image']);

/** The question a control answers: its label, else its aria-label, placeholder or name. */
function questionOf(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) {
  const label = el.labels?.[0]?.textContent ?? el.getAttribute('aria-label') ?? el.getAttribute('placeholder') ?? el.name;
  return label.replace(/\s*\((optional|required)\)\s*/gi, ' ').replace(/[*:]\s*$/, '').replace(/\s+/g, ' ').trim();
}

export function readAnswers(form: HTMLFormElement): FormAnswers {
  const answers: FormAnswers = {};
  for (const el of Array.from(form.elements) as (HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)[]) {
    if (!('value' in el) || !el.name || el.disabled || el.name === 'website' || NEVER_SEND.has(el.type)) continue;
    const question = questionOf(el);
    if (!question) continue;
    if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
      if (!el.checked) continue;
      // A group of checkboxes or radios shares one question: its fieldset legend, or the name.
      const group = el.closest('fieldset')?.querySelector('legend')?.textContent?.trim() || el.name;
      const answer = el.type === 'checkbox' && el.value === 'on' ? 'Yes' : el.value;
      const key = el.type === 'radio' || form.querySelectorAll(`[name="${CSS.escape(el.name)}"]`).length > 1 ? group : question;
      answers[key] = answers[key] ? `${answers[key]}, ${answer}` : answer;
      continue;
    }
    if (el instanceof HTMLSelectElement && el.multiple) answers[question] = Array.from(el.selectedOptions).map((o) => o.text).join(', ');
    else answers[question] = el.value;
  }
  return answers;
}

/**
 * A form that sends itself to the admin "Forms filled" page. Put normal labelled fields inside; nothing else to wire up.
 *
 *   <WebsiteForm form="franchise-enquiry" title="Franchise enquiry">
 *     <TextField label="Your name" name="name" required />
 *     <TextField label="Mobile" name="mobile" required />
 *   </WebsiteForm>
 *
 * Each field needs a `name`. Its label becomes the question shown to staff. Password and file fields are never sent.
 */
export function WebsiteForm({ form, title, children, submitLabel = 'Send', thanks = 'Thank you. We have received your details.', className = '', onSent }: {
  form: string; title: string; children: ReactNode; submitLabel?: string; thanks?: string; className?: string; onSent?: () => void;
}) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    setState('sending');
    setError('');
    try {
      const honeypot = (el.elements.namedItem('website') as HTMLInputElement | null)?.value ?? '';
      await submitWebsiteForm(form, title, readAnswers(el), honeypot);
      setState('sent');
      onSent?.();
    } catch (err) {
      setError(messageOf(err));
      setState('idle');
    }
  };
  if (state === 'sent') return <p role="status" className="flex items-center gap-2 rounded-lg bg-green-50 p-4 font-medium text-green-800"><CheckCircle2 className="size-5" aria-hidden />{thanks}</p>;
  return (
    <form onSubmit={submit} className={`space-y-5 ${className}`}>
      {children}
      {/* Honeypot: hidden from people, so only bots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-px opacity-0" />
      {error && <p role="alert" className="text-danger">{error}</p>}
      <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : submitLabel}</button>
    </form>
  );
}
