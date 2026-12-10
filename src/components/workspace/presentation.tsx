import type { ReactNode } from 'react';
import Link from 'next/link';

export const pageSize = 40;

export function Heading({ title, caption, children }: { title: string; caption: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="grid gap-1">
        <h1 className="text-[clamp(1.625rem,4vw,2rem)] leading-tight font-semibold tracking-tight">{title}</h1>
        <p className="text-muted">{caption}</p>
      </div>
      {children && <div className="actions">{children}</div>}
    </header>
  );
}

export function DataTable({ label, columns, rows }: {
  label: string;
  columns: readonly string[];
  rows: { id: string | number; cells: ReactNode[] }[];
}) {
  if (!rows.length) return <p className="empty-state">No records to display.</p>;
  return (
    <div className="max-w-full overflow-auto rounded-md border border-line bg-white" role="region" aria-label={label} tabIndex={0}>
      <table className="data-table">
        <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>
          {rows.map(({ id, cells }) => <tr key={id}>{cells.map((cell, index) => <td key={columns[index]}>{cell ?? '—'}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ path, page, count, query }: { path: string; page: number; count: number; query?: string }) {
  if (count <= pageSize && page === 1) return null;
  const pages = Math.max(1, Math.ceil(count / pageSize));
  function href(target: number) {
    const params = new URLSearchParams();
    if (target > 1) params.set('page', String(target));
    if (query) params.set('q', query);
    return path + (params.size ? `?${params}` : '');
  }
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-2.5">
      <p className="text-xs text-muted">Page {page} of {pages}</p>
      <div className="actions">
        {page > 1 && <Link className="action" href={href(Math.min(page - 1, pages))}>Previous</Link>}
        {page < pages && <Link className="action" href={href(page + 1)}>Next</Link>}
      </div>
    </nav>
  );
}

export function ReviewBadge({ state }: { state: string | null }) {
  return (
    <span className={`inline-block rounded-sm px-1.5 py-0.5 text-xs whitespace-nowrap ${state === 'Reviewed' ? 'bg-[#e6f0e8] text-[#286442]' : 'bg-[#fbf0db] text-[#875511]'}`}>
      {state ?? 'Needs review'}
    </span>
  );
}

export function money(value: number | null, currency: string | null) {
  return value == null || !currency
    ? 'Incomplete'
    : new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' }).format(value);
}

export function outstanding(value: number | null, currency: string | null) {
  return value != null && value < 0 ? `${money(-value, currency)} potential excess` : money(value, currency);
}

export function dateTime(value: string) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(value)) + ' UTC';
}
