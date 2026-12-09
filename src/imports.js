import Papa from 'papaparse';
import { supabase, unwrap, readableError } from './client.js';
import { box, button, dateTime, dialog, downloadCsv, el, panel, table } from './ui.js';
import { csvColumns, normalizeObligation, obligationFields } from './obligation.js';

const MAX_BYTES = 1024 * 1024;
const MAX_ROWS = 200;

export function importPreview(workspace, onCommit) {
  const preview = el('div', '', 'stack');
  const input = el('input', '', 'file');
  input.type = 'file';
  input.accept = '.csv,text/csv';
  const help = el('p', 'Choose an obligations CSV with up to 200 rows and a header. Leave unverified payment or offset amounts blank.', 'muted');
  const picker = el('label', 'Choose an obligations CSV', 'form-field');
  picker.append(input);
  const message = el('p', '', 'error');
  message.setAttribute('role', 'alert');
  message.hidden = true;
  const template = button('Download CSV template', () => downloadCsv('decomledger-obligations-template.csv', csvColumns, []));
  let selection = null;

  input.addEventListener('change', async () => {
    const file = input.files[0];
    selection = null;
    preview.replaceChildren();
    message.hidden = true;
    if (!file) return;
    input.disabled = true;
    try {
      if (file.size > MAX_BYTES) throw new Error('Choose a CSV no larger than 1 MB.');
      const parsed = Papa.parse(await file.text(), {
        header: true,
        transformHeader: header => header.trim().toLowerCase(),
        skipEmptyLines: 'greedy',
      });
      const headers = parsed.meta.fields || [];
      if (!csvColumns.every(column => headers.includes(column)) || Object.keys(parsed.meta.renamedHeaders || {}).length) {
        throw new Error('Use the template headers exactly once.');
      }
      if (parsed.errors.length || !parsed.data.length || parsed.data.length > MAX_ROWS) {
        throw new Error('Choose a valid CSV containing between 1 and 200 complete rows.');
      }
      const rows = parsed.data.map((original, index) => ({
        source: index + 1,
        original: Object.fromEntries(csvColumns.map(name => [name, original[name]])),
        values: null,
        excluded: false,
        correction: '',
        reason: '',
      }));
      for (const row of rows) row.values = row.original;
      selection = { filename: file.name.slice(0, 255), rows, committed: false };
      await render();
    } catch (error) {
      message.textContent = readableError(error);
      message.hidden = false;
    } finally {
      input.disabled = false;
    }
  });

  async function render() {
    const active = selection;
    if (!active) return;
    const referenceCounts = new Map();
    for (const row of active.rows) {
      try {
        row.normalized = normalizeObligation(row.values);
        row.issue = '';
      } catch (error) {
        row.normalized = null;
        row.issue = error.message;
      }
      if (!row.excluded && row.normalized) {
        const key = row.normalized.reference;
        referenceCounts.set(key, (referenceCounts.get(key) || 0) + 1);
      }
    }
    const references = [...referenceCounts.keys()];
    const existing = new Set();
    for (let offset = 0; offset < references.length; offset += 30) {
      const matches = unwrap(await supabase.from('obligations').select('reference')
        .eq('workspace_id', workspace).in('reference', references.slice(offset, offset + 30)));
      matches.forEach(row => existing.add(row.reference));
    }
    if (selection !== active) return;
    for (const row of active.rows) {
      if (row.excluded || !row.normalized) continue;
      if (existing.has(row.normalized.reference)) row.issue = 'Reference already exists in this workspace.';
      else if (referenceCounts.get(row.normalized.reference) > 1) row.issue = 'Duplicate reference in this CSV.';
    }
    const unresolved = active.rows.filter(row => !row.excluded && row.issue).length;
    const excluded = active.rows.filter(row => row.excluded).length;
    const ready = active.rows.length - unresolved - excluded;
    const confirm = button('Confirm import', async () => {
      confirm.disabled = true;
      input.disabled = true;
      message.hidden = true;
      try {
        const id = unwrap(await supabase.rpc('commit_obligation_import', {
          p_workspace: workspace,
          p_filename: active.filename,
          p_rows: active.rows.map(row => ({
            ...(row.normalized || {}),
            decision: row.excluded ? 'exclude' : 'import',
            reason: row.reason,
            correction: row.correction,
            source_row: row.source,
            original: row.original,
          })),
        }));
        active.committed = true;
        preview.replaceChildren(panel(el('h2', 'Import confirmed'), el('p', ready + ' imported · ' + excluded + ' excluded.'), el('p', 'Receipt ' + id, 'caption')));
        await onCommit();
      } catch (error) {
        message.textContent = readableError(error);
        message.hidden = false;
        if (!active.committed) confirm.disabled = false;
      } finally {
        input.disabled = false;
      }
    }, 'primary');
    confirm.disabled = unresolved > 0;
    const grid = table('CSV validation preview', ['Data row', 'Reference', 'Currency', 'Approved amount', 'Status', 'Resolution'], active.rows.map(row => [
      row.source, row.values.reference, row.values.currency, row.values.approved_amount,
      el('span', row.excluded ? 'Excluded' : row.issue || 'Ready to import', 'wrap'),
      row.excluded ? row.reason : box('actions',
        button('Correct row', () => dialog('Correct data row ' + row.source, [
          ...obligationFields(row.values), { name: 'correction', label: 'Correction reason or source reference', maxlength: 1000 },
        ], async values => {
          if (!values.correction) throw new Error('Enter a correction reason or a source reference.');
          const next = normalizeObligation(values);
          row.correction = values.correction;
          row.values = next;
          await render();
        }, { description: 'Preserve the original row. Enter verified amounts and source information.' })),
        button('Exclude row', () => dialog('Exclude data row ' + row.source, [
          { name: 'reason', label: 'Exclusion reason', type: 'textarea', maxlength: 1000 },
        ], async ({ reason }) => {
          if (!reason) throw new Error('Enter an exclusion reason.');
          row.excluded = true;
          row.reason = reason;
          await render();
        })),
      ),
    ]));
    preview.replaceChildren(box('header', el('h2', ready + ' ready · ' + excluded + ' excluded · ' + unresolved + ' unresolved'), confirm), grid);
  }

  return box('stack', panel(el('h2', 'Import obligations'), help, box('actions', template), picker, message), preview);
}

export function receiptsTable(rows) {
  return table('Import receipts', ['File', 'Imported', 'Excluded', 'Recorded'], rows.map(row => [
    row.filename, row.imported, row.excluded, dateTime(row.created_at),
  ]));
}
