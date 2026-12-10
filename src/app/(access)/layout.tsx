import type { ReactNode } from 'react';
import Link from 'next/link';
import { Brand } from '@/components/brand';

export default function AccessLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh md:grid-cols-[minmax(0,1fr)_minmax(0,0.84fr)]">
      <div className="grid min-w-0 grid-rows-[auto_1fr_auto]">
        <header className="flex min-h-17 flex-wrap items-center justify-between gap-2 border-b border-line px-5 md:min-h-19 md:px-10">
          <Brand className="text-xl md:text-2xl" />
          <Link href="/" className="text-sm font-medium text-muted hover:underline">Back to home</Link>
        </header>
        <main id="main" className="mx-auto w-[min(100%-3rem,26rem)] self-center py-9">{children}</main>
        <footer className="px-6 pb-4 text-xs text-muted md:px-10">DecomLedger · Decommissioning assurance</footer>
      </div>
      <aside aria-label="Sample assurance record" className="hidden items-center bg-rail p-8 text-rail-text md:flex lg:p-16">
        <div className="mx-auto w-full max-w-96">
          <p className="eyebrow text-copper-light">Decommissioning assurance</p>
          <h2 className="mt-4 mb-6 text-[clamp(2rem,4vw,3.75rem)] leading-none font-semibold tracking-tight">Follow the funding.<br />Find the evidence.</h2>
          <dl className="divide-y divide-white/20 rounded border border-white/20 border-l-3 border-l-copper-light px-4 py-1">
            {[['Obligation', 'DL-002'], ['Outstanding · USD', '$200,000'], ['Source locator', 'Escrow · row 15']].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2 py-2.5 text-sm">
                <dt className="text-rail-muted">{label}</dt><dd className="text-right font-mono text-xs">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-rail-muted">Demo Field A-01 · FY 2026 · Synthetic data</p>
        </div>
      </aside>
    </div>
  );
}
