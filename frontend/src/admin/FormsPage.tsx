import { useCallback, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheck, Download, ExternalLink, Mail, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FormSubmission, FormSummary } from '@udvexa/shared';
import { get, getPage, messageOf, send } from '@/api/client';
import { Modal } from '@/components/ui/Modal';
import { Loaded, Notice, Skeleton } from '@/components/ui/States';
import { useToast } from '@/context/ToastContext';
import { formatDate, whatsappLink } from '@/utils/format';
import { AdminHeader, Badge, ConfirmDialog, DataTable, FilterSelect, Pager, Panel, SearchBox } from './ui';

const readFilter = { key: 'isRead', label: 'Status', options: [{ value: 'false', label: 'New' }, { value: 'true', label: 'Read' }] };
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
/** Answers other than the contact details, for a one-line preview. */
const preview = (s: FormSubmission) => s.fields.filter((f) => ![s.name, s.mobile, s.email].includes(f.value)).map((f) => f.value).join(' · ');

export const useFormSummary = () => useQuery({ queryKey: ['admin', 'forms', 'summary'], queryFn: () => get<FormSummary[]>('/admin/forms/summary'), refetchInterval: 60_000 });

/** Spreadsheet apps run cells that start with = + - @ as formulas, so those are made plain text. */
const cell = (v: string) => {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

async function downloadCsv(form: string, title: string) {
  const rows: FormSubmission[] = [];
  for (let page = 1; page <= 100; page++) {
    const { items, meta } = await getPage<FormSubmission>('/admin/forms', { form: form || undefined, page, limit: 100 });
    rows.push(...items);
    if (page >= meta.totalPages) break;
  }
  const questions = [...new Set(rows.flatMap((r) => r.fields.map((f) => f.label)))];
  const head = ['Received', ...(form ? [] : ['Form']), 'Page', ...questions];
  const body = rows.map((r) => {
    const answer = new Map(r.fields.map((f) => [f.label, f.value]));
    return [when(r.createdAt), ...(form ? [] : [r.title]), r.page, ...questions.map((q) => answer.get(q) ?? '')];
  });
  const csv = '﻿' + [head, ...body].map((line) => line.map((v) => cell(String(v))).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${(title || 'all-forms').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv` });
  a.click();
  URL.revokeObjectURL(url);
}

function Details({ item, onClose, onDelete }: { item: FormSubmission; onClose: () => void; onDelete: () => void }) {
  const client = useQueryClient();
  const toast = useToast();
  const mark = useMutation({
    mutationFn: () => send('patch', `/admin/forms/${item.id}`, { isRead: false }),
    onSuccess: (r) => { client.invalidateQueries({ queryKey: ['admin', 'forms'] }); toast(r.message); onClose(); },
    onError: (e) => toast(messageOf(e), 'error'),
  });
  return (
    <div className="space-y-6">
      {(item.mobile || item.email) && (
        <div className="flex flex-wrap gap-2">
          {item.mobile && <a className="btn btn-outline btn-sm" href={`tel:+91${item.mobile}`}><Phone className="size-4" aria-hidden />Call</a>}
          {item.mobile && <a className="btn btn-outline btn-sm" target="_blank" rel="noopener noreferrer" href={whatsappLink(`91${item.mobile}`, `Hello${item.name ? ` ${item.name}` : ''}, this is Udvexa. Thank you for filling in our ${item.title.toLowerCase()}.`)}><MessageCircle className="size-4" aria-hidden />WhatsApp</a>}
          {item.email && <a className="btn btn-outline btn-sm" href={`mailto:${item.email}`}><Mail className="size-4" aria-hidden />Email</a>}
          {item.enquiry && <Link className="btn btn-outline btn-sm" to="/admin/enquiries"><ExternalLink className="size-4" aria-hidden />Follow up in Enquiries</Link>}
        </div>
      )}
      <dl className="divide-y divide-line border-y border-line">
        {item.fields.map((f, i) => <div key={`${f.label}-${i}`} className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr] sm:gap-4"><dt className="text-muted">{f.label}</dt><dd className="break-words whitespace-pre-line">{f.value}</dd></div>)}
        <div className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr] sm:gap-4"><dt className="text-muted">Received</dt><dd>{when(item.createdAt)}</dd></div>
        {item.page && <div className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr] sm:gap-4"><dt className="text-muted">Filled on page</dt><dd className="break-all">{item.page}</dd></div>}
      </dl>
      <div className="flex flex-wrap justify-between gap-3">
        <button type="button" className="btn text-danger hover:bg-danger/5" onClick={onDelete}>Delete</button>
        <button type="button" className="btn btn-outline" disabled={mark.isPending} onClick={() => mark.mutate()}>Mark as new</button>
      </div>
    </div>
  );
}

export function FormsPage() {
  const client = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState('');
  const [q, setQ] = useState('');
  const [isRead, setIsRead] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<FormSubmission | null>(null);
  const [deleting, setDeleting] = useState<FormSubmission | null>(null);
  const [exporting, setExporting] = useState(false);

  const summary = useFormSummary();
  const params = { form: form || undefined, q: q || undefined, isRead: isRead || undefined, page };
  const query = useQuery({ queryKey: ['admin', 'forms', 'list', params], queryFn: () => getPage<FormSubmission>('/admin/forms', params), placeholderData: keepPreviousData });
  const refresh = () => client.invalidateQueries({ queryKey: ['admin', 'forms'] });

  const read = useMutation({ mutationFn: (id: string) => send('patch', `/admin/forms/${id}`, { isRead: true }), onSuccess: refresh });
  const readAll = useMutation({
    mutationFn: () => send('post', `/admin/forms/read-all${form ? `?form=${encodeURIComponent(form)}` : ''}`),
    onSuccess: (r) => { refresh(); toast(r.message); },
    onError: (e) => toast(messageOf(e), 'error'),
  });
  const remove = useMutation({
    mutationFn: (s: FormSubmission) => send('delete', `/admin/forms/${s.id}`),
    onSuccess: (r) => { refresh(); setPage(1); toast(r.message); },
    onError: (e) => toast(messageOf(e), 'error'),
    onSettled: () => setDeleting(null),
  });

  const openItem = (s: FormSubmission) => { setOpen(s); if (!s.isRead) read.mutate(s.id); };
  const search = useCallback((v: string) => { setQ(v); setPage(1); }, []);
  const pick = (f: string) => { setForm(f); setPage(1); };
  const forms = summary.data ?? [];
  const current = forms.find((f) => f.form === form);
  const total = forms.reduce((n, f) => n + f.total, 0);
  const unread = forms.reduce((n, f) => n + f.unread, 0);
  const shownUnread = current ? current.unread : unread;
  const tab = (active: boolean) => `flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-[0.9375rem] font-medium whitespace-nowrap ${active ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-navy'}`;
  const count = (n: number, active: boolean) => <span className={`rounded-full px-1.5 text-xs font-bold ${active ? 'bg-white/20' : 'bg-amber/25 text-[#92400e]'}`}>{n}</span>;
  const filtered = Boolean(q || isRead);

  return (
    <>
      <AdminHeader title="Forms filled">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline btn-sm" disabled={!shownUnread || readAll.isPending} onClick={() => readAll.mutate()}><CheckCheck className="size-4" aria-hidden />Mark all as read</button>
          <button type="button" className="btn btn-outline btn-sm" disabled={!(current?.total ?? total) || exporting} onClick={() => { setExporting(true); downloadCsv(form, current?.title ?? '').catch((e) => toast(messageOf(e), 'error')).finally(() => setExporting(false)); }}><Download className="size-4" aria-hidden />{exporting ? 'Preparing…' : 'Download CSV'}</button>
        </div>
      </AdminHeader>
      <p className="-mt-3 mb-6 max-w-[70ch] text-muted">Every form filled on the website, newest first. A new form on the website shows up here on its own, under its own name.</p>

      <nav aria-label="Forms" className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <button type="button" aria-pressed={!form} className={tab(!form)} onClick={() => pick('')}>All forms <span className="opacity-70">{total}</span>{unread > 0 && count(unread, !form)}</button>
        {forms.map((f) => (
          <button key={f.form} type="button" aria-pressed={form === f.form} className={tab(form === f.form)} onClick={() => pick(f.form)}>
            {f.title} <span className="opacity-70">{f.total}</span>{f.unread > 0 && count(f.unread, form === f.form)}
          </button>
        ))}
      </nav>

      <Panel>
        <div className="flex flex-wrap gap-3 border-b border-line p-4">
          <SearchBox value={q} onChange={search} label="Search by name, mobile, email or answer" />
          <FilterSelect filter={readFilter} value={isRead} onChange={(v) => { setIsRead(v); setPage(1); }} />
        </div>
        <Loaded query={query} loading={<div className="space-y-3 p-5">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-11" />)}</div>}>
          {({ items, meta }) => items.length === 0 ? (
            <div className="p-5"><Notice title={filtered ? 'Nothing matches' : 'No forms filled yet'}>{filtered ? 'Try a different search or status.' : 'When someone fills in a form on the website, it appears here.'}</Notice></div>
          ) : (
            <>
              <DataTable rows={items} onOpen={openItem} columns={[
                { label: 'Name', render: (s) => <span className="inline-flex items-center gap-2">{!s.isRead && <span className="size-2 shrink-0 rounded-full bg-royal" aria-label="New" />}{s.name || s.mobile || s.email || 'No name given'}</span> },
                { label: 'Mobile', render: (s) => s.mobile || '—', className: 'whitespace-nowrap' },
                ...(form ? [] : [{ label: 'Form', render: (s: FormSubmission) => s.title, className: 'whitespace-nowrap' }]),
                { label: 'Answers', render: (s) => <span className="line-clamp-1 max-w-[28rem] text-muted">{preview(s) || '—'}</span> },
                { label: 'Received', render: (s) => formatDate(s.createdAt), className: 'whitespace-nowrap' },
                { label: 'Status', render: (s) => (s.isRead ? <Badge>Read</Badge> : <Badge tone="amber">New</Badge>) },
              ]} />
              <Pager meta={meta} onPage={setPage} />
            </>
          )}
        </Loaded>
      </Panel>

      <Modal open={Boolean(open)} title={open ? `${open.title}${open.name ? `: ${open.name}` : ''}` : ''} onClose={() => setOpen(null)}>
        {open && <Details item={open} onClose={() => setOpen(null)} onDelete={() => { setDeleting(open); setOpen(null); }} />}
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)} title="Delete this form?" confirmLabel="Delete" busy={remove.isPending}
        text={deleting ? `The ${deleting.title.toLowerCase()} from ${deleting.name || deleting.mobile || 'this visitor'} will be removed permanently.${deleting.enquiry ? ' The enquiry made from it stays on the Enquiries page.' : ''} This cannot be undone.` : ''}
        onConfirm={() => deleting && remove.mutate(deleting)} onClose={() => setDeleting(null)}
      />
    </>
  );
}
