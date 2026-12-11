"use strict";

(() => {
  const filename = "demo_field_a01_escrow_fy2026.csv";
  const storageKey = "decomledger-demo-import-v1";
  const steps = ["Choose file", "Map fields", "Validate", "Preview", "Confirm", "Receipt"];
  const columns = [
    { name: "obligation_ref", label: "Obligation ID", sample: records[0].id },
    { name: "partner_name", label: "JV partner", sample: records[0].partner },
    { name: "deposit_amount", label: "Verified eligible contribution", sample: number(records[0].paid) },
    { name: "ccy", label: "Currency code", sample: "USD" },
  ];
  const source = [
    { row: 14, record: records[0], amount: records[0].paid, currency: "USD" },
    { row: 15, record: records[1], amount: records[1].paid, currency: "USD" },
    { row: 16, record: records[0], amount: records[0].paid, currency: "USD", issue: "Duplicate candidate" },
    { row: 17, record: records[1], amount: 150000000, currency: "NGN", issue: "Currency mismatch" },
  ];

  function showSteps(current) {
    $("[data-import-steps]").replaceChildren(...steps.map((label, index) => {
      const step = index + 1;
      const item = el("li", "", "import-step");
      const marker = el("span", step < current ? "✓" : String(step), "import-step-marker");
      marker.setAttribute("aria-hidden", "true");
      item.dataset.state = step < current ? "complete" : step === current ? "current" : "upcoming";
      if (step === current) item.setAttribute("aria-current", "step");
      item.append(marker, el("span", label));
      return item;
    }));
  }

  function focusHeading(selector) {
    const heading = $(selector);
    heading.tabIndex = -1;
    heading.focus();
  }

  function demoCsv(name, rows) {
    csvDownload(name, rows.map(row => row.map(value =>
      typeof value === "string" && /^\s*[=+\-@]/.test(value) ? "'" + value : value,
    )));
  }

  function mapping() {
    const fileSection = $("#choose-import-file");
    const selected = $("#selected-import-file");
    const mapSection = $("#map-import-fields");
    const form = $("#import-mapping-form");
    const error = $("#import-mapping-error");
    $("#import-filename").textContent = filename;
    $("#selected-csv-rows").replaceChildren(...source.map(item => {
      const row = el("tr");
      const reference = el("th", String(item.row), "font-technical text-technical-id font-medium");
      reference.scope = "row";
      row.append(reference, el("td", item.record.id), el("td", item.record.partner),
        el("td", number(item.amount), "tabular-nums"), el("td", item.currency));
      return row;
    }));
    $("#import-field-rows").replaceChildren(...columns.map(column => {
      const row = el("tr");
      const field = el("select", "", "control max-w-full");
      field.name = column.name;
      field.setAttribute("aria-label", "Map " + column.name);
      field.append(el("option", "Select a field"));
      field.options[0].value = "";
      for (const choice of columns) {
        const option = el("option", choice.label + " (required)");
        option.value = choice.name;
        field.append(option);
      }
      field.value = column.name;
      const cell = el("td");
      cell.append(field);
      row.append(el("td", column.name, "font-technical text-technical-id"), el("td", column.sample), cell);
      return row;
    }));

    $("#use-demo-csv").onclick = () => {
      selected.hidden = false;
      focusHeading("#selected-file-heading");
    };
    $("#continue-to-mapping").onclick = () => {
      fileSection.hidden = true;
      mapSection.hidden = false;
      showSteps(2);
      focusHeading("#import-mapping-heading");
    };
    $("#back-to-file").onclick = () => {
      mapSection.hidden = true;
      fileSection.hidden = false;
      showSteps(1);
      focusHeading("#choose-file-heading");
    };
    $("#download-demo-csv").onclick = () => demoCsv(filename, [
      ["source_row", ...columns.map(column => column.name)],
      ...source.map(row => [row.row, row.record.id, row.record.partner, row.amount, row.currency]),
    ]);
    form.onchange = () => { error.hidden = true; };
    form.onsubmit = event => {
      event.preventDefault();
      const mapped = new FormData(form);
      const mismatch = columns.find(column => mapped.get(column.name) !== column.name);
      if (mismatch) {
        error.textContent = "Map " + mismatch.name + " to " + mismatch.label + " for the sample CSV.";
        error.hidden = false;
        form.elements.namedItem(mismatch.name).focus();
        return;
      }
      sessionStorage.setItem(storageKey, JSON.stringify({ step: 3, decisions: {}, confirmedAt: null }));
      location.href = url("imports");
    };
    showSteps(1);
  }

  function importWorkspace() {
    const state = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (!state) {
      location.replace(url("import-mapping"));
      return;
    }
    const details = row => state.decisions[row.row];
    const status = row => details(row)?.outcome || (row.issue ? "pending" : "ready");
    const description = row => details(row)?.note || (row.issue ? "Awaiting a resolution" : "Ready to import");
    const counts = outcome => source.filter(row => status(row) === outcome).length;
    const advance = $("#import-continue");
    const back = $("#import-back");

    function decide(row, choice) {
      if (choice) state.decisions[row.row] = choice;
      else delete state.decisions[row.row];
      render();
      queueMicrotask(() => focusHeading("#resolve-row-" + row.row));
    }

    function exclude(row) {
      const duplicate = row.row === 16;
      showDialog(duplicate ? "Exclude duplicate · row 16" : "Exclude incompatible currency · row 17",
        duplicate ? "This row matches the obligation, currency, and amount on row 14." :
          "The receipt keeps 150,000,000 NGN and your reason for excluding it.",
        [{ label: "Exclusion reason", name: "reason" }], "Exclude row", ({ reason }) => {
          decide(row, { outcome: "excluded", note: reason });
        });
    }

    function correct(row) {
      showDialog("Resolve currency mismatch · row 17",
        "The original amount is 150,000,000 NGN. Enter an independently verified USD amount and its source reference.",
        [{ label: "Verified amount (USD)", name: "amount", type: "number" },
         { label: "USD source reference", name: "reference" }],
        "Validate correction", ({ amount, reference }) => {
          const usd = Number(amount);
          if (!Number.isFinite(usd) || usd <= 0) return "Enter a positive USD amount.";
          if (reference.length < 3) return "Enter a source reference for the verified USD amount.";
          if (usd === records[1].paid) return "This amount matches row 15. Exclude the row if it is a duplicate.";
          decide(row, { outcome: "ready", usd, note: "USD source: " + reference });
        });
    }

    function decisionCard(row) {
      const card = el("article", "", "grid gap-space-2 border border-border rounded-panel p-space-4 min-w-0");
      const title = el("h3", "Row " + row.row + " · " + row.issue, "font-subheading text-subheading text-ink");
      title.id = "resolve-row-" + row.row;
      const actions = el("div", "", "import-actions");
      const addAction = (label, onClick, accessibleLabel) => {
        const action = el("button", label, "control");
        action.type = "button";
        if (accessibleLabel) action.setAttribute("aria-label", accessibleLabel);
        action.onclick = onClick;
        actions.append(action);
      };
      const resolved = details(row);
      const note = resolved ?
        (resolved.outcome === "excluded" ? "Excluded · " : number(resolved.usd) + " USD · ") + resolved.note :
        row.row === 16 ? "Matches row 14 for the same obligation and amount." : "The recorded 150,000,000 NGN differs from this USD workspace currency.";
      if (resolved) {
        addAction("Change decision", () => decide(row, null), "Change decision for row " + row.row);
      } else if (row.row === 16) {
        addAction("Exclude duplicate", () => exclude(row));
      } else {
        addAction("Resolve currency mismatch", () => correct(row));
        addAction("Exclude row", () => exclude(row));
      }
      card.append(title, el("p", note, "import-note font-table text-table text-secondary"), actions);
      return card;
    }

    function rowPreview(row) {
      const node = el("tr");
      const outcome = status(row);
      const resolved = details(row);
      const label = outcome === "pending" ? row.issue : outcome === "excluded" ? "Excluded" :
        state.step === 6 ? "Imported" : resolved ? "Corrected USD" : "Ready to import";
      const pendingStyle = row.currency === "USD" ? "status-open" : "status-invalid";
      const style = outcome === "pending" ? pendingStyle : outcome === "excluded" ? "status-removed" : "status-valid";
      const badge = el("td");
      badge.append(el("span", label, "status-pill " + style));
      const resolution = resolved?.usd === undefined ? description(row) :
        "Verified " + number(resolved.usd) + " USD · " + resolved.note;
      const heading = el("th", "Row " + row.row, "font-technical text-technical-id font-medium");
      heading.scope = "row";
      node.append(heading, el("td", row.record.id), el("td", row.record.partner),
        el("td", number(row.amount) + " " + row.currency, "tabular-nums"), badge,
        el("td", resolution, "import-note text-secondary"));
      return node;
    }

    function receiptId() {
      return "DEMO-IMP-" + Date.parse(state.confirmedAt).toString(36).toUpperCase();
    }

    function render() {
      const { step } = state;
      const ready = counts("ready"), excluded = counts("excluded"), pending = counts("pending");
      const confirmed = step === 6;
      showSteps(step);
      sessionStorage.setItem(storageKey, JSON.stringify(state));

      $("#import-validation").hidden = step !== 3;
      $(".import-notice").dataset.blocked = String(pending > 0);
      $("#import-validation-heading").textContent = pending
        ? pending + (pending === 1 ? " row requires" : " rows require") + " action before confirmation"
        : "Validation complete";
      $("#import-validation-detail").textContent = filename + " · " + source.length + " source rows";
      $("#import-decisions").replaceChildren(...source.filter(row => row.issue).map(decisionCard));
      $("#import-rows").replaceChildren(...source.map(rowPreview));
      $("#import-rows-heading").textContent = confirmed ? "Row decisions" : step === 3 ? "Row-level validation preview" : "Import preview";
      const strong = value => el("strong", String(value));
      $("#import-row-counts").replaceChildren(strong(ready), confirmed ? " imported · " : " ready · ",
        strong(excluded), " excluded · ", strong(pending), " unresolved");

      $("#import-next").hidden = confirmed;
      const next = {
        3: ["Review validation", "Resolve each flagged row to unlock the import preview.", "Continue to preview"],
        4: ["Preview import", ready + " rows are ready and " + excluded + " will be excluded. Review the original amounts and decisions above.", "Continue to confirmation"],
        5: ["Confirm demo import", "The receipt will record each imported or excluded row, including reference details and reasons.", "Confirm demo import (" + ready + " rows)"],
      }[step];
      if (next) {
        const [title, detail, label] = next;
        $("#import-next-heading").textContent = title;
        $("#import-next-detail").textContent = detail;
        advance.textContent = label;
        advance.disabled = pending > 0;
        back.hidden = step === 3;
        back.textContent = step === 5 ? "Back to preview" : "Back to validation";
      }

      $("#import-receipt").hidden = !confirmed;
      if (confirmed) {
        $("#receipt-detail").textContent = receiptId() + " · " + filename + " · " +
          new Date(state.confirmedAt).toLocaleString("en-GB", { timeZoneName: "short" });
        $("#receipt-counts").replaceChildren(...[
          ["Source rows", source.length], ["Imported", ready], ["Excluded", excluded], ["Failed", pending],
        ].map(([label, value]) => {
          const metric = el("div", "", "border border-border rounded-panel p-space-3");
          metric.append(el("dt", label, "text-metadata text-muted"), el("dd", String(value), "text-section-title text-ink"));
          return metric;
        }));
      }
    }

    advance.onclick = () => {
      if (counts("pending") || state.step >= 6) return;
      state.step += 1;
      if (state.step === 6) state.confirmedAt = new Date().toISOString();
      render();
      focusHeading(state.step === 6 ? "#receipt-heading" : state.step === 4 ? "#import-rows-heading" : "#import-next-heading");
    };
    back.onclick = () => {
      if (state.step !== 4 && state.step !== 5) return;
      state.step -= 1;
      render();
      focusHeading(state.step === 3 ? "#import-validation-heading" : "#import-rows-heading");
    };
    $("#download-import-errors").onclick = () => demoCsv("DEMO-validation-errors.csv", [
      ["Source row", "Obligation", "Source amount", "Currency", "Issue", "Decision", "Reason or source"],
      ...source.filter(row => row.issue).map(row =>
        [row.row, row.record.id, row.amount, row.currency, row.issue, status(row), description(row)]),
    ]);
    $("#download-import-receipt").onclick = () => {
      if (state.step !== 6) return;
      demoCsv(receiptId() + ".csv", [
        ["Receipt", "Source file", "Confirmed at", "Source rows", "Imported", "Excluded"],
        [receiptId(), filename, state.confirmedAt, source.length, counts("ready"), counts("excluded")],
        [],
        ["Source row", "Obligation", "Original amount", "Original currency", "Result", "Imported USD", "Reason or source"],
        ...source.map(row => [row.row, row.record.id, row.amount, row.currency,
          status(row) === "ready" ? "Imported" : "Excluded",
          status(row) === "ready" ? details(row)?.usd ?? row.amount : "", description(row)]),
      ]);
    };
    render();
  }

  if (screen === "import-mapping") mapping();
  if (screen === "imports") importWorkspace();
})();
