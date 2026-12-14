import { useCallback, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { ENQUIRY_STATUSES, type Enquiry } from '@udvexa/shared';
import { getPage, messageOf, send } from '@/api/client';
import { SelectField, TextAreaField } from '@/components/ui/Fields';
import { Modal } from '@/components/ui/Modal';
import { Loaded, Notice, Skeleton } from '@/components/ui/States';
import { useToast } from '@/context/ToastContext';
import { formatDate, whatsappLink } from '@/utils/format';
import { AdminHeader, Badge, ConfirmDialog, DataTable, FilterSelect, Pager, Panel, SearchBox, type Tone } from './ui';

export const statusTone: Record<string, Tone> = { new: 'amber', contacted: 'blue', enrolled: 'green', closed: 'grey' };
export const statusLabel = (s: string) => s[0].toUpperCase() + s.slice(1);
const typeLabel = { enquiry: 'Enquiry', demo: 'Free demo', contact: 'Contact page', enrol: 'Enrolment', usat: 'USAT registration', callback: 'Callback request' };
const statusFilter = { key: 'status', label: 'Status', options: ENQUIRY_STATUSES.map((s) => ({ value: s, label: statusLabel(s) })) };
const typeFilter = { key: 'type', label: 'Type', options: Object.entries(typeLabel).map(([value, label]) => ({ value, label })) };

function Details({ enquiry, onDone, onDelete }: { enquiry: Enquiry; onDone: () => void; onDelete: () => void }) {
  const client = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState(enquiry.status);
  const [notes, setNotes] = useState(enquiry.notes);
  const save = useMutation({
    mutationFn: () => send('patch', `/admin/enquiries/${enquiry.id}`, { status, notes }),
    onSuccess: (r) => { client.invalidateQueries({ queryKey: ['admin'] }); toast(r.message); onDone(); },
    onError: (e) => toast(messageOf(e), 'error'),
  });
  const rows = [['Type', typeLabel[enquiry.type]], ['Parent', enquiry.parentName], ['Mobile', enquiry.mobile], ['Email', enquiry.email], ['Class', enquiry.currentClass], ['Course', enquiry.interestedCourse], ['Learning mode', enquiry.preferredMode], ['Received', formatDate(enquiry.createdAt)], ['Message', enquiry.message]].filter(([, v]) => v);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <a className="btn btn-outline btn-sm" href={`tel:+91${enquiry.mobile}`}><Phone className="size-4" aria-hidden />Call</a>
        <a className="btn btn-outline btn-sm" target="_blank" rel="noopener noreferrer" href={whatsappLink(`91${enquiry.mobile}`, `Hello ${enquiry.studentName}, this is Udvexa. Thank you for your enquiry about ${enquiry.interestedCourse}.`)}><MessageCircle className="size-4" aria-hidden />WhatsApp</a>
        {enquiry.email && <a className="btn btn-outline btn-sm" href={`mailto:${enquiry.email}`}><Mail className="size-4" aria-hidden />Email</a>}
      </div>
      <dl className="divide-y divide-line border-y border-line">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="break-words whitespace-pre-line">{v}</dd></div>)}</dl>
      <SelectField label="Status" options={statusFilter.options} value={status} onChange={(e) => setStatus(e.target.value as Enquiry['status'])} />
      <TextAreaField label="Notes" hint="Only staff can see these." maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div className="flex justify-between gap-3">
        <button type="button" className="btn text-danger hover:bg-danger/5" onClick={onDelete}>Delete</button>
        <button type="button" className="btn btn-primary" disabled={save.isPending} onClick={() => save.mutate()}>Save changes</button>
      </div>
    </div>
  );
}

export function EnquiriesPage() {
  const client = useQueryClient();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [open, setOpen] = useState<Enquiry | null>(null);
  const [deleting, setDeleting] = useState<Enquiry | null>(null);
  const params = { q: q || undefined, page, status: status || undefined, type: type || undefined };
  const query = useQuery({ queryKey: ['admin', 'enquiries', params], queryFn: () => getPage<Enquiry>('/admin/enquiries', params), placeholderData: keepPreviousData });
  const remove = useMutation({
    mutationFn: (e: Enquiry) => send('delete', `/admin/enquiries/${e.id}`),
    onSuccess: (r) => { client.invalidateQueries({ queryKey: ['admin'] }); setPage(1); toast(r.message); },
    onError: (e) => toast(messageOf(e), 'error'),
    onSettled: () => setDeleting(null),
  });
  const search = useCallback((v: string) => { setQ(v); setPage(1); }, []);
  return (
    <>
      <AdminHeader title="Enquiries" />
      <Panel>
        <div className="flex flex-wrap gap-3 border-b border-line p-4">
          <SearchBox value={q} onChange={search} label="Search enquiries" />
          <FilterSelect filter={statusFilter} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
          <FilterSelect filter={typeFilter} value={type} onChange={(v) => { setType(v); setPage(1); }} />
        </div>
        <Loaded query={query} loading={<div className="space-y-3 p-5">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-11" />)}</div>}>
          {({ items, meta }) => items.length === 0 ? <div className="p-5"><Notice title={q || status || type ? 'Nothing matches' : 'No enquiries yet'}>{q || status || type ? 'Try a different search or filter.' : 'Enquiries from the website will appear here.'}</Notice></div> : (
            <>
              <DataTable rows={items} onOpen={setOpen} columns={[
                { label: 'Student', render: (e) => e.studentName },
                { label: 'Mobile', render: (e) => e.mobile },
                { label: 'Class', render: (e) => e.currentClass, className: 'whitespace-nowrap' },
                { label: 'Course', render: (e) => e.interestedCourse },
                { label: 'Type', render: (e) => typeLabel[e.type] },
                { label: 'Received', render: (e) => formatDate(e.createdAt), className: 'whitespace-nowrap' },
                { label: 'Status', render: (e) => <Badge tone={statusTone[e.status]}>{statusLabel(e.status)}</Badge> },
              ]} />
              <Pager meta={meta} onPage={setPage} />
            </>
          )}
        </Loaded>
      </Panel>
      <Modal open={Boolean(open)} title={open?.studentName ?? ''} onClose={() => setOpen(null)}>
        {open && <Details enquiry={open} onDone={() => setOpen(null)} onDelete={() => { setDeleting(open); setOpen(null); }} />}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} title="Delete this enquiry?" text={deleting ? `The enquiry from ${deleting.studentName} will be removed permanently. This cannot be undone.` : ''} confirmLabel="Delete" busy={remove.isPending} onConfirm={() => deleting && remove.mutate(deleting)} onClose={() => setDeleting(null)} />
    </>
  );
}
