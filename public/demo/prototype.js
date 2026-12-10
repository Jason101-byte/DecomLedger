"use strict";

const screen = document.body.dataset.screen;
const query = new URLSearchParams(location.search);
const records = [
  { id: "DL-001", partner: "Partner A", required: 800000, paid: 600000, schedule: 8, escrow: 14 },
  { id: "DL-002", partner: "Partner B", required: 700000, paid: 500000, schedule: 9, escrow: 15 },
];
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format;
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format;
const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const onPhone = () => matchMedia("(max-width: 767px)").matches;
const byId = id => records.find(record => record.id === id);
const difference = record => record.required - record.paid;
const url = (page, params = {}) => {
  const values = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== "" && value != null));
  return page + ".html" + (values.size ? "?" + values : "");
};
const write = (selector, value, root) => { const node = $(selector, root); if (node) node.textContent = value; };
const normalized = element => element.textContent.trim().replace(/\s+/g, " ");
const button = label => all("button").find(node => normalized(node) === label);
const el = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const demoReviews = JSON.parse(sessionStorage.getItem("decomledger-reviews") || "{}");
const reviewFor = id => demoReviews[id]?.at(-1);
const reviewState = id => reviewFor(id)?.state || "Needs review";
function saveReview(id, state, note) {
  (demoReviews[id] ??= []).push({ state, note, time: new Date().toISOString() });
  sessionStorage.setItem("decomledger-reviews", JSON.stringify(demoReviews));
}
function csvDownload(filename, rows) {
  const content = rows.map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(",")).join("\r\n");
  const href = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const link = el("a");
  link.href = href;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
function downloadReport(scope = records) {
  csvDownload("DEMO-decomledger-funding.csv", [
    ["Demo workspace", "FY 2026", "USD"],
    ["Obligation", "Partner", "Approved USD", "Verified paid USD", "Verified offsets USD", "Outstanding USD", "Review state"],
    ...scope.map(record => [record.id, record.partner, record.required, record.paid, 0, difference(record), reviewState(record.id)]),
  ]);
}
function go(label, target) {
  button(label)?.addEventListener("click", () => { location.href = target; });
}

function wireMenu(toggle, nav) {
  const setOpen = open => {
    nav.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
  };
  toggle.setAttribute("aria-controls", nav.id);
  setOpen(false);
  toggle.addEventListener("click", () => setOpen(nav.hidden));
  for (const control of [toggle, nav]) {
    control.addEventListener("keydown", event => {
      if (event.key === "Escape" && !nav.hidden) {
        event.preventDefault();
        setOpen(false);
        toggle.focus();
      }
    });
  }
}

function setupShell() {
  const rail = $("aside:has(nav[aria-label='Primary navigation'])");
  if (rail) {
    rail.classList.add("site-rail");
    const oldMark = $("svg", rail);
    if (oldMark) {
      const brandBar = oldMark.parentElement;
      const brand = el("a", "", brandBar.className);
      const mark = el("img", "", "w-6 h-6 shrink-0");
      mark.src = "decomledger-mark.svg";
      mark.alt = "";
      brand.href = "index.html";
      brand.setAttribute("aria-label", "DecomLedger home");
      oldMark.replaceWith(mark);
      brand.append(...brandBar.childNodes);
      brandBar.replaceWith(brand);
    }
    const links = all("a[href$='.html']", rail);
    const top = el("div", "", "mobile-menu mobile-menu-bar");
    const brand = el("strong", "DecomLedger");
    const toggle = el("button", "", "menu-toggle");
    const icon = el("span", "", "menu-icon");
    toggle.type = "button";
    icon.setAttribute("aria-hidden", "true");
    toggle.append(icon);
    const nav = el("nav", "", "mobile-nav");
    nav.id = "mobile-navigation";
    nav.setAttribute("aria-label", "Mobile navigation");
    for (const source of links) {
      const link = el("a", source.getAttribute("aria-label") || normalized(source));
      link.href = source.getAttribute("href");
      if (source.getAttribute("aria-current") === "page") link.setAttribute("aria-current", "page");
      nav.append(link);
    }
    top.append(brand, toggle);
    rail.parentElement.before(top, nav);
    wireMenu(toggle, nav);
    const scope = $("header.h-context-height");
    scope?.classList.add("scope-bar");
    const userControl = $("header button:has([data-lucide='chevron-down'])");
    if (userControl) {
      const identity = el("span", normalized(userControl), userControl.className);
      userControl.replaceWith(identity);
    }
  }
  document.querySelectorAll("main > div:first-child button").forEach(node => node.parentElement.classList.add("screen-actions"));
  for (const region of all("[role='region']:has(table)")) region.tabIndex = 0;
  go("Import records", "import-mapping.html");
  button("Export report")?.addEventListener("click", () => downloadReport());
  button("Export draft report")?.addEventListener("click", () => downloadReport());
  go("Correct event", "well-correction.html");
}

function setupOverview() {
  for (const node of all("main a")) {
    const text = normalized(node);
    const row = node.closest("tr");
    const record = byId(text.match(/DL-00[12]/)?.[0]) ||
      records.find(value => (row ? normalized(row) : text).includes(value.partner));
    if (record) node.href = url(onPhone() || screen === "overview-mobile" ? "obligation" : "funding", { obligation: record.id });
  }
  for (const record of records) {
    for (const row of all("tbody tr")) {
      if (normalized(row).includes(record.partner)) write("[role='status'] span", reviewState(record.id), row);
    }
  }
  const menu = $("header .menu-toggle");
  if (menu) {
    const nav = el("nav", "", "mobile-nav");
    nav.id = "mobile-overview-navigation";
    nav.setAttribute("aria-label", "Mobile navigation");
    for (const [label, page] of [["Overview", "overview"], ["Funding & obligations", "funding"], ["Well register", "wells"], ["Evidence & imports", "imports"], ["Reports", "reports"]]) {
      const link = el("a", label);
      link.href = url(page);
      if (page === "overview") link.setAttribute("aria-current", "page");
      nav.append(link);
    }
    $("header").after(nav);
    wireMenu(menu, nav);
  }
}

function showDialog(title, detail, fields, action, apply) {
  const dialog = el("dialog");
  const form = el("form");
  const heading = el("h2", title);
  heading.id = "active-dialog-title";
  dialog.setAttribute("aria-labelledby", heading.id);
  form.append(heading, el("p", detail, "prototype-note"));
  for (const field of fields) {
    const label = el("label", field.label);
    const input = el(field.multiline ? "textarea" : "input");
    input.name = field.name;
    input.required = true;
    if (!field.multiline) input.type = field.type || "text";
    if (field.type === "number") { input.min = "0.01"; input.step = "0.01"; }
    label.append(input);
    form.append(label);
  }
  const error = el("p", "", "form-error");
  error.setAttribute("role", "alert");
  const actions = el("div", "", "actions");
  const cancel = el("button", "Cancel", "control"); cancel.type = "button";
  cancel.addEventListener("click", () => dialog.close());
  const confirm = el("button", action, "control primary-control"); confirm.type = "submit";
  actions.append(cancel, confirm);
  form.append(error, actions);
  dialog.append(form);
  document.body.append(dialog);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(form)].map(([name, value]) => [name, value.trim()]));
    if (Object.values(values).some(value => !value)) { error.textContent = "Complete all fields before continuing."; return; }
    const failure = apply(values);
    if (failure) error.textContent = failure;
    else dialog.close();
  });
  dialog.addEventListener("close", () => dialog.remove());
  dialog.showModal();
}

function setupRecordView(container, record, scope, refresh) {
  const mobile = screen === "obligation";
  const heading = mobile ? "#mobile-title" : "#inspector-title";
  write(heading, "Demo Field A-01 / " + record.partner, container);
  const recordTag = all('[data-design-text-token="technical-id"]', container).find(node => normalized(node).startsWith("Obligation "));
  if (recordTag) recordTag.textContent = "Obligation " + record.id;
  write(mobile ? "header .font-technical" : '[role="status"] span', mobile ? record.id : reviewState(record.id), mobile ? document : container);
  if (mobile) write('[role="status"] span', reviewState(record.id), container);
  const calc = $(mobile ? '[aria-labelledby="mobile-calc-heading"]' : '[aria-labelledby="calc-heading"]', container);
  all(".tabular-nums", calc).forEach((node, index) => { node.textContent = money([record.required, record.paid, 0, difference(record)][index]); });
  const evidence = $(mobile ? '[aria-labelledby="mobile-evidence-heading"]' : '[aria-labelledby="evidence-heading"]', container);
  ["schedule", "escrow", "offset"].forEach((kind, index) => {
    const row = all("li", evidence)[index];
    const sub = all('[data-design-text-token="metadata"]', row)[0];
    sub.textContent = index === 2 ? "Confirmed none • FY 2026" : "Sheet 1, row " + record[kind] + " • 09 Dec 2026";
    const open = $("button", row);
    open.setAttribute("aria-label", "Open " + normalized($("div > span", row)));
    open.onclick = () => {
      location.href = url("evidence", { ...scope(), obligation: record.id, kind, back: mobile ? "obligation" : "funding", scroll: Math.round(scrollY) });
    };
  });
  const history = $(mobile ? '[aria-labelledby="mobile-history-heading"]' : '[aria-labelledby="history-heading"]', container);
  let list = $("ul", history);
  if (!list) {
    all("div", history).forEach(node => node.remove());
    list = el("ul", "", "flex flex-col gap-space-2 font-metadata text-metadata");
    history.append(list);
  }
  const dates = [
    ["Matched escrow deposit (" + money(record.paid) + ") • System", "09 Dec, 09:42 WAT", "2026-12-09T09:42:00+01:00"],
    ["Imported approved schedule (" + money(record.required) + ") • A. Okafor", "09 Dec, 09:15 WAT", "2026-12-09T09:15:00+01:00"],
  ];
  const recent = [...(demoReviews[record.id] || [])].reverse().map(item => [
    item.state + " • A. Okafor — " + item.note,
    new Date(item.time).toLocaleString("en-GB", { timeZone: "Africa/Lagos" }) + " WAT",
    item.time,
  ]);
  list.replaceChildren(...[...recent, ...dates].map(([label, date, timestamp]) => {
    const item = el("li", "", "flex items-start justify-between gap-space-3");
    const time = el("time", date, "entry-date text-muted shrink-0 tabular-nums");
    time.dateTime = timestamp;
    item.append(el("span", label, "entry-description text-secondary"), time);
    return item;
  }));
  for (const [label, state] of [["Record review", "Reviewed"], ["Request evidence", "Awaiting evidence"]]) {
    button(label).onclick = () => {
      showDialog(label + " · " + record.id, state === "Reviewed"
        ? "Record your conclusion for this demo obligation. The outstanding amount remains " + money(difference(record)) + "."
        : "Record the missing source on this demo obligation. This creates a local review entry.", [
        { label: state === "Reviewed" ? "Review note" : "Evidence needed", name: "note", multiline: true },
      ], state === "Reviewed" ? "Save review" : "Save request", ({ note }) => {
        saveReview(record.id, state, note);
        refresh();
      });
    };
  }
}

function restoreScroll() {
  const position = Number(query.get("scroll"));
  if (position > 0) requestAnimationFrame(() => scrollTo(0, position));
}

function setupFunding() {
  const panel = $('[aria-labelledby="inspector-title"]');
  let active = byId(query.get("obligation"));
  const rows = all("tbody tr");
  const search = $("input[type=search]");
  const filterBar = $('[aria-label="Review state views"]');
  const filters = ["All", "Needs review", "Awaiting evidence", "Reviewed"];
  const tabs = all("button", filterBar);
  const rowCount = $("#funding-row-count");
  const filteredTotals = $("#funding-filtered-totals");
  const emphasis = value => el("strong", String(value));
  const selectedStatus = query.get("status");
  let state = filters.includes(selectedStatus) ? selectedStatus : "All";
  search.value = query.get("q") || "";
  const scope = () => ({ q: search.value, status: state === "All" ? "" : state });
  const route = record => url("funding", { ...scope(), obligation: record?.id });
  rows.forEach((row, index) => {
    const record = records[index];
    const id = $("td:nth-child(2)", row);
    const link = el("a", record.id, "font-semibold text-primary underline-offset-2 hover:underline");
    id.replaceChildren(link);
    const box = $("input", row);
    box.checked = false;
    box.addEventListener("change", refresh);
    link.addEventListener("click", event => {
      if (onPhone() || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      open(record);
    });
    row.addEventListener("click", event => {
      if (event.target.closest("a, button, input")) return;
      if (onPhone()) location.href = url("obligation", { ...scope(), obligation: record.id });
      else open(record);
    });
  });
  function open(record) {
    active = record;
    refresh();
    $("#inspector-title").tabIndex = -1;
    $("#inspector-title").focus({ preventScroll: true });
    if (innerWidth < 1350) panel.scrollIntoView({ block: "start" });
  }
  $("button[aria-label='Close inspector']").onclick = () => {
    const old = active;
    active = undefined;
    refresh();
    if (old) $("td a", rows[records.indexOf(old)])?.focus();
  };
  for (const control of all('button[aria-label^="Remove "]')) control.remove();
  const selectAll = $('input[aria-label="Select all obligations"]');
  selectAll.addEventListener("change", () => {
    rows.filter(row => !row.hidden).forEach(row => { $("input", row).checked = selectAll.checked; });
    refresh();
  });
  function visible(record) {
    return (state === "All" || state === reviewState(record.id)) &&
      (record.id + " " + record.partner).toLowerCase().includes(search.value.trim().toLowerCase());
  }
  function refresh() {
    const shown = records.filter(visible);
    tabs.forEach((tab, index) => {
      const name = filters[index];
      tab.setAttribute("aria-pressed", String(state === name));
      tab.textContent = name + " (" + records.filter(record => name === "All" || reviewState(record.id) === name).length + ")";
    });
    rows.forEach((row, index) => {
      const record = records[index];
      row.hidden = !shown.includes(record);
      row.removeAttribute("aria-selected");
      row.classList.toggle("bg-primary-soft", active === record);
      row.classList.toggle("border-l-2", active === record);
      row.classList.toggle("border-l-primary", active === record);
      const link = $("a", row);
      if (active === record) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
      link.href = onPhone() ? url("obligation", { ...scope(), obligation: record.id }) : route(record);
      write('[role="status"] span', reviewState(record.id), row);
    });
    const selected = rows.filter(row => !row.hidden && $("input", row).checked);
    selectAll.checked = !!shown.length && selected.length === shown.length;
    selectAll.indeterminate = selected.length > 0 && selected.length < shown.length;
    const totals = (field) => shown.reduce((sum, record) => sum + field(record), 0);
    if (shown.length) {
      rowCount.replaceChildren(
        "Showing ", emphasis(shown.length), " of ", emphasis(records.length),
        " obligations · ", emphasis(selected.length), " selected",
      );
    } else {
      rowCount.textContent = "No obligations match these filters.";
    }
    filteredTotals.replaceChildren(
      "Filtered totals: ", emphasis(money(totals(r => r.required))), " required · ",
      emphasis(money(totals(r => r.paid))), " paid · ",
      emphasis(money(totals(difference))), " outstanding",
    );
    button("Export selection").disabled = !selected.length;
    panel.hidden = !active;
    if (active) setupRecordView(panel, active, scope, refresh);
    history.replaceState(null, "", route(active) + location.hash);
  }
  tabs.forEach((tab, index) => tab.addEventListener("click", () => { state = filters[index]; refresh(); }));
  search.addEventListener("input", refresh);
  button("Export selection").onclick = () => downloadReport(records.filter((record, index) => !rows[index].hidden && $("input", rows[index]).checked));
  addEventListener("resize", refresh);
  refresh();
  if (active && onPhone()) location.replace(url("obligation", { ...scope(), obligation: active.id }));
  restoreScroll();
}

function setupMobileRecord() {
  const record = byId(query.get("obligation")) || records[0];
  const scope = () => ({ q: query.get("q"), status: query.get("status") });
  const back = $("header a");
  back.href = url("funding", scope());
  const refresh = () => setupRecordView(document.body, record, scope, refresh);
  refresh();
  restoreScroll();
}

function setupEvidence() {
  const record = byId(query.get("obligation")) || records[0];
  const kind = ["schedule", "escrow", "offset"].includes(query.get("kind")) ? query.get("kind") : "schedule";
  const files = {
    schedule: ["Approved schedule", "SRC-SCH-2026-01", "approved-schedule", "Required (USD)", "required"],
    escrow: ["Escrow statement", "SRC-ESC-2026-01", "escrow-statement", "Eligible paid (USD)", "paid"],
    offset: ["Verified offsets register", "SRC-OFF-2026-01", "verified-offsets", "Verified offsets (USD)", "offset"],
  };
  const [label, identity, slug, amountColumn, field] = files[kind];
  const locator = item => kind === "offset" ? (item.id === "DL-001" ? 3 : 4) : item[kind];
  const value = item => kind === "offset" ? 0 : item[field];
  const csvRows = records.map(item => [locator(item), item.id, "Demo Field A-01", item.partner, value(item), "FY 2026"]);
  const fields = ["Sheet 1 row", "Obligation", "Field", "Partner", amountColumn, "Period"];
  write("h1", label + " (DEMO)");
  write("#sheet-heading", "Sheet 1 · Row " + locator(record) + " · " + record.id);
  const metadata = all('section[aria-label="Source document metadata"] > div > span:nth-child(2)');
  [identity, "DEMO-" + slug + ".csv", "09 Dec 2026, 09:15 WAT", record.id].forEach((text, i) => { metadata[i].textContent = text; });
  write("thead th:nth-child(5)", amountColumn);
  all("tbody tr").forEach((row, index) => {
    const item = records[index];
    const values = [...csvRows[index]]; values[0] = "Row " + values[0]; values[4] = money(value(item));
    all("td", row).forEach((cell, i) => { cell.textContent = values[i]; });
    row.classList.toggle("bg-primary-soft", item === record);
    row.classList.toggle("border-l-2", item === record);
    row.classList.toggle("border-l-primary", item === record);
    row.removeAttribute("aria-selected");
    if (item === record) row.setAttribute("aria-current", "true");
  });
  $("main a").href = url(query.get("back") === "obligation" ? "obligation" : "funding", {
    obligation: record.id, q: query.get("q"), status: query.get("status"), scroll: query.get("scroll"),
  });
  button("Download DEMO file")?.addEventListener("click", () => csvDownload("DEMO-" + slug + ".csv", [fields, ...csvRows]));
}

function setupImports() {
  const rows = all("tbody tr");
  const submit = $('[data-component-id="button-primary-disabled"]');
  const notice = $("main > div[role='status']");
  const summary = $("#preview-heading").nextElementSibling;
  const entries = [
    { resolution: "ready" }, { resolution: "ready" },
    { resolution: "pending", issue: "Duplicate candidate" },
    { resolution: "pending", issue: "Currency mismatch", amount: 150000000, currency: "NGN" },
  ];
  let receipt = false;
  function render() {
    const count = state => entries.filter(item => item.resolution === state).length;
    const ready = count("ready"), excluded = count("excluded"), pending = count("pending");
    submit.disabled = receipt || pending > 0;
    submit.className = "control primary-control";
    submit.textContent = receipt ? "Import confirmed" : "Confirm demo import (" + ready + " rows)";
    write('[data-design-text-token="subheading"]', receipt ? "Demo import receipt"
      : pending ? pending + (pending === 1 ? " row requires action" : " rows require action") + " before confirmation"
      : "Validation complete", notice);
    write('[data-design-text-token="table"]', receipt
      ? ready + " imported · " + excluded + " excluded · 0 failed in this demo. Ledger balances are separate."
      : "Escrow import · 4 source rows · Original amounts are retained in the demo fixture.", notice);
    summary.textContent = ready + " ready · " + excluded + " excluded · " + pending + " unresolved";
    entries.forEach((item, index) => {
      if (index < 2) return;
      const cells = all("td", rows[index]);
      if (item.correctedAmount !== undefined) {
        cells[3].textContent = number(item.correctedAmount);
        cells[4].textContent = "USD";
        cells[4].classList.remove("text-danger");
      }
      const resolved = item.resolution !== "pending";
      if (resolved) {
        const style = item.resolution === "excluded" ? "status-removed" : "status-valid";
        cells[5].replaceChildren(el("span", item.resolution === "excluded" ? "Excluded" : "Validated USD", "status-pill " + style));
        cells[6].replaceChildren(el("span", item.reference, "prototype-note"));
      }
    });
  }
  button("Exclude duplicate").onclick = () => showDialog("Exclude duplicate · row 16", "Row 16 matches the amount, currency, and obligation on row 14.", [
    { label: "Exclusion reason", name: "reason" },
  ], "Exclude row", ({ reason }) => {
    entries[2] = { resolution: "excluded", reference: "Duplicate of row 14 · " + reason };
    render();
  });
  const correction = button("Correct row");
  correction.textContent = "Resolve currency mismatch";
  correction.onclick = () => showDialog("Resolve currency mismatch · row 17", "The source shows 150,000,000 NGN. Enter an independently verified USD amount and its source reference. This demo does not convert currencies.", [
    { label: "Verified amount (USD)", name: "amount", type: "number" },
    { label: "USD source reference", name: "reference" },
  ], "Validate correction", ({ amount, reference }) => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) return "Enter a positive USD amount.";
    if (reference.length < 3) return "Enter a source reference for the verified USD amount.";
    if (value === 500000) return "This amount matches row 15. Exclude this row if the source confirms a duplicate.";
    entries[3] = { resolution: "ready", correctedAmount: value, reference: "USD source: " + reference + " · Original: 150,000,000 NGN" };
    render();
  });
  const exclusion = el("button", "Exclude row", "control");
  exclusion.type = "button";
  correction.parentElement.append(" ", exclusion);
  exclusion.onclick = () => showDialog("Exclude incompatible currency · row 17", "The original NGN row will remain in the source file and its exclusion will be recorded in the demo receipt.", [
    { label: "Exclusion reason", name: "reason" },
  ], "Exclude row", ({ reason }) => {
    entries[3] = { resolution: "excluded", reference: reason + " · Original: 150,000,000 NGN" };
    render();
  });
  submit.addEventListener("click", () => {
    if (entries.some(item => item.resolution === "pending")) return;
    receipt = true;
    render();
  });
  button("Download errors (CSV)").onclick = () => csvDownload("DEMO-validation-errors.csv", [
    ["Source row", "Obligation", "Original amount", "Currency", "Issue", "Resolution"],
    [16, "DL-001", 600000, "USD", "Duplicate candidate", entries[2].resolution],
    [17, "DL-002", 150000000, "NGN", "Currency mismatch", entries[3].resolution],
  ]);
  render();
}

setupShell();
if (["index", "overview-mobile"].includes(screen)) setupOverview();
if (screen === "funding") setupFunding();
if (screen === "obligation") setupMobileRecord();
if (screen === "evidence") setupEvidence();
if (screen === "imports") setupImports();
window.lucide?.createIcons();
