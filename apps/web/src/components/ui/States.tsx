import type { ReactNode } from 'react';
import { messageOf } from '@/api/client';

export const Skeleton = ({ className = '' }: { className?: string }) => <div className={`animate-pulse rounded-md bg-slate-100 ${className}`} />;

export const CardSkeletons = ({ count = 3, className = 'sm:grid-cols-2 lg:grid-cols-3' }: { count?: number; className?: string }) => (
  <div role="status" aria-label="Loading" className={`grid gap-6 ${className}`}>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="overflow-hidden rounded-lg border border-line">
        <Skeleton className="aspect-[8/5] rounded-none" />
        <div className="space-y-3 p-6"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4" /><Skeleton className="h-4 w-4/5" /></div>
      </div>
    ))}
  </div>
);

export const PageSpinner = () => (
  <div role="status" aria-label="Loading" className="grid min-h-[60vh] place-items-center">
    <div className="size-9 animate-spin rounded-full border-[3px] border-line border-t-royal" />
  </div>
);

export function Notice({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-mist px-6 py-10 text-center">
      <p className="text-lg font-semibold text-navy">{title}</p>
      {children && <p className="mx-auto mt-1.5 max-w-[52ch] text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export const ErrorNotice = ({ error, retry }: { error: unknown; retry: () => void }) => (
  <Notice title="This could not be loaded" action={<button type="button" className="btn btn-outline" onClick={retry}>Try again</button>}>{messageOf(error)}</Notice>
);

interface QueryLike<T> { data: T | undefined; isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown }
/** Handles the loading and error states of a query, then renders its data. */
export function Loaded<T>({ query, loading = <CardSkeletons />, children }: { query: QueryLike<T>; loading?: ReactNode; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError) return <ErrorNotice error={query.error} retry={() => query.refetch()} />;
  return loading;
}
