import type { Metadata } from 'next';
import { DataTable, Heading, dateTime } from '@/components/workspace/presentation';
import { ImportPreview } from '@/components/workspace/import-preview';
import { unwrap } from '@/lib/data';
import { loadWorkspace } from '@/lib/workspace';

export const metadata: Metadata = { title: 'Evidence & imports' };

export default async function ImportsPage() {
  const { active, canWrite, supabase } = await loadWorkspace();
  const receipts = unwrap(await supabase.from('import_receipts').select('id,filename,imported,excluded,created_at')
    .eq('workspace_id', active.id).order('created_at', { ascending: false }).limit(50));

  return (
    <>
      <Heading title="Evidence & imports" caption="Validate approved funding schedules and keep an import receipt. Attach evidence to the obligation it supports." />
      {canWrite && <ImportPreview workspace={active.id} key={active.id} />}
      <section className="grid min-w-0 gap-3">
        <h2 className="text-lg font-semibold">Recent import receipts</h2>
        <DataTable label="Import receipts" columns={['File', 'Imported', 'Excluded', 'Recorded']} rows={receipts.map(receipt => ({
          id: receipt.id,
          cells: [receipt.filename, receipt.imported, receipt.excluded, <time dateTime={receipt.created_at}>{dateTime(receipt.created_at)}</time>],
        }))} />
      </section>
    </>
  );
}
