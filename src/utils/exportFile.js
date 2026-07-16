function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Downloads an Excel-compatible .xls file (HTML table) for the given data.
 */
export function exportToExcel(headers, rows, filename = 'export') {
  const headerCells = headers.map((h) => `<th>${escapeHtml(h.label)}</th>`).join('')
  const bodyRows = rows
    .map((row) => {
      const cells = headers
        .map((h) => {
          const val = typeof h.value === 'function' ? h.value(row) : row[h.key]
          return `<td>${escapeHtml(val)}</td>`
        })
        .join('')
      return `<tr>${cells}</tr>`
    })
    .join('')

  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
<head><meta charset="UTF-8"></head>
<body>
<table>
  <thead><tr>${headerCells}</tr></thead>
  <tbody>${bodyRows}</tbody>
</table>
</body>
</html>`

  downloadBlob(html, `${filename}.xls`, 'application/vnd.ms-excel;charset=utf-8;')
}

/**
 * Opens a print-friendly table view so the user can save as PDF.
 */
export function exportToPdf(title, headers, rows, filename = 'export') {
  const headerCells = headers.map((h) => `<th>${escapeHtml(h.label)}</th>`).join('')
  const bodyRows = rows
    .map((row) => {
      const cells = headers
        .map((h) => {
          const val = typeof h.value === 'function' ? h.value(row) : row[h.key]
          return `<td>${escapeHtml(val)}</td>`
        })
        .join('')
      return `<tr>${cells}</tr>`
    })
    .join('')

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: Segoe UI, Arial, sans-serif; color: #111827; margin: 24px; }
    h1 { font-size: 18px; margin: 0 0 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #d1d5db; padding: 6px 8px; text-align: left; }
    th { background: #f3f4f6; font-weight: 600; }
    tr:nth-child(even) td { background: #f9fafb; }
    @media print {
      body { margin: 0; }
      @page { margin: 12mm; size: landscape; }
    }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <table>
    <thead><tr>${headerCells}</tr></thead>
    <tbody>${bodyRows || `<tr><td colspan="${headers.length}">No data</td></tr>`}</tbody>
  </table>
  <script>
    window.onload = function () {
      document.title = ${JSON.stringify(filename)};
      window.print();
    };
  <\/script>
</body>
</html>`

  const win = window.open('', '_blank')
  if (!win) return false
  win.document.open()
  win.document.write(html)
  win.document.close()
  return true
}
