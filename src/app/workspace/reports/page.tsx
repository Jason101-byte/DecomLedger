import type { Metadata } from 'next';
import { DownloadReport } from '@/components/workspace/download-actions';
import { DataTable, Heading, money } from '@/components/workspace/presentation';
import { unwrap } from '@/lib/data';
import { loadWorkspace } from '@/lib/workspace';

export const metadata: Metadata = { title: 'Reports' };

export default async function ReportsPage() {
  const { active, supabase } = await loadWorkspace();
  const totals = unwrap(await supabase.from('funding_totals').select('*').eq('workspace_id', active.id)
    .order('fiscal_year', { ascending: false }).order('currency').limit(100));

  return (
    <>
      <Heading title="Reports" caption="Export funding records by year and currency. Incomplete amounts stay blank in CSV exports." />
      <DataTable label="Funding reports" columns={['Fiscal year', 'Currency', 'Records', 'Complete', 'Approved', 'Known outstanding', 'Export']}
        rows={totals.map(item => ({
          id: `${item.fiscal_year}-${item.currency}`,
          cells: [
            item.fiscal_year, item.currency, item.obligation_count, item.complete_count,
            money(item.approved_total, item.currency), money(item.known_outstanding, item.currency),
            item.fiscal_year && item.currency ? <DownloadReport workspace={active.id} year={item.fiscal_year} currency={item.currency} /> : null,
          ],
        }))} />
    </>
  );
}
