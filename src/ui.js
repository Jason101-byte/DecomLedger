import { readableError } from './client.js';

export function el(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== '') node.textContent = text;
  return node;
}

export function link(label, href, className = '') {
  const node = el('a', label, className);
  node.href = href;
  return node;
}

export function button(label, action, className = '') {
  const node = el('button', label, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

export function box(className, ...children) {
  const node = el('div', '', className);
  node.append(...children.filter(Boolean));
  return node;
}

export const panel = (...children) => box('panel', ...children);

export function table(label, columns, rows) {
  if (rows.length === 0) return el('p', 'No records to display.', 'empty');

  const region = el('div', '', 'table-region');
  region.setAttribute('role', 'region');
  region.setAttribute('aria-label', label);
  region.tabIndex = 0;
  const grid = el('table');
  const headers = el('tr');
  columns.forEach(column => {
    const cell = el('th', column);
    cell.scope = 'col';
    headers.append(cell);
  });
  grid.createTHead().append(headers);
  const body = grid.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const part of row) {
      const cell = tr.insertCell();
      if (part instanceof Node) cell.append(part);
      else cell.textContent = part ?? '—';
    }
  }
  region.append(grid);
  return region;
}

export function field(spec) {
  const { name, label, type = 'text', value = '', options, required = true, ...props } = spec;
  const wrapper = el('label', label, 'form-field');
  const input = el(options ? 'select' : type === 'textarea' ? 'textarea' : 'input');
  if (input.tagName === 'INPUT') input.type = type;
  if (options) {
    for (const option of options) {
      const item = el('option', option);
      item.value = option;
      input.append(item);
    }
  }
  input.name = name;
  input.required = required;
  input.value = value ?? '';
  for (const [key, attribute] of Object.entries(props)) input.setAttribute(key, attribute);
  wrapper.append(input);
  return wrapper;
}

export function dialog(title, fields, save, { description, submit = 'Save' } = {}) {
  const modal = el('dialog', '', 'dialog');
  const form = el('form');
  const heading = el('h2', title);
  heading.id = 'active-dialog-title';
  modal.setAttribute('aria-labelledby', heading.id);

  const message = el('p', '', 'error');
  message.setAttribute('role', 'alert');
  message.hidden = true;
  const confirm = el('button', submit, 'primary');
  confirm.type = 'submit';
  const cancel = button('Cancel', () => modal.close());
  form.append(heading);
  if (description) form.append(el('p', description, 'muted'));
  form.append(...fields.map(field), message, box('actions', cancel, confirm));
  modal.append(form);
  document.body.append(modal);
  modal.addEventListener('close', () => modal.remove());
  modal.addEventListener('cancel', event => { if (confirm.disabled) event.preventDefault(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (confirm.disabled) return;
    confirm.disabled = true;
    cancel.disabled = true;
    message.hidden = true;
    const values = Object.fromEntries(new FormData(form));
    Object.keys(values).forEach(key => {
      if (typeof values[key] === 'string') values[key] = values[key].trim();
    });
    try {
      await save(values);
      modal.close();
    } catch (error) {
      message.textContent = readableError(error);
      message.hidden = false;
    } finally {
      confirm.disabled = false;
      cancel.disabled = false;
    }
  });
  modal.showModal();
}

export function money(value, currency) {
  if (value == null) return 'Incomplete';
  return new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' }).format(value);
}

export function dateTime(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function downloadFile(filename, blob) {
  const url = URL.createObjectURL(blob);
  const download = link('', url);
  download.download = filename;
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCsv(filename, columns, records) {
  const csvCell = value => {
    let text = value == null ? '' : String(value);
    if (typeof value === 'string' && /^[\s]*[=@+\-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const csv = [columns, ...records].map(row => row.map(csvCell).join(',')).join('\r\n');
  downloadFile(filename, new Blob([csv], { type: 'text/csv;charset=utf-8' }));
}
