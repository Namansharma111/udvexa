import { useFieldArray, useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { siteContentSchema, type SiteContent } from '@udvexa/shared';
import { send } from '@/api/client';
import { FormError, TextField } from '@/components/ui/Fields';
import { Loaded, Skeleton } from '@/components/ui/States';
import { useToast } from '@/context/ToastContext';
import { useSite } from '@/hooks/queries';
import { showServerErrors } from '@/utils/forms';
import { errorAt, FormField, type FieldDef } from './FormFields';
import { AdminHeader, Panel } from './ui';

const headingFields = (key: string): FieldDef[] => [{ name: `${key}.heading`, label: 'Heading', wide: true }, { name: `${key}.text`, label: 'Text', type: 'textarea', rows: 3, wide: true }];
const groups: { title: string; fields?: FieldDef[]; points?: { name: 'highlights' | 'whyUdvexa' | 'approach'; max: number } }[] = [
  { title: 'Contact details', fields: [{ name: 'contact.email', label: 'Email' }, { name: 'contact.altEmail', label: 'Second email', optional: true }, { name: 'contact.phone', label: 'Phone', optional: true }, { name: 'contact.whatsapp', label: 'WhatsApp number', optional: true, hint: 'With country code, such as 919876543210. Adds WhatsApp buttons to the website.' }, { name: 'contact.address', label: 'Address', type: 'textarea', rows: 3, optional: true }, { name: 'contact.hours', label: 'Opening hours', optional: true }] },
  { title: 'Social media', fields: [{ name: 'social.youtube', label: 'YouTube', optional: true }, { name: 'social.facebook', label: 'Facebook', optional: true }, { name: 'social.instagram', label: 'Instagram', optional: true }, { name: 'social.x', label: 'X', optional: true }] },
  { title: 'Homepage introduction', fields: headingFields('hero') },
  { title: 'Homepage highlights', points: { name: 'highlights', max: 6 } },
  { title: 'Why Udvexa', points: { name: 'whyUdvexa', max: 12 } },
  { title: 'Learning approach', points: { name: 'approach', max: 7 } },
  { title: 'Closing message', fields: headingFields('cta') },
  { title: 'Pages', fields: [{ name: 'pages.about', label: 'About us', type: 'textarea', rows: 10, wide: true, hint: 'Use ## for a heading and - for a list.' }, { name: 'pages.privacy', label: 'Privacy policy', type: 'textarea', rows: 10, wide: true }, { name: 'pages.terms', label: 'Terms and conditions', type: 'textarea', rows: 10, wide: true }] },
];

function PointsEditor({ form, name, max }: { form: UseFormReturn<any>; name: string; max: number }) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name });
  return (
    <div className="space-y-4">
      {fields.map((f, i) => (
        <div key={f.id} className="grid items-start gap-3 sm:grid-cols-[1fr_2fr_auto]">
          <TextField label={`Title ${i + 1}`} error={errorAt(form.formState.errors, `${name}.${i}.title`)} {...form.register(`${name}.${i}.title`)} />
          <TextField label={`Description ${i + 1}`} error={errorAt(form.formState.errors, `${name}.${i}.text`)} {...form.register(`${name}.${i}.text`)} />
          <button type="button" aria-label={`Remove item ${i + 1}`} className="grid size-11 place-items-center rounded-md text-muted hover:text-danger sm:mt-8" onClick={() => remove(i)}><Trash2 className="size-[18px]" /></button>
        </div>
      ))}
      {fields.length < max && <button type="button" className="btn btn-outline btn-sm" onClick={() => append({ title: '', text: '' })}>Add item</button>}
    </div>
  );
}

function SiteForm({ site }: { site: SiteContent }) {
  const client = useQueryClient();
  const toast = useToast();
  const form = useForm<any>({ resolver: zodResolver(siteContentSchema as any) as any, defaultValues: site });
  const { errors, isSubmitting, isDirty } = form.formState;
  const submit = form.handleSubmit(async (data) => {
    try {
      const res = await send<SiteContent>('put', '/admin/site', data);
      client.setQueryData(['site'], res.data);
      form.reset(res.data);
      toast(res.message);
    } catch (e) { showServerErrors(e, form.setError); }
  });
  return (
    <form onSubmit={submit} noValidate className="max-w-4xl space-y-5">
      {groups.map((g) => (
        <Panel key={g.title} className="p-6">
          <h2 className="mb-5 text-xl">{g.title}</h2>
          {g.fields && <div className="grid items-start gap-5 sm:grid-cols-2">{g.fields.map((f) => <FormField key={f.name} form={form} field={f} />)}</div>}
          {g.points && <PointsEditor form={form} name={g.points.name} max={g.points.max} />}
        </Panel>
      ))}
      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center justify-end gap-4 border-t border-line bg-mist px-1 py-4">
        <FormError>{(errors.root?.message as string) ?? (Object.keys(errors).length ? 'Some fields need correcting.' : undefined)}</FormError>
        <button className="btn btn-primary" disabled={isSubmitting || !isDirty}>{isSubmitting ? 'Saving' : 'Save changes'}</button>
      </div>
    </form>
  );
}

export function SiteContentPage() {
  const query = useSite();
  return <><AdminHeader title="Website content" /><Loaded query={query} loading={<Skeleton className="h-96" />}>{(site) => <SiteForm site={site} />}</Loaded></>;
}
