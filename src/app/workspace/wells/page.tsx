import type { Metadata } from 'next';
import Link from 'next/link';
import { DataTable, Heading, Pagination, pageSize } from '@/components/workspace/presentation';
import { AddWell } from '@/components/workspace/record-actions';
import { unwrap } from '@/lib/data';
import { pageNumber, type SearchParams } from '@/lib/pagination';
import { loadWorkspace } from '@/lib/workspace';

export const metadata: Metadata = { title: 'Well register' };

export default async function WellsPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ active, canWrite, supabase }, params] = await Promise.all([loadWorkspace(), searchParams]);
  const page = pageNumber(params.page);
  const start = (page - 1) * pageSize;
  const result = await supabase.from('wells').select('*', { count: 'exact' }).eq('workspace_id', active.id)
    .order('reference').order('id').range(start, start + pageSize - 1);

  return (
    <>
      <Heading title="Well register" caption="Review reported well lifecycle and the supporting event record.">
        {canWrite && <AddWell workspace={active.id} />}
      </Heading>
      <DataTable label="Well register" columns={['Well ID', 'Field or lease', 'Lifecycle']} rows={unwrap(result).map(well => ({
        id: well.id,
        cells: [<Link className="text-link font-mono text-xs" href={`/workspace/wells/${well.id}`}>{well.reference}</Link>, well.field, well.lifecycle],
      }))} />
      <Pagination path="/workspace/wells" count={result.count ?? 0} page={page} />
    </>
  );
}
