export function formatCurrency(value, currency = 'IDR') {
  if (value == null || value === '') return '-'
  const num = typeof value === 'number' ? value : parseFloat(String(value).replace(/,/g, ''))
  if (isNaN(num)) return '-'
  return new Intl.NumberFormat('en-US', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num) + (currency ? ` ${currency}` : '')
}

export function formatNumber(value) {
  if (value == null || value === '') return '-'
  const num = typeof value === 'number' ? value : parseFloat(String(value).replace(/,/g, ''))
  if (isNaN(num)) return '-'
  return new Intl.NumberFormat('en-US').format(num)
}

export function formatDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function parseNumber(str) {
  if (typeof str === 'number') return str
  if (!str) return 0
  return parseFloat(String(str).replace(/,/g, '')) || 0
}
