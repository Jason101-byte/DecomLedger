import type { Metadata } from 'next';
import Form from 'next/form';
import { ObligationTable } from '@/components/workspace/obligation-table';
import { Heading, Pagination, pageSize } from '@/components/workspace/presentation';
import { EditObligation } from '@/components/workspace/record-actions';
import { unwrap } from '@/lib/data';
import { pageNumber, type SearchParams } from '@/lib/pagination';
import { loadWorkspace } from '@/lib/workspace';

export const metadata: Metadata = { title: 'Funding & obligations' };

export default async function FundingPage({ searchParams }: { searchParams: SearchParams }) {
  const [context, params] = await Promise.all([loadWorkspace(), searchParams]);
  const { supabase, active, canWrite } = context;
  const search = typeof params.q === 'string' ? params.q.trim().slice(0, 70) : '';
  const page = pageNumber(params.page);
  const start = (page - 1) * pageSize;
  let query = supabase.from('obligation_register').select('*', { count: 'exact' }).eq('workspace_id', active.id)
    .order('created_at', { ascending: false }).order('id');
  if (search) query = query.ilike('reference', '%' + search.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_') + '%');
  const result = await query.range(start, start + pageSize - 1);

  return (
    <>
      <Heading title="Funding & obligations" caption="Review approved funding by asset, period and currency.">
        {canWrite && <EditObligation workspace={active.id} />}
      </Heading>
      <Form action="/workspace/funding" role="search" className="actions items-end">
        <label className="form-field">Search by reference
          <input name="q" type="search" className="form-control" maxLength={70} defaultValue={search} key={search} />
        </label>
        <button className="action" type="submit">Search</button>
      </Form>
      <ObligationTable records={unwrap(result)} />
      <Pagination path="/workspace/funding" count={result.count ?? 0} page={page} query={search} />
    </>
  );
}
