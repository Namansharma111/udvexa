import { useEffect, useState, type ReactNode } from 'react';
import { Search } from 'lucide-react';
import type { PageMeta } from '@udvexa/shared';
import { Modal } from '@/components/ui/Modal';

export const AdminHeader = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h1 className="text-[2rem]">{title}</h1>{children}</div>
);

export const Panel = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`rounded-lg border border-line bg-white ${className}`}>{children}</div>;

const tones = { blue: 'bg-tint text-royal', green: 'bg-green-50 text-green-800', amber: 'bg-amber/15 text-[#92400e]', grey: 'bg-slate-100 text-slate-600' };
export type Tone = keyof typeof tones;
export const Badge = ({ tone = 'grey', children }: { tone?: Tone; children: ReactNode }) => <span className={`inline-block rounded px-2 py-0.5 text-sm font-medium whitespace-nowrap ${tones[tone]}`}>{children}</span>;

export function SearchBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [text, setText] = useState(value);
  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => onChange(text), 300);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);
  return (
    <div className="relative min-w-52 flex-1 sm:max-w-xs">
      <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input type="search" aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} className="input !min-h-10 !pl-9" />
    </div>
  );
}

export interface Filter { key: string; label: string; options: { value: string; label: string }[] }
export const FilterSelect = ({ filter, value, onChange }: { filter: Filter; value: string; onChange: (v: string) => void }) => (
  <select aria-label={filter.label} value={value} onChange={(e) => onChange(e.target.value)} className="input !min-h-10 !w-auto">
    <option value="">{filter.label}: all</option>
    {filter.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
);

export interface Column<T> { label: string; render: (row: T) => ReactNode; className?: string }
export function DataTable<T extends { id: string }>({ rows, columns, onOpen, actions }: { rows: T[]; columns: Column<T>[]; onOpen?: (row: T) => void; actions?: (row: T) => ReactNode }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full text-left">
        <thead><tr className="border-b border-line text-[0.9375rem] text-muted">{columns.map((c) => <th key={c.label} className="px-5 py-3 font-medium whitespace-nowrap">{c.label}</th>)}{actions && <th className="px-5 py-3"><span className="sr-only">Actions</span></th>}</tr></thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-mist">
              {columns.map((c, i) => (
                <td key={c.label} className={`px-5 py-3.5 align-middle ${c.className ?? ''}`}>
                  {i === 0 && onOpen ? <button type="button" className="text-left font-semibold text-navy hover:text-royal" onClick={() => onOpen(row)}>{c.render(row)}</button> : c.render(row)}
                </td>
              ))}
              {actions && <td className="px-5 py-2 text-right whitespace-nowrap">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pager({ meta, onPage }: { meta: PageMeta; onPage: (page: number) => void }) {
  if (meta.totalPages <= 1) return <p className="border-t border-line px-5 py-3 text-muted">{meta.total} {meta.total === 1 ? 'item' : 'items'}</p>;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-muted">
      <span>Page {meta.page} of {meta.totalPages}, {meta.total} items</span>
      <span className="flex gap-2">
        <button type="button" className="btn btn-outline btn-sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>Previous</button>
        <button type="button" className="btn btn-outline btn-sm" disabled={meta.page >= meta.totalPages} onClick={() => onPage(meta.page + 1)}>Next</button>
      </span>
    </div>
  );
}

export function ConfirmDialog({ open, title, text, confirmLabel, busy, onConfirm, onClose }: { open: boolean; title: string; text: string; confirmLabel: string; busy?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal open={open} title={title} description={text} onClose={onClose}>
      <div className="flex justify-end gap-3">
        <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn-danger" disabled={busy} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}
