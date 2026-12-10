import Link from 'next/link';
import { ObligationTable } from '@/components/workspace/obligation-table';
import { Heading, money } from '@/components/workspace/presentation';
import { EditObligation } from '@/components/workspace/record-actions';
import { unwrap } from '@/lib/data';
import { loadWorkspace } from '@/lib/workspace';

export default async function OverviewPage() {
  const { active, supabase, canWrite } = await loadWorkspace();
  const [totalsResult, recentResult] = await Promise.all([
    supabase.from('funding_totals').select('*').eq('workspace_id', active.id).order('fiscal_year', { ascending: false }).order('currency').limit(20),
    supabase.from('obligation_register').select('*').eq('workspace_id', active.id).order('created_at', { ascending: false }).order('id').limit(6),
  ]);
  const totals = unwrap(totalsResult);
  const recent = unwrap(recentResult);

  return (
    <>
      <Heading title="Abandonment assurance" caption="Track approved funding, verified contributions and the evidence behind each review.">
        {canWrite && <><EditObligation workspace={active.id} /><Link className="action" href="/workspace/imports">Import obligations</Link></>}
      </Heading>
      {totals.map(item => (
        <section className="panel" key={`${item.fiscal_year}-${item.currency}`}>
          <h2>FY {item.fiscal_year} · {item.currency}</h2>
          <dl className="grid divide-y divide-line rounded border border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {([
              ['Approved', item.approved_total], ['Verified paid', item.recorded_paid], ['Known outstanding', item.known_outstanding],
            ] as const).map(([label, amount]) => (
              <div key={label} className="px-3 py-2.5">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="text-xl font-semibold tabular-nums wrap-anywhere">{money(amount, item.currency)}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted">{item.obligation_count} obligations · {item.pending_review} pending review · {(item.obligation_count ?? 0) - (item.complete_count ?? 0)} incomplete calculations</p>
        </section>
      ))}
      {!totals.length && (
        <p className="empty-state">{canWrite ? 'Your workspace is ready. Add an obligation or import an approved funding schedule.' : 'No obligations have been recorded in this workspace.'}</p>
      )}
      {!!recent.length && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Recent obligations</h2>
            <Link className="text-link" href="/workspace/funding">Open the funding register</Link>
          </div>
          <ObligationTable records={recent} />
        </>
      )}
    </>
  );
}
