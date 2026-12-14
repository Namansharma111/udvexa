import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { USAT_GOALS, usatSchema, type Usat } from '@udvexa/shared';
import { send } from '@/api/client';
import { FormError } from '@/components/ui/Fields';
import { Loaded, Skeleton } from '@/components/ui/States';
import { useToast } from '@/context/ToastContext';
import { contentService } from '@/services/content';
import { showServerErrors } from '@/utils/forms';
import { FormField, type FieldDef } from './FormFields';
import { AdminHeader, Panel } from './ui';

const rows = (name: string, label: string, fields: FieldDef[], blank: Record<string, unknown>, hint?: string): FieldDef => ({ name, label, type: 'rows', wide: true, fields, blank, hint });
const groups: { title: string; fields: FieldDef[] }[] = [
  { title: 'Status', fields: [{ name: 'isOpen', label: 'Registration is open', type: 'toggle' }, { name: 'isDemo', label: 'Mark dates, fees and scholarships as demo', type: 'toggle' }] },
  { title: 'About the test', fields: [
    { name: 'name', label: 'Test name', hint: 'For example, USAT 2027.' }, { name: 'maxScholarship', label: 'Largest scholarship', optional: true, hint: 'For example, Up to 50% off tuition.' },
    { name: 'tagline', label: 'Short line under the heading', type: 'textarea', rows: 2, wide: true },
    { name: 'eligibility', label: 'Who can take it' }, { name: 'language', label: 'Language', optional: true },
    { name: 'about', label: 'What is USAT?', type: 'textarea', rows: 6, wide: true, hint: 'Leave a blank line between paragraphs.' },
    rows('highlights', 'Reasons to take it', [{ name: 'title', label: 'Title' }, { name: 'text', label: 'Description', type: 'textarea', rows: 2 }], { title: '', text: '' }),
  ] },
  { title: 'Fees and dates', fields: [
    { name: 'registrationFee', label: 'Registration fee (₹)', type: 'number', hint: 'Enter 0 to hide it.' }, { name: 'originalFee', label: 'Fee before discount (₹)', type: 'number', hint: 'Shown as "was". Enter 0 to hide it.' },
    { name: 'feeNote', label: 'Note under the form', optional: true, wide: true },
    rows('testDates', 'Test dates', [{ name: 'date', label: 'Date' }, { name: 'mode', label: 'How it is taken' }, { name: 'lastDate', label: 'Last date to register', optional: true }], { date: '', mode: 'Online and at centre', lastDate: '' }),
  ] },
  { title: 'Pattern and scholarships', fields: [
    rows('pattern', 'Exam pattern by goal', [{ name: 'goal', label: 'Goal', type: 'select', options: USAT_GOALS }, { name: 'classes', label: 'Who takes it' }, { name: 'subjects', label: 'Subjects' }, { name: 'format', label: 'Format' }], { goal: 'JEE', classes: '', subjects: '', format: '' }),
    rows('slabs', 'Scholarship by score', [{ name: 'score', label: 'USAT score' }, { name: 'scholarship', label: 'Scholarship' }], { score: '', scholarship: '' }),
    { name: 'resultNote', label: 'Results and using the scholarship', type: 'textarea', rows: 3, optional: true, wide: true },
  ] },
  { title: 'Questions', fields: [rows('faqs', 'Questions and answers', [{ name: 'question', label: 'Question' }, { name: 'answer', label: 'Answer', type: 'textarea', rows: 3 }], { question: '', answer: '' })] },
];

function UsatForm({ usat }: { usat: Usat }) {
  const client = useQueryClient();
  const toast = useToast();
  const form = useForm<any>({ resolver: zodResolver(usatSchema as any) as any, defaultValues: usat });
  const { errors, isSubmitting, isDirty } = form.formState;
  const submit = form.handleSubmit(async (data) => {
    try {
      const res = await send<Usat>('put', '/admin/site/usat', data);
      client.setQueryData(['usat'], res.data);
      form.reset(res.data);
      toast(res.message);
    } catch (e) { showServerErrors(e, form.setError); }
  });
  return (
    <form onSubmit={submit} noValidate className="max-w-4xl space-y-5">
      {groups.map((g) => (
        <Panel key={g.title} className="p-6">
          <h2 className="mb-5 text-xl">{g.title}</h2>
          <div className="grid items-start gap-5 sm:grid-cols-2">{g.fields.map((f) => <div key={f.name} className={f.wide ? 'sm:col-span-2' : ''}><FormField form={form} field={f} /></div>)}</div>
        </Panel>
      ))}
      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center justify-end gap-4 border-t border-line bg-mist px-1 py-4">
        <a href="/usat" target="_blank" rel="noopener" className="link mr-auto">View the USAT page</a>
        <FormError>{(errors.root?.message as string) ?? (Object.keys(errors).length ? 'Some fields need correcting.' : undefined)}</FormError>
        <button className="btn btn-primary" disabled={isSubmitting || !isDirty}>{isSubmitting ? 'Saving' : 'Save changes'}</button>
      </div>
    </form>
  );
}

export function UsatAdminPage() {
  const query = useQuery({ queryKey: ['usat'], queryFn: contentService.usat });
  return <><AdminHeader title="Scholarship test (USAT)" /><Loaded query={query} loading={<Skeleton className="h-96" />}>{(usat) => <UsatForm usat={usat} />}</Loaded></>;
}
