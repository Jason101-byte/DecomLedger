import { currentUser, readableError, supabase, unwrap } from './client.js';
import { box, button, dateTime, dialog, downloadCsv, downloadFile, el, field, link, money, panel, table } from './ui.js';
import { currencies, normalizeObligation, obligationFields } from './obligation.js';
import { importPreview, receiptsTable } from './imports.js';
import './workspace.css';

const status = document.getElementById('workspace-status');
const mount = document.getElementById('view');
const params = new URLSearchParams(location.search);
const pageSize = 40;
const pageNumber = Math.max(1, Math.min(100000, Number.parseInt(params.get('page'), 10) || 1));
const allowedViews = ['overview', 'funding', 'obligation', 'wells', 'well', 'recovery', 'imports', 'reports', 'settings'];
const viewName = allowedViews.includes(params.get('view')) ? params.get('view') : 'overview';
const identity = params.get('id');
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

let user, active, role;
function route(view, values = {}) {
  const next = new URLSearchParams({ view });
  for (const [key, value] of Object.entries(values)) if (value != null && value !== '') next.set(key, value);
  return '/workspace.html?' + next;
}

function showStatus(message = '', error = false) {
  status.textContent = message;
  status.classList.toggle('error', error);
}

function header(title, caption, ...actions) {
  return box('header', box('header-text', el('h1', title), el('p', caption)), actions.length ? box('actions', ...actions) : null);
}

function badge(label) {
  return el('span', label, label === 'Reviewed' ? 'badge reviewed' : 'badge');
}

function scoped(relation, columns = '*', opts) {
  return supabase.from(relation).select(columns, opts).eq('workspace_id', active.id);
}

function writer() {
  return role === 'owner' || role === 'reviewer';
}

function startOfPage() {
  return (pageNumber - 1) * pageSize;
}

async function paginate(query) {
  const result = await query.range(startOfPage(), startOfPage() + pageSize - 1);
  return { rows: unwrap(result), total: result.count || 0 };
}

function paginator(view, total, filters = {}) {
  if (total <= pageSize && pageNumber === 1) return null;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return box('inline', el('p', 'Page ' + pageNumber + ' of ' + pages, 'caption'), box('actions',
    pageNumber > 1 ? link('Previous', route(view, { ...filters, page: pageNumber - 1 }), 'button') : null,
    pageNumber < pages ? link('Next', route(view, { ...filters, page: pageNumber + 1 }), 'button') : null,
  ));
}

function difference(record) {
  return record.outstanding == null ? 'Incomplete' :
    record.outstanding < 0 ? money(Math.abs(record.outstanding), record.currency) + ' potential excess' :
      money(record.outstanding, record.currency);
}

function obligationTable(rows) {
  return table('Funding obligations', ['Reference', 'Asset', 'Partner', 'Year', 'Approved', 'Outstanding', 'Review'], rows.map(record => [
    link(record.reference, route('obligation', { id: record.id }), 'record'),
    record.asset, record.partner, record.fiscal_year, money(record.approved_amount, record.currency),
    difference(record), badge(record.review_state),
  ]));
}

function editObligation(record) {
  dialog(record ? 'Edit obligation' : 'Add obligation', obligationFields(record), async values => {
    const fields = normalizeObligation(values);
    if (record) {
      const update = await supabase.from('obligations').update(fields)
        .eq('workspace_id', active.id).eq('id', record.id).select('id').single();
      unwrap(update);
    } else {
      const created = unwrap(await supabase.from('obligations').insert({ ...fields, workspace_id: active.id }).select('id').single());
      location.assign(route('obligation', { id: created.id }));
      return;
    }
    await render();
    showStatus('Obligation saved.');
  }, { description: 'Leave an unverified payment or offset blank. An incomplete calculation stays visible as incomplete.' });
}

async function overview() {
  const [totalResult, recentResult] = await Promise.all([
    scoped('funding_totals').order('fiscal_year', { ascending: false }).limit(20),
    scoped('obligation_register').order('created_at', { ascending: false }).limit(6),
  ]);
  const totals = unwrap(totalResult);
  const recent = unwrap(recentResult);
  const metricGroups = totals.map(item => panel(
    el('h2', 'FY ' + item.fiscal_year + ' · ' + item.currency),
    box('panel metrics',
      ...[['Approved', item.approved_total], ['Verified paid', item.recorded_paid], ['Known outstanding', item.known_outstanding]].map(([label, amount]) =>
        box('', el('span', label, 'caption'), el('strong', money(amount, item.currency), 'metric'))),
    ),
    el('p', item.obligation_count + ' obligations · ' + item.pending_review + ' pending review · ' +
      (item.obligation_count - item.complete_count) + ' incomplete calculations', 'caption'),
  ));
  return [
    header('Abandonment assurance', 'Track approved funding, verified contributions and the evidence behind each review.',
      writer() ? button('Add obligation', () => editObligation(), 'primary') : null,
      writer() ? link('Import obligations', route('imports'), 'button') : null),
    ...(metricGroups.length ? metricGroups : [el('p', 'Your workspace is ready. Add an obligation or import an approved funding schedule.', 'empty')]),
    ...(recent.length ? [box('inline', el('h2', 'Recent obligations'), link('Open the funding register', route('funding'))), obligationTable(recent)] : []),
  ];
}

async function funding() {
  const search = (params.get('q') || '').trim().slice(0, 70);
  let query = scoped('obligation_register', '*', { count: 'exact' }).order('created_at', { ascending: false }).order('id');
  if (search) query = query.ilike('reference', '%' + search.replaceAll('%', '\\%').replaceAll('_', '\\_') + '%');
  const { rows, total } = await paginate(query);
  const searchForm = el('form', '', 'actions');
  searchForm.setAttribute('role', 'search');
  const searchButton = el('button', 'Search');
  searchButton.type = 'submit';
  searchForm.append(field({ name: 'q', label: 'Search by reference', type: 'search', value: search, required: false, maxlength: 70 }), searchButton);
  searchForm.addEventListener('submit', event => {
    event.preventDefault();
    location.assign(route('funding', { q: new FormData(searchForm).get('q').trim() }));
  });
  return [
    header('Funding & obligations', 'Review approved funding by asset, period and currency.', writer() ? button('Add obligation', () => editObligation(), 'primary') : null),
    searchForm, obligationTable(rows), paginator('funding', total, { q: search }),
  ];
}

function recordReview(record, statusValue) {
  dialog(statusValue === 'Reviewed' ? 'Record review' : 'Request evidence', [
    { name: 'note', label: 'Review note', type: 'textarea', maxlength: 3000 },
  ], async ({ note }) => {
    if (!note) throw new Error('Enter a review note.');
    unwrap(await supabase.from('obligation_reviews').insert({
      workspace_id: active.id, obligation_id: record.id, status: statusValue, note,
    }));
    await render();
    showStatus('Review history updated.');
  }, { description: 'This records an audit event and leaves the funding amounts as entered.' });
}

const evidenceBucket = 'decomledger-evidence';
const contentTypes = new Map([
  ['pdf','application/pdf'], ['csv','text/csv'], ['xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['png','image/png'], ['jpg','image/jpeg'], ['jpeg','image/jpeg'],
]);

function addEvidence(record) {
  dialog('Add supporting evidence', [
    { name: 'label', label: 'Evidence label', maxlength: 160 },
    { name: 'locator', label: 'Source locator', maxlength: 250, placeholder: 'e.g. Escrow statement, sheet 1, row 15' },
    { name: 'attachment', label: 'Private attachment (optional)', type: 'file', accept: '.pdf,.csv,.xlsx,.png,.jpg,.jpeg', required: false },
  ], async ({ label, locator, attachment }) => {
    if (!label || !locator) throw new Error('Enter a label and source locator.');
    let objectPath = null;
    const file = attachment?.size ? attachment : null;
    if (file) {
      const extension = file.name.split('.').at(-1).toLowerCase();
      const contentType = contentTypes.get(extension);
      if (!contentType || file.size > 10485760) throw new Error('Choose a PDF, CSV, XLSX, PNG, or JPEG up to 10 MB.');
      objectPath = active.id + '/' + user.id + '/' + crypto.randomUUID() + '.' + extension;
      unwrap(await supabase.storage.from(evidenceBucket).upload(objectPath, file, { contentType }));
    }
    const result = await supabase.from('obligation_evidence').insert({
      workspace_id: active.id, obligation_id: record.id, label, locator,
      object_path: objectPath, filename: file ? file.name.slice(0, 255) : null,
    });
    if (result.error) {
      if (objectPath) await supabase.storage.from(evidenceBucket).remove([objectPath]);
      throw result.error;
    }
    await render();
    showStatus('Evidence saved.');
  }, { description: 'Keep evidence in the record it supports. Attachments are accessible only to workspace members.' });
}

async function openEvidence(source) {
  try {
    const blob = unwrap(await supabase.storage.from(evidenceBucket).download(source.object_path));
    downloadFile(source.filename, blob);
  } catch (error) {
    showStatus(readableError(error), true);
  }
}

function ledgerLine(label, amount) {
  const line = el('div', '', 'dl-line');
  line.append(el('dt', label), el('dd', amount, 'amount'));
  return line;
}

async function obligation() {
  if (!uuid.test(identity || '')) return [header('Obligation', 'Choose an obligation from the funding register.'), link('Back to funding', route('funding'))];
  const [recordResult, evidenceResult, reviewsResult, changesResult] = await Promise.all([
    scoped('obligation_register').eq('id', identity).maybeSingle(),
    scoped('obligation_evidence').eq('obligation_id', identity).order('created_at', { ascending: false }).limit(100),
    scoped('obligation_reviews').eq('obligation_id', identity).order('created_at', { ascending: false }).limit(100),
    scoped('obligation_changes').eq('obligation_id', identity).order('created_at', { ascending: false }).limit(100),
  ]);
  const record = unwrap(recordResult);
  if (!record) return [header('Obligation unavailable', 'This obligation is unavailable in the selected workspace.'), link('Back to funding', route('funding'))];
  const evidence = unwrap(evidenceResult), reviews = unwrap(reviewsResult), changes = unwrap(changesResult);

  const ledger = el('dl');
  ledger.append(
    ledgerLine('Approved requirement', money(record.approved_amount, record.currency)),
    ledgerLine('Verified eligible payments', money(record.paid_amount, record.currency)),
    ledgerLine('Verified permitted offsets', money(record.offset_amount, record.currency)),
    ledgerLine('Outstanding position', difference(record)),
  );
  const sources = panel(el('h2','Supporting evidence'),
    evidence.length ? table('Obligation sources', ['Source', 'Locator', 'Attachment'], evidence.map(source => [
      source.label, source.locator, source.object_path ? button('Download', () => openEvidence(source)) : '—',
    ])) : el('p', 'No evidence has been linked to this obligation.', 'muted'),
    writer() ? box('actions', button('Add evidence', () => addEvidence(record))) : null,
  );
  const changesHistory = changes.map(change => {
    const keys = ['reference','asset','partner','fiscal_year','currency','approved_amount','paid_amount','offset_amount'];
    const altered = keys.filter(key => change.before_record[key] !== change.after_record[key]).map(key => key.replaceAll('_', ' '));
    return { date: change.created_at, title: 'Obligation edited', note: altered.join(', ') };
  });
  const events = [...reviews.map(review => ({ date: review.created_at, title: review.status, note: review.note })), ...changesHistory]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const timeline = el('ul', '', 'timeline');
  events.forEach(event => {
    const item = el('li');
    item.append(el('strong', event.title), el('p', dateTime(event.date), 'caption'), el('p', event.note));
    timeline.append(item);
  });
  return [
    link('Back to funding register', route('funding')),
    header(record.reference + ' · ' + record.partner, record.asset + ' · FY ' + record.fiscal_year + ' · ' + record.currency,
      badge(record.review_state), writer() ? button('Edit obligation', () => editObligation(record)) : null),
    box('detail-grid', panel(el('h2', 'Contribution calculation'), ledger), sources),
    panel(el('h2', 'Review and change history'), events.length ? timeline : el('p', 'No reviews or edits have been recorded.', 'muted'),
      writer() ? box('actions', button('Request evidence', () => recordReview(record, 'Awaiting evidence')),
        button('Record review', () => recordReview(record, 'Reviewed'), 'primary')) : null),
  ];
}

function addWell() {
  dialog('Add well record', [
    { name: 'reference', label: 'Well ID', maxlength: 70 },
    { name: 'field', label: 'Field or lease', maxlength: 160 },
    { name: 'lifecycle', label: 'Lifecycle status', options: ['Producing','Suspended','Awaiting abandonment','Abandoned','Unknown'], value:'Unknown' },
  ], async values => {
    const row = unwrap(await supabase.from('wells').insert({ ...values, reference: values.reference.toUpperCase(), workspace_id: active.id }).select('id').single());
    location.assign(route('well', { id: row.id }));
  });
}

async function wells() {
  const { rows, total } = await paginate(scoped('wells', '*', { count: 'exact' }).order('reference').order('id'));
  return [
    header('Well register', 'Review reported well lifecycle and the supporting event record.', writer() ? button('Add well', addWell, 'primary') : null),
    table('Well register', ['Well ID', 'Field or lease', 'Lifecycle'], rows.map(row => [
      link(row.reference, route('well', { id: row.id }), 'record'), row.field, row.lifecycle,
    ])),
    paginator('wells', total),
  ];
}

function addEvent(wellRecord, previous) {
  dialog(previous ? 'Correct well event' : 'Add well event', [
    { name: 'event_date', label: 'Event date', type: 'date', value: previous?.event_date },
    { name: 'description', label: previous ? 'Corrected event and reason' : 'Event description', type: 'textarea', maxlength: 1500, value: previous?.description },
    { name: 'source_locator', label: 'Source locator', maxlength: 250, value: previous?.source_locator },
  ], async values => {
    unwrap(await supabase.from('well_events').insert({ ...values, workspace_id: active.id, well_id: wellRecord.id, correction_of: previous?.id ?? null }));
    await render();
    showStatus('Well event saved.');
  }, { description: previous ? 'The original entry stays in the timeline and the correction is appended.' : undefined });
}

async function well() {
  if (!uuid.test(identity || '')) return [link('Back to well register', route('wells'))];
  const [wellResult, eventResult] = await Promise.all([
    scoped('wells').eq('id', identity).maybeSingle(),
    scoped('well_events').eq('well_id', identity).order('event_date', { ascending: false }).order('created_at', { ascending: false }).limit(100),
  ]);
  const record = unwrap(wellResult);
  if (!record) return [header('Well unavailable', 'Use the register to find wells in the selected workspace.'), link('Back to well register', route('wells'))];
  const events = unwrap(eventResult);
  return [
    link('Back to well register', route('wells')),
    header(record.reference, record.field + ' · ' + record.lifecycle, writer() ? button('Add well event', () => addEvent(record), 'primary') : null),
    table('Lifecycle events', ['Date', 'Event', 'Source locator', 'Action'], events.map(event => [
      event.event_date, el('span', (event.correction_of ? 'Correction · ' : '') + event.description), event.source_locator,
      writer() ? button('Correct event', () => addEvent(record, event)) : '—',
    ])),
  ];
}

function addRecovery() {
  dialog('Add recovery item', [
    { name: 'reference', label: 'Recovery reference', maxlength: 70 },
    { name: 'asset', label: 'Asset or field', maxlength: 160 },
    { name: 'description', label: 'Equipment description', type: 'textarea', maxlength: 500 },
    { name: 'currency', label: 'Currency', options: currencies, value: 'USD' },
    { name: 'estimated_amount', label: 'Estimated net recovery', type: 'number', min: 0, max: '999999999999.99', step: '0.01', required: false },
    { name: 'stage', label: 'Recovery stage', options: ['Estimated', 'Assessed', 'Approved', 'Realized'], value: 'Estimated' },
  ], async values => {
    unwrap(await supabase.from('recovery_items').insert({
      ...values, reference: values.reference.toUpperCase(), workspace_id: active.id, estimated_amount: values.estimated_amount || null,
    }));
    await render();
    showStatus('Recovery item saved.');
  });
}

async function recovery() {
  const { rows, total } = await paginate(scoped('recovery_items', '*', { count: 'exact' }).order('reference').order('id'));
  return [
    header('Asset recovery', 'Keep estimated equipment recovery separate from abandonment funding.', writer() ? button('Add recovery item', addRecovery, 'primary') : null),
    table('Asset recovery', ['Reference', 'Asset', 'Equipment', 'Estimated recovery', 'Stage'], rows.map(record => [
      record.reference, record.asset, record.description, money(record.estimated_amount, record.currency), record.stage,
    ])),
    paginator('recovery', total),
  ];
}

async function imports() {
  const receipts = el('div');
  const updateReceipts = async () => {
    const rows = unwrap(await scoped('import_receipts').order('created_at', { ascending: false }).limit(50));
    receipts.replaceChildren(receiptsTable(rows));
  };
  await updateReceipts();
  return [
    header('Evidence & imports', 'Validate approved funding schedules and keep an import receipt. Evidence files live on their related obligation.'),
    writer() ? importPreview(active.id, updateReceipts) : null,
    el('h2', 'Recent import receipts'), receipts,
  ];
}

async function reports() {
  const totals = unwrap(await scoped('funding_totals').order('fiscal_year', { ascending: false }).limit(100));
  const rows = totals.map(record => [
    record.fiscal_year, record.currency, record.obligation_count, record.complete_count,
    money(record.approved_total, record.currency), money(record.known_outstanding, record.currency),
    button('Download CSV', async () => {
      try {
        const scope = () => scoped('obligation_register').eq('fiscal_year', record.fiscal_year).eq('currency', record.currency).order('reference').order('id');
        const allRows = [];
        const chunk = 200;
        for (let offset = 0;; offset += chunk) {
          const next = unwrap(await scope().range(offset, offset + chunk - 1));
          allRows.push(...next);
          if (next.length < chunk) break;
        }
        downloadCsv('decomledger-funding-' + record.fiscal_year + '-' + record.currency + '.csv',
          ['Reference','Asset','Partner','Fiscal year','Currency','Approved','Paid','Offsets','Outstanding','Review state'],
          allRows.map(item => [
            item.reference, item.asset, item.partner, item.fiscal_year, item.currency, item.approved_amount,
            item.paid_amount, item.offset_amount, item.outstanding, item.review_state,
          ]));
      } catch (error) {
        showStatus(readableError(error), true);
      }
    }),
  ]);
  return [
    header('Reports', 'Export scoped funding records by year and currency. Incomplete amounts stay blank in CSV exports.'),
    table('Funding reports', ['Fiscal year','Currency','Records','Complete','Approved','Known outstanding','Export'], rows),
  ];
}

async function settings() {
  const account = panel(el('h2', 'Account'), el('p', user.email || ''), el('p', 'Workspace role: ' + role, 'caption'));
  const options = panel(el('h2', 'Workspace'), el('p', active.name));
  if (role === 'owner') options.append(box('actions', button('Rename workspace', () => dialog('Rename workspace', [
    { name: 'name', label: 'Workspace name', value: active.name, maxlength: 100 },
  ], async ({ name }) => {
    const change = unwrap(await supabase.from('workspaces').update({ name }).eq('id', active.id).select('name').single());
    active.name = change.name;
    document.getElementById('workspace-select').selectedOptions[0].textContent = active.name;
    await render();
    showStatus('Workspace name saved.');
  }))));
  return [header('Settings', 'Manage your account and workspace preferences.'), account, options];
}

const views = { overview, funding, obligation, wells, well, recovery, imports, reports, settings };

async function render() {
  mount.replaceChildren(...await views[viewName]());
}

async function start() {
  if (!supabase) {
    showStatus('Connect a Supabase project to use live accounts and records.', true);
    mount.append(link('Open the pitch demo', '/demo/overview.html', 'button'));
    return;
  }
  user = await currentUser();
  if (!user) {
    location.replace('/sign-in.html');
    return;
  }
  const [workspacesResult, membershipsResult] = await Promise.all([
    supabase.from('workspaces').select('id,name').order('created_at').order('id'),
    supabase.from('workspace_members').select('workspace_id,role').eq('user_id', user.id),
  ]);
  const workspaces = unwrap(workspacesResult);
  if (workspaces.length === 0) {
    location.replace('/workspace-setup.html');
    return;
  }
  active = workspaces.find(workspace => workspace.id === sessionStorage.getItem('decomledger-active-workspace')) || workspaces[0];
  role = unwrap(membershipsResult).find(member => member.workspace_id === active.id)?.role;
  const scope = document.querySelector('.scope');
  const select = document.getElementById('workspace-select');
  for (const workspace of workspaces) {
    const option = el('option', workspace.name);
    option.value = workspace.id;
    option.selected = workspace.id === active.id;
    select.append(option);
  }
  select.addEventListener('change', () => {
    sessionStorage.setItem('decomledger-active-workspace', select.value);
    location.assign(route('overview'));
  });
  document.getElementById('user-name').textContent = user.user_metadata?.full_name || user.email;
  document.getElementById('sign-out').addEventListener('click', async () => {
    try {
      unwrap(await supabase.auth.signOut({ scope: 'local' }));
      sessionStorage.removeItem('decomledger-active-workspace');
      location.assign('/sign-in.html');
    } catch (error) {
      showStatus(readableError(error), true);
    }
  });
  scope.hidden = false;
  document.querySelector('[data-view="' + (viewName === 'obligation' ? 'funding' : viewName === 'well' ? 'wells' : viewName) + '"]')
    ?.setAttribute('aria-current', 'page');
  await render();
  showStatus();
}

const menu = document.getElementById('menu');
menu.addEventListener('click', () => {
  const isOpen = document.getElementById('navigation').classList.toggle('open');
  menu.setAttribute('aria-expanded', String(isOpen));
});
start().catch(error => showStatus(readableError(error), true));
