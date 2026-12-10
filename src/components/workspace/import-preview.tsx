'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Papa from 'papaparse';
import { readableError, requiredText, unwrap } from '@/lib/data';
import { downloadCsv } from '@/lib/download';
import { csvColumns, normalizeObligation, type ObligationInput } from '@/lib/obligations';
import { browserClient } from '@/lib/supabase/browser';
import { DataTable } from './presentation';
import { FormDialog } from './form-dialog';
import { obligationFields } from './obligation-fields';

type CsvRecord = Record<(typeof csvColumns)[number], string>;
type ImportRow = {
  source: number;
  original: CsvRecord;
  values: CsvRecord | ObligationInput;
  reason: string;
  correction: string;
};

function validateRow(row: ImportRow) {
  try {
    return { ...row, normalized: normalizeObligation(row.values), issue: '' };
  } catch (error) {
    return { ...row, normalized: null, issue: readableError(error) };
  }
}

async function validateRows(workspace: string, input: ImportRow[]) {
  const rows = input.map(validateRow);
  const counts = new Map<string, number>();
  for (const { normalized, reason } of rows) {
    if (normalized && !reason) {
      const { reference } = normalized;
      counts.set(reference, (counts.get(reference) ?? 0) + 1);
    }
  }

  const references = Array.from(counts.keys());
  const existing = new Set<string>();
  const supabase = browserClient();
  for (let offset = 0; offset < references.length; offset += 30) {
    const matches = unwrap(await supabase.from('obligations').select('reference')
      .eq('workspace_id', workspace).in('reference', references.slice(offset, offset + 30)));
    matches.forEach(row => existing.add(row.reference));
  }

  return rows.map(row => {
    if (row.reason || !row.normalized) return row;
    const { reference } = row.normalized;
    const issue = existing.has(reference) ? 'Reference already exists in this workspace.'
      : (counts.get(reference) ?? 0) > 1 ? 'Duplicate reference in this CSV.' : '';
    return { ...row, issue };
  });
}

async function readCsv(file: File) {
  if (file.size > 1024 * 1024) throw new Error('Choose a CSV no larger than 1 MB.');
  const parsed = Papa.parse<CsvRecord>(await file.text(), {
    header: true, skipEmptyLines: 'greedy', transformHeader: header => header.trim().toLowerCase(),
  });
  const headers = parsed.meta.fields ?? [];
  if (!csvColumns.every(column => headers.includes(column)) || Object.keys(parsed.meta.renamedHeaders ?? {}).length) {
    throw new Error('Use the template headers exactly once.');
  }
  if (parsed.errors.length || !parsed.data.length || parsed.data.length > 200) {
    throw new Error('Choose a valid CSV containing between 1 and 200 complete rows.');
  }
  return parsed.data.map((data, index): ImportRow => {
    const original = Object.fromEntries(csvColumns.map(column => [column, data[column]])) as CsvRecord;
    return { source: index + 1, original, values: original, reason: '', correction: '' };
  });
}

export function ImportPreview({ workspace }: { workspace: string }) {
  const router = useRouter();
  const [selection, setSelection] = useState<{
    filename: string;
    rows: Awaited<ReturnType<typeof validateRows>>;
  } | null>(null);
  const [receipt, setReceipt] = useState<{ id: string; ready: number; excluded: number } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const rows = selection?.rows ?? [];
  const excluded = rows.filter(row => Boolean(row.reason)).length;
  const unresolved = rows.filter(row => !row.reason && row.issue).length;
  const ready = rows.length - excluded - unresolved;

  async function updateRow(source: number, change: Partial<ImportRow>) {
    if (!selection) return;
    setBusy(true);
    try {
      setSelection({
        filename: selection.filename,
        rows: await validateRows(workspace, rows.map(row => row.source === source ? { ...row, ...change } : row)),
      });
    } finally {
      setBusy(false);
    }
  }

  async function commit() {
    if (!selection || busy || unresolved) return;
    setBusy(true);
    setError('');
    try {
      const id = unwrap(await browserClient().rpc('commit_obligation_import', {
        p_workspace: workspace, p_filename: selection.filename,
        p_rows: rows.map(row => ({
          ...row.normalized, decision: row.reason ? 'exclude' : 'import', reason: row.reason,
          correction: row.correction, source_row: row.source, original: row.original,
        })),
      }));
      setSelection(null);
      setReceipt({ id, ready, excluded });
      router.refresh();
    } catch (error) {
      setError(readableError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="grid min-w-0 gap-4" aria-label="Import obligations" aria-busy={busy}>
      <div className="panel justify-items-start">
        <h2>Import obligations</h2>
        <p className="text-muted">Upload an obligations CSV with up to 200 rows and a header. Leave unverified payment or offset amounts blank.</p>
        <button className="action" type="button" onClick={() => downloadCsv('decomledger-obligations-template.csv', csvColumns, [])}>
          Download CSV template
        </button>
        <label className="form-field w-full max-w-lg">
          Choose an obligations CSV
          <input type="file" accept=".csv,text/csv" className="form-control" disabled={busy} onChange={async event => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            if (!file) return;
            input.value = '';
            setError('');
            setSelection(null);
            setReceipt(null);
            setBusy(true);
            try {
              setSelection({ filename: file.name.slice(0, 255), rows: await validateRows(workspace, await readCsv(file)) });
            } catch (error) {
              setError(readableError(error));
            } finally {
              setBusy(false);
            }
          }} />
        </label>
        {error && <p role="alert" className="text-danger">{error}</p>}
      </div>
      {receipt && (
        <div className="panel" role="status">
          <h2>Import confirmed</h2>
          <p>{receipt.ready} imported · {receipt.excluded} excluded</p>
          <p className="text-xs text-muted">Receipt {receipt.id}</p>
        </div>
      )}
      {selection && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{ready} ready · {excluded} excluded · {unresolved} unresolved</h2>
            <button type="button" className="action action-primary" onClick={commit} disabled={busy || unresolved > 0}>Confirm import</button>
          </div>
          <DataTable label="CSV validation preview" columns={['Data row', 'Reference', 'Currency', 'Approved amount', 'Status', 'Resolution']} rows={rows.map(row => ({
            id: row.source,
            cells: [
              row.source, row.values.reference, row.values.currency, row.values.approved_amount,
              row.reason ? 'Excluded' : row.issue || 'Ready to import',
              row.reason || (
                <div className="actions min-w-45">
                  <FormDialog label="Correct row" title={`Correct data row ${row.source}`} disabled={busy}
                    fields={[...obligationFields(row.values), {
                      name: 'correction', label: 'Correction reason or source reference', maxLength: 1000, value: row.correction,
                    }]}
                    description="Enter verified amounts and source information. The original row stays in the receipt."
                    save={async values => {
                      await updateRow(row.source, {
                        values: normalizeObligation(Object.fromEntries(values)),
                        correction: requiredText(values, 'correction', 'Correction reason or source reference', 1000),
                      });
                    }} />
                  <FormDialog label="Exclude row" title={`Exclude data row ${row.source}`} disabled={busy}
                    fields={[{ name: 'reason', label: 'Exclusion reason', type: 'textarea', maxLength: 1000 }]}
                    save={async values => {
                      await updateRow(row.source, { reason: requiredText(values, 'reason', 'Exclusion reason', 1000) });
                    }} />
                </div>
              ),
            ],
          }))} />
        </>
      )}
    </section>
  );
}
