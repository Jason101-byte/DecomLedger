import type { Metadata } from 'next';
import Link from 'next/link';
import { Brand } from '@/components/brand';
import { PublicNavigation } from '@/components/public-navigation';

export const metadata: Metadata = { title: 'Abandonment funding, accounted for' };

const workflow = [
  ['Reconcile funding', 'Compare approved obligations with verified payments and permitted offsets in the same ledger.'],
  ['Trace the evidence', 'Open the schedule or escrow statement at the exact row behind an amount.'],
  ['Record the review', 'Capture decisions and requests for evidence while the funding position remains visible.'],
];

export default function Home() {
  return (
    <>
      <PublicNavigation />
      <main id="main">
        <section id="product" className="mx-auto grid w-[min(100%-2rem,80rem)] items-center gap-8 py-10 md:grid-cols-2 md:py-18 xl:gap-16 xl:py-22">
          <div>
            <p className="eyebrow text-copper">Decommissioning assurance</p>
            <h1 className="mt-4 text-[clamp(2.5rem,5.15vw,4.65rem)] leading-none font-semibold tracking-[-.055em]">Abandonment funding, accounted for.</h1>
            <p className="mt-5 max-w-[31em] text-lg text-muted">Reconcile approved contributions with verified payments and keep the evidence behind every review decision.</p>
            <div className="actions mt-6">
              <Link className="action action-primary public-action" href="/register">Create account</Link>
              <a className="action public-action" href="/demo/overview.html">Explore the demo</a>
            </div>
            <p className="mt-4 text-sm text-muted">For upstream operators, JV partners, and assurance teams.</p>
          </div>
          <article aria-label="Demo reconciliation ledger" className="min-w-0 overflow-hidden rounded-xl border border-line bg-paper shadow-lg shadow-rail/8">
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3.5 text-sm sm:px-5">
              <span className="font-semibold">Demo Field A-01 <span className="mx-1 text-copper" aria-hidden="true">/</span> <span className="font-normal text-muted">FY 2026</span></span>
              <span className="font-mono text-xs text-muted">USD</span>
            </div>
            <div className="p-4 sm:p-5">
              <h2 className="text-xl font-semibold">Funding reconciliation</h2>
              <dl className="mt-3 mb-4 grid grid-cols-3 divide-x divide-line rounded border border-line">
                {[['Approved', '$1.5m'], ['Verified paid', '$1.1m'], ['Outstanding', '$400k']].map(([label, value]) => (
                  <div className="px-2 py-2.5 sm:px-4" key={label}>
                    <dt className="text-xs text-muted">{label}</dt>
                    <dd className={`text-xl font-semibold tabular-nums sm:text-2xl ${label === 'Outstanding' ? 'text-copper' : ''}`}>{value}</dd>
                  </div>
                ))}
              </dl>
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-line text-muted">
                  <tr>{['Obligation', 'Outstanding', 'Review'].map(label => <th key={label} scope="col" className="p-2">{label}</th>)}</tr>
                </thead>
                <tbody>
                  {['A', 'B'].map((partner, index) => (
                    <tr key={partner} className={index ? 'bg-[#f5dce6]' : ''}>
                      <td className="p-2"><strong className="font-mono">DL-00{index + 1}</strong> <span className="text-muted">Partner {partner}</span></td>
                      <td className="p-2 tabular-nums">$200,000</td>
                      <td className="p-2"><span className="inline-block rounded-full bg-[#fbf0db] px-2 py-0.5 text-[0.6875rem] font-medium whitespace-nowrap text-[#754a11]">Needs review</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-l-2 border-copper bg-paper p-3 text-sm">
                <div>
                  <h3 className="text-[0.9375rem] font-semibold">DL-002 source evidence</h3>
                  <p className="text-xs text-muted">Approved schedule · row 9<br />Escrow statement · row 15</p>
                </div>
                <a href="/demo/funding.html?obligation=DL-002" className="action bg-transparent text-copper">Inspect obligation</a>
              </div>
            </div>
          </article>
        </section>
        <section id="workflow" className="border-y border-line bg-paper">
          <div className="mx-auto w-[min(100%-2rem,80rem)] py-8 md:py-12">
            <h2 className="text-2xl font-semibold">From contribution to source record.</h2>
            <div className="mt-5 grid gap-5 md:grid-cols-3">
              {workflow.map(([title, description]) => (
                <article key={title} className="border-t border-line pt-3">
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-muted">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex min-h-17 w-[min(100%-2rem,80rem)] flex-wrap items-center justify-between gap-2 py-3">
        <Brand className="text-xl" />
        <a href="/demo/overview.html" className="text-link text-sm">Open the demo workspace</a>
      </footer>
    </>
  );
}
