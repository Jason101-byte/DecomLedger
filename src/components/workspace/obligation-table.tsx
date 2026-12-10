import Link from 'next/link';
import type { Tables } from '@/lib/supabase/database.types';
import { DataTable, money, outstanding, ReviewBadge } from './presentation';

export function ObligationTable({ records }: { records: Tables<'obligation_register'>[] }) {
  return <DataTable label="Funding obligations" columns={['Reference', 'Asset', 'Partner', 'Year', 'Approved', 'Outstanding', 'Review']}
    rows={records.map((record, index) => ({
      id: record.id ?? index,
      cells: [
        record.id && <Link className="text-link font-mono text-xs" href={`/workspace/funding/${record.id}`}>{record.reference}</Link>,
        record.asset, record.partner, record.fiscal_year,
        money(record.approved_amount, record.currency), outstanding(record.outstanding, record.currency),
        <ReviewBadge state={record.review_state} />,
      ],
    }))} />;
}
