'use client';

import { useState } from 'react';
import { readableError, unwrap } from '@/lib/data';
import { downloadCsv, downloadFile } from '@/lib/download';
import { browserClient } from '@/lib/supabase/browser';
import type { Tables } from '@/lib/supabase/database.types';
import { evidenceBucket } from './record-actions';

function DownloadButton({ label, download }: { label: string; download: () => Promise<void> }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  return (
    <div className="grid justify-items-start gap-1">
      <button className="action" type="button" disabled={pending} onClick={async () => {
        setPending(true);
        setError('');
        try {
          await download();
        } catch (error) {
          setError(readableError(error));
        } finally {
          setPending(false);
        }
      }}>{pending ? 'Preparing…' : label}</button>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function DownloadEvidence({ path, filename }: { path: string; filename: string }) {
  return <DownloadButton label="Download" download={async () => {
    const blob = unwrap(await browserClient().storage.from(evidenceBucket).download(path));
    downloadFile(filename, blob);
  }} />;
}

export function DownloadReport({ workspace, year, currency }: { workspace: string; year: number; currency: string }) {
  return <DownloadButton label="Download CSV" download={async () => {
    const supabase = browserClient();
    const rows: Tables<'obligation_register'>[] = [];
    const chunk = 200;

    for (let from = 0;; from += chunk) {
      const batch = unwrap(await supabase.from('obligation_register').select('*').eq('workspace_id', workspace)
        .eq('fiscal_year', year).eq('currency', currency).order('reference').order('id').range(from, from + chunk - 1));
      rows.push(...batch);
      if (batch.length < chunk) break;
    }

    downloadCsv(`decomledger-funding-${year}-${currency}.csv`,
      ['Reference', 'Asset', 'Partner', 'Fiscal year', 'Currency', 'Approved', 'Paid', 'Offsets', 'Outstanding', 'Review state'],
      rows.map(row => [row.reference, row.asset, row.partner, row.fiscal_year, row.currency, row.approved_amount,
        row.paid_amount, row.offset_amount, row.outstanding, row.review_state]));
  }} />;
}
