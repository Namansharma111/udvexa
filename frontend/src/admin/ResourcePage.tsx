import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { getPage, get, messageOf, send } from '@/api/client';
import { FormError } from '@/components/ui/Fields';
import { Modal } from '@/components/ui/Modal';
import { Loaded, Notice, Skeleton } from '@/components/ui/States';
import { useToast } from '@/context/ToastContext';
import { showServerErrors } from '@/utils/forms';
import { cleanLists, FormField } from './FormFields';
import type { Resource } from './resources';
import { AdminHeader, ConfirmDialog, DataTable, FilterSelect, Pager, Panel, SearchBox } from './ui';

type Row = { id: string } & Record<string, unknown>;

function EditForm({ path, resource, row, onDone }: { path: string; resource: Resource; row: Row | null; onDone: () => void }) {
  const client = useQueryClient();
  const toast = useToast();
  const schema = (row && resource.editSchema) || resource.schema;
  const fields = (row && resource.editFields) || resource.fields;
  const resolve = zodResolver(schema as any);
  const form = useForm<any>({
    defaultValues: { ...resource.defaults, ...row },
    resolver: (values, ctx, options) => resolve(cleanLists(values), ctx, options as any) as any,
  });
  const submit = form.handleSubmit(async (data) => {
    try {
      const res = row ? await send('put', `/admin/${path}/${row.id}`, data) : await send('post', `/admin/${path}`, data);
      client.invalidateQueries({ queryKey: ['admin'] });
      resource.invalidates?.forEach((key) => client.invalidateQueries({ queryKey: [key] }));
      toast(res.message);
      onDone();
    } catch (error) {
      showServerErrors(error, form.setError);
    }
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={submit} noValidate>
      <FormError>{errors.root?.message as string ?? (Object.keys(errors).length ? 'Some fields need correcting. They are marked below.' : undefined)}</FormError>
      <div className="mt-4 grid items-start gap-5 sm:grid-cols-2">{fields.map((f) => <FormField key={f.name} form={form} field={f} />)}</div>
      <div className="mt-7 flex justify-end gap-3 border-t border-line pt-5">
        <button type="button" className="btn btn-outline" onClick={onDone}>Cancel</button>
        <button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving' : row ? 'Save changes' : `Add ${resource.singular}`}</button>
      </div>
    </form>
  );
}

/** Loads the full record first, because list rows can contain expanded references. */
function Editor({ path, resource, id, onDone }: { path: string; resource: Resource; id: string | null; onDone: () => void }) {
  const query = useQuery({ queryKey: ['admin', path, 'one', id], queryFn: () => get<Row>(`/admin/${path}/${id}`), enabled: Boolean(id), staleTime: 0, gcTime: 0 });
  if (!id) return <EditForm path={path} resource={resource} row={null} onDone={onDone} />;
  return <Loaded query={query} loading={<Skeleton className="h-64" />}>{(row) => <EditForm path={path} resource={resource} row={row} onDone={onDone} />}</Loaded>;
}

export function ResourcePage({ path, resource }: { path: string; resource: Resource }) {
  const client = useQueryClient();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<{ id: string | null } | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);

  const params = { q: q || undefined, page, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
  const query = useQuery({ queryKey: ['admin', path, params], queryFn: () => getPage<Row>(`/admin/${path}`, params), placeholderData: keepPreviousData });
  const remove = useMutation({
    mutationFn: (row: Row) => send('delete', `/admin/${path}/${row.id}`),
    onSuccess: (res) => {
      client.invalidateQueries({ queryKey: ['admin'] });
      resource.invalidates?.forEach((key) => client.invalidateQueries({ queryKey: [key] }));
      setPage(1);
      toast(res.message);
    },
    onError: (e) => toast(messageOf(e), 'error'),
    onSettled: () => setDeleting(null),
  });
  const search = useCallback((v: string) => { setQ(v); setPage(1); }, []);
  const close = () => setEditing(null);
  const filtered = Boolean(q) || Object.values(filters).some(Boolean);
  const icon = 'inline-grid size-10 place-items-center rounded-md text-muted hover:bg-white hover:text-navy';

  return (
    <>
      <AdminHeader title={resource.title}><button type="button" className="btn btn-primary" onClick={() => setEditing({ id: null })}><Plus className="size-[18px]" aria-hidden />Add {resource.singular}</button></AdminHeader>
      <Panel>
        <div className="flex flex-wrap gap-3 border-b border-line p-4">
          <SearchBox value={q} onChange={search} label={`Search ${resource.title.toLowerCase()}`} />
          {resource.filters?.map((f) => <FilterSelect key={f.key} filter={f} value={filters[f.key] ?? ''} onChange={(v) => { setFilters({ ...filters, [f.key]: v }); setPage(1); }} />)}
        </div>
        <Loaded query={query} loading={<div className="space-y-3 p-5">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-11" />)}</div>}>
          {({ items, meta }) => items.length === 0 ? (
            <div className="p-5"><Notice title={filtered ? 'Nothing matches' : `No ${resource.title.toLowerCase()} yet`}>{filtered ? 'Try a different search or filter.' : `Choose “Add ${resource.singular}” to create the first one.`}</Notice></div>
          ) : (
            <>
              <DataTable rows={items} columns={resource.columns} onOpen={(r) => setEditing({ id: r.id })} actions={(r) => (
                <>
                  <button type="button" className={icon} aria-label={`Edit ${resource.nameOf(r)}`} onClick={() => setEditing({ id: r.id })}><Pencil className="size-[18px]" /></button>
                  <button type="button" className={`${icon} hover:!text-danger`} aria-label={`Delete ${resource.nameOf(r)}`} onClick={() => setDeleting(r)}><Trash2 className="size-[18px]" /></button>
                </>
              )} />
              <Pager meta={meta} onPage={setPage} />
            </>
          )}
        </Loaded>
      </Panel>
      <Modal wide open={Boolean(editing)} title={editing?.id ? `Edit ${resource.singular}` : `Add ${resource.singular}`} onClose={close}>
        {editing && <Editor path={path} resource={resource} id={editing.id} onDone={close} />}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} title={`Delete this ${resource.singular}?`} text={deleting ? `“${resource.nameOf(deleting)}” will be removed permanently. This cannot be undone.` : ''} confirmLabel="Delete" busy={remove.isPending} onConfirm={() => deleting && remove.mutate(deleting)} onClose={() => setDeleting(null)} />
    </>
  );
}
