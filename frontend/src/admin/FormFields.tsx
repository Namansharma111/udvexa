import { useId, useRef, useState } from 'react';
import { Controller, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ApiSuccess, Category, CourseWithCategory } from '@udvexa/shared';
import { getPage, http, messageOf } from '@/api/client';
import { fileSize } from '@/utils/format';
import { FieldShell, SelectField, TextAreaField, TextField } from '@/components/ui/Fields';

export interface FieldDef {
  name: string;
  label: string;
  type?: 'text' | 'textarea' | 'number' | 'password' | 'select' | 'category' | 'checks' | 'list' | 'toggle' | 'image' | 'heading' | 'rows' | 'brochure' | 'course' | 'courses' | 'datetime' | 'questions';
  /** For 'rows': the fields in each row, and the values of a new one. */
  fields?: FieldDef[];
  blank?: Record<string, unknown>;
  options?: readonly (string | { value: string; label: string })[];
  hint?: string;
  rows?: number;
  optional?: boolean;
  /** Spans both columns of the form. */
  wide?: boolean;
}
/* Field names come from configuration, so the form is typed loosely here and checked by its Zod schema. */
type Form = UseFormReturn<any>;

export const errorAt = (errors: any, path: string): string | undefined => {
  const e = path.split('.').reduce((o: any, k) => o?.[k], errors);
  if (!e) return undefined;
  if (typeof e.message === 'string') return e.message;
  if (typeof e.root?.message === 'string') return e.root.message;
  return Array.isArray(e) ? 'Check each entry. One of them needs correcting.' : undefined;
};

function ImageField({ form, field }: { form: Form; field: FieldDef }) {
  const id = useId();
  const file = useRef<HTMLInputElement>(null);
  const [broken, setBroken] = useState('');
  const value = form.watch(field.name) as string;
  const upload = useMutation({
    mutationFn: async (f: File) => {
      const body = new FormData();
      body.append('image', f);
      return (await http.post<ApiSuccess<{ url: string }>>('/admin/uploads', body, { timeout: 60_000 })).data.data.url;
    },
    onSuccess: (url) => form.setValue(field.name, url, { shouldDirty: true, shouldValidate: true }),
  });
  return (
    <FieldShell id={id} label={field.label} optional hint={field.hint ?? 'Upload a JPG, PNG or WebP up to 5 MB, or paste an image link.'} error={errorAt(form.formState.errors, field.name) ?? (upload.isError ? messageOf(upload.error) : undefined)}>
      <div className="flex gap-2">
        <input id={id} className="input" placeholder="https://" {...form.register(field.name)} />
        <button type="button" className="btn btn-outline" disabled={upload.isPending} onClick={() => file.current?.click()}>{upload.isPending ? 'Uploading' : 'Upload'}</button>
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { if (e.target.files?.[0]) upload.mutate(e.target.files[0]); e.target.value = ''; }} />
      </div>
      {/^https?:\/\//.test(value) && broken !== value && <img src={value} alt="Preview" onError={() => setBroken(value)} className="mt-3 h-28 rounded-md border border-line object-cover" />}
    </FieldShell>
  );
}

function CategoryField({ form, field }: { form: Form; field: FieldDef }) {
  const query = useQuery({ queryKey: ['admin', 'categories', 'options'], queryFn: () => getPage<Category>('/admin/categories', { limit: 100 }) });
  const options = query.data?.items.map((c) => ({ value: c.id, label: c.name })) ?? [];
  return (
    <Controller control={form.control} name={field.name} render={({ field: f }) => (
      <SelectField label={field.label} options={options} placeholder="Choose a category" error={errorAt(form.formState.errors, field.name)} {...f} value={f.value ?? ''} />
    )} />
  );
}

const useCourseOptions = () => useQuery({ queryKey: ['admin', 'courses', 'options'], queryFn: () => getPage<CourseWithCategory>('/admin/courses', { limit: 100 }) });

function CourseField({ form, field }: { form: Form; field: FieldDef }) {
  const options = useCourseOptions().data?.items.map((c) => ({ value: c.id, label: c.title })) ?? [];
  return (
    <Controller control={form.control} name={field.name} render={({ field: f }) => (
      <SelectField label={field.label} options={options} placeholder="Choose a course" error={errorAt(form.formState.errors, field.name)} {...f} value={f.value ?? ''} />
    )} />
  );
}

/** Ticks for the courses a student is enrolled in. */
function CoursesField({ form, field }: { form: Form; field: FieldDef }) {
  const courses = useCourseOptions().data?.items ?? [];
  return (
    <Controller control={form.control} name={field.name} render={({ field: f }) => {
      const value: string[] = f.value ?? [];
      return (
        <fieldset>
          <legend className="mb-1.5 font-medium text-navy">{field.label}</legend>
          {field.hint && <p className="mb-2 text-[0.9375rem] text-muted">{field.hint}</p>}
          <div className="grid gap-x-5 gap-y-1 rounded-md border border-line p-3 sm:grid-cols-2">
            {courses.map((c) => (
              <label key={c.id} className="flex min-h-10 cursor-pointer items-center gap-2.5">
                <input type="checkbox" className="size-[18px] accent-royal" checked={value.includes(c.id)} onChange={(e) => f.onChange(e.target.checked ? [...value, c.id] : value.filter((v) => v !== c.id))} />
                {c.title}
              </label>
            ))}
          </div>
        </fieldset>
      );
    }} />
  );
}

/** Shows a stored time in India time and keeps what is typed as India time. */
const toIndiaInput = (v: string) => {
  if (!v || !/(z|[+-]\d\d:\d\d)$/i.test(v)) return v ?? '';
  const d = new Date(new Date(v).getTime() + 330 * 60_000);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 16);
};
function DateTimeField({ form, field }: { form: Form; field: FieldDef }) {
  const id = useId();
  return (
    <Controller control={form.control} name={field.name} render={({ field: f }) => (
      <FieldShell id={id} label={field.label} optional={field.optional} hint={field.hint} error={errorAt(form.formState.errors, field.name)}>
        <input id={id} type="datetime-local" className="input" value={toIndiaInput(f.value)} onChange={(e) => f.onChange(e.target.value)} onBlur={f.onBlur} />
      </FieldShell>
    )} />
  );
}

const PDF_FIELDS = {
  brochure: { url: (id: string) => `/admin/courses/${id}/brochure`, part: 'brochure', label: 'Brochure', key: 'brochure', mb: 10, invalidates: 'courses' },
};
type PdfInfo = { name: string; size: number; updatedAt: string } | null;

function PdfField({ form, kind }: { form: Form; kind: keyof typeof PDF_FIELDS }) {
  const c = PDF_FIELDS[kind];
  const file = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const id = form.watch('id') as string | undefined;
  const current = form.watch(c.key) as PdfInfo | undefined;
  const change = useMutation({
    mutationFn: async (f: File | null) => {
      if (!f) return void (await http.delete(c.url(id!)));
      const body = new FormData();
      body.append(c.part, f);
      return (await http.post<ApiSuccess<PdfInfo>>(c.url(id!), body, { timeout: 180_000 })).data.data;
    },
    onSuccess: (saved) => { form.setValue(c.key, saved ?? null); client.invalidateQueries({ queryKey: [c.invalidates] }); client.invalidateQueries({ queryKey: ['admin'] }); },
  });
  if (!id) return <p className="rounded-md bg-mist px-4 py-3 text-muted">Save this first. Then open it again to add the {c.label.toLowerCase()}.</p>;
  return (
    <div>
      <p className="mb-1.5 font-medium text-navy">{c.label}</p>
      <div className="flex flex-wrap items-center gap-3 rounded-md border border-line p-3">
        <span className="mr-auto break-all">{current ? `${current.name} (${fileSize(current.size)})` : `No ${c.label.toLowerCase()} yet`}</span>
        <button type="button" className="btn btn-outline btn-sm" disabled={change.isPending} onClick={() => file.current?.click()}>{change.isPending ? 'Working' : current ? 'Replace PDF' : 'Upload PDF'}</button>
        {current && <button type="button" className="btn btn-sm text-danger" disabled={change.isPending} onClick={() => change.mutate(null)}>Remove</button>}
        <input ref={file} type="file" accept="application/pdf" hidden aria-label={`${c.label} file`} onChange={(e) => { if (e.target.files?.[0]) change.mutate(e.target.files[0]); e.target.value = ''; }} />
      </div>
      <p className={`mt-1.5 text-[0.9375rem] ${change.isError ? 'text-danger' : 'text-muted'}`}>{change.isError ? messageOf(change.error) : `A PDF up to ${c.mb} MB. It is saved as soon as you choose it. Compress large PDFs before uploading so they open quickly on phones.`}</p>
    </div>
  );
}

/** A test's questions, shown only when the class is a test. Each has four options and one right answer. */
const LETTERS = ['A', 'B', 'C', 'D'];
function QuestionsField({ form, field }: { form: Form; field: FieldDef }) {
  const rows = useFieldArray({ control: form.control, name: field.name });
  const kind = form.watch('kind');
  const errors = form.formState.errors;
  if (kind !== 'test') return null;
  const error = errorAt(errors, field.name);
  return (
    <section className="space-y-4 rounded-md border border-line p-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h3 className="text-xl">{field.label}</h3><p className="text-[0.9375rem] text-muted">Tick the right option for each question. Students see the answers and explanations after they submit.</p></div>
        <div className="flex gap-3">
          <div className="w-32"><TextField label="Marks if right" type="number" min={1} error={errorAt(errors, 'marksCorrect')} {...form.register('marksCorrect')} /></div>
          <div className="w-32"><TextField label="Minus if wrong" type="number" min={0} error={errorAt(errors, 'marksWrong')} {...form.register('marksWrong')} /></div>
        </div>
      </div>
      {error && <p className="text-danger">{error}</p>}
      {rows.fields.map((row, i) => {
        const at = `${field.name}.${i}`;
        return (
          <div key={row.id} className="rounded-md bg-mist p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="font-semibold text-navy">Question {i + 1}</p>
              <div className="flex gap-1">
                <button type="button" className="btn btn-sm !px-2" disabled={i === 0} aria-label={`Move question ${i + 1} up`} onClick={() => rows.move(i, i - 1)}><ArrowUp className="size-4" aria-hidden /></button>
                <button type="button" className="btn btn-sm !px-2" disabled={i === rows.fields.length - 1} aria-label={`Move question ${i + 1} down`} onClick={() => rows.move(i, i + 1)}><ArrowDown className="size-4" aria-hidden /></button>
                <button type="button" className="btn btn-sm !px-2 text-danger" aria-label={`Remove question ${i + 1}`} onClick={() => rows.remove(i)}><Trash2 className="size-4" aria-hidden /></button>
              </div>
            </div>
            <TextAreaField label="Question" rows={3} error={errorAt(errors, `${at}.text`)} {...form.register(`${at}.text`)} />
            <Controller control={form.control} name={`${at}.answer`} render={({ field: f }) => (
              <fieldset className="mt-3">
                <legend className="mb-1.5 font-medium text-navy">Options <span className="font-normal text-muted">(tick the right one)</span></legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {LETTERS.map((letter, o) => (
                    <div key={letter} className={`flex items-center gap-2 rounded-md border bg-white p-1.5 pl-2.5 ${Number(f.value) === o ? 'border-success' : 'border-line'}`}>
                      <input type="radio" name={`${at}-answer`} className="size-[18px] accent-[#16a34a]" checked={Number(f.value) === o} onChange={() => f.onChange(o)} aria-label={`Option ${letter} is right`} />
                      <span className="font-semibold text-navy">{letter}</span>
                      <input className="input !min-h-10 flex-1" aria-label={`Option ${letter}`} {...form.register(`${at}.options.${o}`)} />
                    </div>
                  ))}
                </div>
                {(errorAt(errors, `${at}.options`) ?? errorAt(errors, `${at}.answer`)) && <p className="mt-1 text-danger">{errorAt(errors, `${at}.options`) ?? errorAt(errors, `${at}.answer`)}</p>}
              </fieldset>
            )} />
            <div className="mt-3"><TextAreaField label="Explanation" optional rows={2} {...form.register(`${at}.explanation`)} /></div>
          </div>
        );
      })}
      <button type="button" className="btn btn-outline btn-sm" onClick={() => rows.append({ text: '', options: ['', '', '', ''], answer: 0, explanation: '' })}><Plus className="size-4" aria-hidden />Add question</button>
    </section>
  );
}

function RowsField({ form, field }: { form: Form; field: FieldDef }) {
  const rows = useFieldArray({ control: form.control, name: field.name });
  const error = errorAt(form.formState.errors, field.name);
  return (
    <details className="group rounded-md border border-line" open={error ? true : undefined}>
      <summary className="flex min-h-12 items-center justify-between px-4 py-2 font-medium text-navy">{field.label}<span className="font-normal text-muted">{rows.fields.length}</span></summary>
      <div className="space-y-4 border-t border-line p-4">
        {field.hint && <p className="text-[0.9375rem] text-muted">{field.hint}</p>}
        {error && <p className="text-danger">{error}</p>}
        {rows.fields.map((row, i) => (
          <div key={row.id} className="rounded-md bg-mist p-4">
            <div className="grid items-start gap-4 sm:grid-cols-2">{field.fields!.map((f) => <FormField key={f.name} form={form} field={{ ...f, name: `${field.name}.${i}.${f.name}` }} />)}</div>
            <button type="button" className="btn btn-sm mt-3 !px-0 text-danger" onClick={() => rows.remove(i)}><Trash2 className="size-4" aria-hidden />Remove</button>
          </div>
        ))}
        <button type="button" className="btn btn-outline btn-sm" onClick={() => rows.append({ ...field.blank })}><Plus className="size-4" aria-hidden />Add</button>
      </div>
    </details>
  );
}

export function FormField({ form, field }: { form: Form; field: FieldDef }) {
  const id = useId();
  const { name, label, hint, optional } = field;
  const error = errorAt(form.formState.errors, name);
  const common = { label, hint, optional, error };
  const input = () => {
    switch (field.type) {
      case 'textarea': return <TextAreaField {...common} rows={field.rows ?? 4} {...form.register(name)} />;
      case 'number': return <TextField {...common} type="number" min={0} {...form.register(name)} />;
      case 'password': return <TextField {...common} type="password" autoComplete="new-password" {...form.register(name)} />;
      case 'select': return <SelectField {...common} options={(field.options ?? []).map((o) => (typeof o === 'string' ? { value: o, label: o ? o[0].toUpperCase() + o.slice(1) : 'Not set' } : o))} {...form.register(name)} />;
      case 'category': return <CategoryField form={form} field={field} />;
      case 'course': return <CourseField form={form} field={field} />;
      case 'courses': return <CoursesField form={form} field={field} />;
      case 'datetime': return <DateTimeField form={form} field={field} />;
      case 'image': return <ImageField form={form} field={field} />;
      case 'toggle': return <label className="flex min-h-[46px] cursor-pointer items-center gap-3 font-medium text-navy"><input type="checkbox" className="size-5 accent-royal" {...form.register(name)} />{label}</label>;
      case 'checks': return (
        <fieldset>
          <legend className="mb-1.5 font-medium text-navy">{label}</legend>
          <div className="flex flex-wrap gap-5">{(field.options as readonly string[]).map((o) => <label key={o} className="flex min-h-[46px] cursor-pointer items-center gap-2"><input type="checkbox" value={o} className="size-[18px] accent-royal" {...form.register(name)} />{o}</label>)}</div>
          {error && <p className="text-danger">{error}</p>}
        </fieldset>
      );
      case 'heading': return <h3 className="border-t border-line pt-6 text-xl">{label}</h3>;
      case 'brochure': return <PdfField form={form} kind="brochure" />;
      case 'rows': return <RowsField form={form} field={field} />;
      case 'questions': return <QuestionsField form={form} field={field} />;
      case 'list': return (
        <FieldShell id={id} {...common} hint={hint ?? 'One per line.'}>
          <Controller control={form.control} name={name} render={({ field: f }) => <textarea id={id} rows={field.rows ?? 5} className="input" value={(f.value ?? []).join('\n')} onBlur={f.onBlur} ref={f.ref} onChange={(e) => f.onChange(e.target.value.split('\n'))} />} />
        </FieldShell>
      );
      default: return <TextField {...common} {...form.register(name)} />;
    }
  };
  return <div className={field.wide ? 'sm:col-span-2' : ''}>{input()}</div>;
}

/** Removes blank lines from list fields before validation. */
export function cleanLists(value: any): any {
  if (Array.isArray(value)) return value.map((v) => (typeof v === 'string' ? v.trim() : cleanLists(v))).filter((v) => v !== '');
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, cleanLists(v)]));
  return value;
}
