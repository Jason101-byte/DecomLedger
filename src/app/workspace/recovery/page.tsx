import type { Metadata } from 'next';
import { DataTable, Heading, Pagination, money, pageSize } from '@/components/workspace/presentation';
import { AddRecovery } from '@/components/workspace/record-actions';
import { unwrap } from '@/lib/data';
import { pageNumber, type SearchParams } from '@/lib/pagination';
import { loadWorkspace } from '@/lib/workspace';

export const metadata: Metadata = { title: 'Asset recovery' };

export default async function RecoveryPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ active, canWrite, supabase }, params] = await Promise.all([loadWorkspace(), searchParams]);
  const page = pageNumber(params.page);
  const start = (page - 1) * pageSize;
  const result = await supabase.from('recovery_items').select('*', { count: 'exact' }).eq('workspace_id', active.id)
    .order('reference').order('id').range(start, start + pageSize - 1);
  return (
    <>
      <Heading title="Asset recovery" caption="Track estimated equipment recovery by asset and stage.">
        {canWrite && <AddRecovery workspace={active.id} />}
      </Heading>
      <DataTable label="Asset recovery" columns={['Reference', 'Asset', 'Equipment', 'Estimated recovery', 'Stage']}
        rows={unwrap(result).map(record => ({
          id: record.id,
          cells: [record.reference, record.asset, record.description, money(record.estimated_amount, record.currency), record.stage],
        }))} />
      <Pagination path="/workspace/recovery" count={result.count ?? 0} page={page} />
    </>
  );
}
