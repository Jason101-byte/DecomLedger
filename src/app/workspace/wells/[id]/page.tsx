import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DataTable, Heading } from '@/components/workspace/presentation';
import { AddWellEvent } from '@/components/workspace/record-actions';
import { unwrap, uuid } from '@/lib/data';
import { loadWorkspace } from '@/lib/workspace';

export default async function WellPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuid.test(id)) notFound();
  const { active, canWrite, supabase } = await loadWorkspace();
  const [wellResult, events] = await Promise.all([
    supabase.from('wells').select('*').eq('workspace_id', active.id).eq('id', id).maybeSingle(),
    supabase.from('well_events').select('*').eq('workspace_id', active.id).eq('well_id', id)
      .order('event_date', { ascending: false }).order('created_at', { ascending: false }).limit(100),
  ]);

  if (wellResult.error) throw wellResult.error;
  if (!wellResult.data) notFound();
  const well = wellResult.data;

  return (
    <>
      <Link className="text-link justify-self-start" href="/workspace/wells">Back to well register</Link>
      <Heading title={well.reference} caption={`${well.field} · ${well.lifecycle}`}>
        {canWrite && <AddWellEvent workspace={active.id} well={well.id} />}
      </Heading>
      <DataTable label="Lifecycle events" columns={['Date', 'Event', 'Source locator', 'Action']} rows={unwrap(events).map(event => ({
        id: event.id,
        cells: [
          <time dateTime={event.event_date}>{event.event_date}</time>,
          <span className="wrap-anywhere">{event.correction_of && <strong>Correction · </strong>}{event.description}</span>,
          event.source_locator,
          canWrite ? <AddWellEvent workspace={active.id} well={well.id} previous={event} /> : null,
        ],
      }))} />
    </>
  );
}
