import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DownloadEvidence } from '@/components/workspace/download-actions';
import { DataTable, Heading, ReviewBadge, dateTime, money, outstanding } from '@/components/workspace/presentation';
import { EditObligation, AddEvidence, RecordReview } from '@/components/workspace/record-actions';
import { unwrap, uuid } from '@/lib/data';
import { csvColumns } from '@/lib/obligations';
import type { Json } from '@/lib/supabase/database.types';
import { loadWorkspace } from '@/lib/workspace';

function fields(record: Json) {
  return record && typeof record === 'object' && !Array.isArray(record) ? record : {};
}

export default async function ObligationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuid.test(id)) notFound();
  const { active, supabase, userId, canWrite } = await loadWorkspace();
  const [recordResult, evidenceResult, reviewsResult, changesResult] = await Promise.all([
    supabase.from('obligation_register').select('*').eq('workspace_id', active.id).eq('id', id).maybeSingle(),
    supabase.from('obligation_evidence').select('*').eq('workspace_id', active.id).eq('obligation_id', id).order('created_at', { ascending: false }).limit(100),
    supabase.from('obligation_reviews').select('*').eq('workspace_id', active.id).eq('obligation_id', id).order('created_at', { ascending: false }).limit(100),
    supabase.from('obligation_changes').select('*').eq('workspace_id', active.id).eq('obligation_id', id).order('created_at', { ascending: false }).limit(100),
  ]);
  if (recordResult.error) throw recordResult.error;
  const record = recordResult.data;
  if (!record) notFound();

  const history = [
    ...unwrap(reviewsResult).map(row => ({ id: row.id, date: row.created_at, title: row.status, note: row.note })),
    ...unwrap(changesResult).map(row => {
      const before = fields(row.before_record);
      const after = fields(row.after_record);
      const changes = csvColumns.filter(key => before[key] !== after[key]).map(key => key.replaceAll('_', ' '));
      return { id: row.id, date: row.created_at, title: 'Obligation edited', note: changes.join(', ') };
    }),
  ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const ledger = [
    ['Approved requirement', money(record.approved_amount, record.currency)],
    ['Verified eligible payments', money(record.paid_amount, record.currency)],
    ['Verified permitted offsets', money(record.offset_amount, record.currency)],
    ['Outstanding position', outstanding(record.outstanding, record.currency)],
  ];

  return (
    <>
      <Link className="text-link justify-self-start" href="/workspace/funding">Back to funding register</Link>
      <Heading title={`${record.reference} · ${record.partner}`} caption={`${record.asset} · FY ${record.fiscal_year} · ${record.currency}`}>
        <ReviewBadge state={record.review_state} />
        {canWrite && <EditObligation workspace={active.id} record={record} />}
      </Heading>
      <div className="grid min-w-0 gap-4 xl:grid-cols-2">
        <section className="panel content-start">
          <h2>Contribution calculation</h2>
          <dl className="divide-y divide-line">
            {ledger.map(([label, value]) => (
              <div className="flex justify-between gap-3 py-2" key={label}><dt>{label}</dt><dd className="text-right tabular-nums">{value}</dd></div>
            ))}
          </dl>
        </section>
        <section className="panel content-start">
          <h2>Supporting evidence</h2>
          <DataTable label="Obligation sources" columns={['Source', 'Locator', 'Attachment']} rows={unwrap(evidenceResult).map(source => ({
            id: source.id,
            cells: [source.label, source.locator, source.object_path ? <DownloadEvidence path={source.object_path} filename={source.filename ?? 'evidence'} /> : null],
          }))} />
          {canWrite && <div className="actions"><AddEvidence workspace={active.id} obligation={id} user={userId} /></div>}
        </section>
      </div>
      <section className="panel">
        <h2>Review and change history</h2>
        {history.length ? (
          <ul className="divide-y divide-line">
            {history.map(event => (
              <li className="py-2 wrap-anywhere" key={event.id}>
                <strong>{event.title}</strong>
                <p className="text-xs text-muted"><time dateTime={event.date}>{dateTime(event.date)}</time></p>
                <p>{event.note}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted">No reviews or edits have been recorded.</p>}
        {canWrite && (
          <div className="actions">
            <RecordReview workspace={active.id} obligation={id} status="Awaiting evidence" />
            <RecordReview workspace={active.id} obligation={id} status="Reviewed" />
          </div>
        )}
      </section>
    </>
  );
}
