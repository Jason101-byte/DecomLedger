'use client';

type Cell = string | number | null;

export function downloadFile(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const download = document.createElement('a');
  download.href = url;
  download.download = filename;
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCsv(filename: string, columns: readonly string[], records: Cell[][]) {
  const csv = [columns, ...records].map(row => row.map(value => {
    let cell = String(value ?? '');
    if (typeof value === 'string' && /^\s*[=@+\-]/.test(cell)) cell = "'" + cell;
    return '"' + cell.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
  downloadFile(filename, new Blob([csv], { type: 'text/csv;charset=utf-8' }));
}
