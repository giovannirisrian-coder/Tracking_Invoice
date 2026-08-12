import {
  STATUSES,
  WORKFLOW_STAGES,
  getStageLabel,
  getMyApprovalDisplayStatus,
  getCompletedDate,
  DEPT_SALES,
  DEPT_TREASURY,
  APPROVER_KEYS,
  isSalesRole,
  isTreasuryRole,
} from './workflow'
import { parseNumber } from './formatters'
import { normalizeCorrectionItems } from './rejections'

const PIPELINE_STAGES = [
  { key: 'so_entry', label: 'SO Entry Date', color: '#64748b' },
  { key: 'mscs', label: 'MSCS', color: '#3b82f6' },
  { key: 'sales_ssu0', label: `${DEPT_SALES}/SSU 0`, color: '#6366f1' },
  { key: 'ssu1', label: 'SSU I', color: '#8b5cf6' },
  { key: 'tax', label: 'Tax Team', color: '#a855f7' },
  { key: 'ssu2', label: 'SSU II', color: '#d946ef' },
  { key: 'treasury', label: DEPT_TREASURY, color: '#10b981' },
  { key: 'parallel_export', label: 'MSCS II/SSU III', color: '#0ea5e9' },
  { key: 'treasury2', label: 'Treasury II', color: '#059669' },
  { key: 'archive', label: 'Archive', color: '#14b8a6' },
]

/** Calendar-day lead-time buckets used by all lead-time charts. */
export const LEAD_TIME_BUCKETS = [
  { key: '0-2', label: '0–2', color: '#10b981' },
  { key: '3-5', label: '3–5', color: '#3b82f6' },
  { key: '6-10', label: '6–10', color: '#f59e0b' },
  { key: '10+', label: '>10', color: '#ef4444' },
]

export const PRIMARY_STATUSES = [
  STATUSES.NEW,
  STATUSES.DRAFT,
  STATUSES.ON_APPROVAL,
  STATUSES.COMPLETED,
  STATUSES.NEED_REVIEW,
]

const STATUS_CHART_COLORS = {
  [STATUSES.NEW]: '#3b82f6',
  [STATUSES.DRAFT]: '#94a3b8',
  [STATUSES.ON_APPROVAL]: '#f59e0b',
  [STATUSES.COMPLETED]: '#10b981',
  [STATUSES.NEED_REVIEW]: '#ef4444',
}

export const REJECTION_REASON_CATEGORIES = [
  { key: 'wrong_calculation', label: 'Wrong Calculation', color: '#f59e0b' },
  { key: 'missing_result_analysis', label: 'Missing Result Analysis', color: '#8b5cf6' },
  { key: 'missing_bl', label: 'Missing BL', color: '#3b82f6' },
  { key: 'wrong_tax', label: 'Wrong Tax', color: '#ef4444' },
]

const HANDOFF_DEFS = [
  { key: 'so_to_mscs', label: 'SO Entry Date → MSCS', from: 'so_entry', to: 'mscs' },
  { key: 'mscs_to_sales_ssu0', label: `MSCS → ${DEPT_SALES}/SSU 0`, from: 'mscs', to: 'sales_ssu0' },
  { key: 'sales_ssu0_to_ssu1', label: `${DEPT_SALES}/SSU 0 → SSU I`, from: 'sales_ssu0', to: 'ssu1' },
  { key: 'ssu1_to_tax', label: 'SSU I → Tax Team', from: 'ssu1', to: 'tax' },
  { key: 'tax_to_ssu2', label: 'Tax Team → SSU II', from: 'tax', to: 'ssu2' },
  { key: 'ssu2_to_treasury', label: `SSU II → ${DEPT_TREASURY}`, from: 'ssu2', to: 'treasury' },
  { key: 'ssu1_to_treasury', label: `SSU I → ${DEPT_TREASURY}`, from: 'ssu1', to: 'treasury' },
  { key: 'treasury_to_parallel_export', label: `${DEPT_TREASURY} → MSCS II/SSU III`, from: 'treasury', to: 'parallel_export' },
  { key: 'parallel_export_to_treasury2', label: 'MSCS II/SSU III → Treasury II', from: 'parallel_export', to: 'treasury2' },
  { key: 'treasury2_to_archive', label: 'Treasury II → Archive', from: 'treasury2', to: 'archive' },
  { key: 'treasury_to_archive', label: `${DEPT_TREASURY} → Archive`, from: 'treasury', to: 'archive' },
]

export const DEFAULT_DASHBOARD_FILTERS = {
  dateFrom: '',
  dateTo: '',
  transactionType: '',
  customer: '',
  status: '',
  pic: '',
}

export function getTransactionDate(tx) {
  return tx.invoiceDate || tx.orderDate || tx.createdAt?.split('T')[0] || null
}

/** @deprecated Prefer date-range filters; kept for any callers still using period keys */
export function getTransactionPeriod(tx) {
  const dateStr = getTransactionDate(tx)
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return null
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function formatPeriodLabel(periodKey) {
  const [year, month] = periodKey.split('-')
  const date = new Date(Number(year), Number(month) - 1)
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export function getDashboardFilterOptions(transactions) {
  const customers = new Set()
  const pics = new Set()

  transactions.forEach((tx) => {
    if (tx.customer) customers.add(tx.customer)
    pics.add(getCurrentPIC(tx))
  })

  return {
    transactionTypes: ['Domestic', 'Export'],
    customers: [...customers].sort(),
    statuses: [...PRIMARY_STATUSES],
    pics: [...pics].sort(),
  }
}

function isDateInRange(dateStr, dateFrom, dateTo) {
  if (!dateStr) return !dateFrom && !dateTo
  if (dateFrom && dateStr < dateFrom) return false
  if (dateTo && dateStr > dateTo) return false
  return true
}

export function applyDashboardFilters(transactions, filters, today = new Date()) {
  return transactions.filter((tx) => {
    const txDate = getTransactionDate(tx)
    if (!isDateInRange(txDate, filters.dateFrom, filters.dateTo)) return false
    if (filters.transactionType && tx.transactionType !== filters.transactionType) return false
    if (filters.customer && tx.customer !== filters.customer) return false
    if (filters.status && tx.status !== filters.status) return false
    if (filters.agingBucket && getAgingBucket(tx, today) !== filters.agingBucket) return false
    if (filters.pic && getCurrentPIC(tx) !== filters.pic) return false
    return true
  })
}

function getTransactionAmount(tx) {
  const invoice = parseNumber(tx.invoiceValue)
  if (invoice > 0) return invoice
  return parseNumber(tx.salesOrderValue)
}

export function deriveDueDate(tx) {
  if (tx.dueDate) return tx.dueDate
  const base = tx.deliveryDate || tx.invoiceDate || tx.orderDate
  if (!base) return null
  const d = new Date(base)
  if (isNaN(d.getTime())) return null
  d.setDate(d.getDate() + 30)
  return d.toISOString().split('T')[0]
}

export function getDaysOverdue(tx, today = new Date()) {
  const due = deriveDueDate(tx)
  if (!due || tx.status === STATUSES.COMPLETED) return 0
  const dueDate = new Date(due)
  const diff = Math.floor((today - dueDate) / 86400000)
  return Math.max(0, diff)
}

/** A/R aging days: days past due (0 for completed / not yet due). */
export function getAgingDays(tx, today = new Date()) {
  return getDaysOverdue(tx, today)
}

export function getAgingBucket(tx, today = new Date()) {
  if (tx.status === STATUSES.COMPLETED) return null
  const days = getAgingDays(tx, today)
  if (days <= 30) return '0-30'
  if (days <= 60) return '30-60'
  return '60+'
}

export function getCurrentPIC(tx) {
  const stage = tx.workflowStage
  if (stage === WORKFLOW_STAGES.MSCS) return 'MSCS'
  if (stage === WORKFLOW_STAGES.SALES) return DEPT_SALES
  if (stage === WORKFLOW_STAGES.SSU0) return 'SSU 0'
  if (stage === WORKFLOW_STAGES.PARALLEL) {
    const pending = tx.pendingApprovals || []
    if (pending.includes(APPROVER_KEYS.SALES) && pending.includes(APPROVER_KEYS.SSU0)) {
      return `${DEPT_SALES} & SSU 0`
    }
    if (pending.includes(APPROVER_KEYS.SALES)) return DEPT_SALES
    if (pending.includes(APPROVER_KEYS.SSU0)) return 'SSU 0'
    return `${DEPT_SALES} & SSU 0`
  }
  if (stage === WORKFLOW_STAGES.SSU1) return 'SSU I'
  if (stage === WORKFLOW_STAGES.TAX) return 'Tax Team'
  if (stage === WORKFLOW_STAGES.SSU2) return 'SSU II'
  if (stage === WORKFLOW_STAGES.TREASURY) return DEPT_TREASURY
  if (stage === WORKFLOW_STAGES.PARALLEL_EXPORT) {
    const pending = tx.pendingApprovals || []
    const teams = []
    if (pending.includes(APPROVER_KEYS.MSCS2)) teams.push('MSCS II')
    if (pending.includes(APPROVER_KEYS.SSU3)) teams.push('SSU III')
    return teams.length ? teams.join(' & ') : 'MSCS II & SSU III'
  }
  if (stage === WORKFLOW_STAGES.TREASURY2) return 'Treasury II'
  if (stage === WORKFLOW_STAGES.COMPLETED) return 'Archive'
  return getStageLabel(stage, tx.pendingApprovals)
}

export function normalizePipelineStage(tx) {
  const stage = tx.workflowStage
  if (
    (stage === WORKFLOW_STAGES.MSCS || !stage) &&
    (tx.status === STATUSES.NEW || tx.status === STATUSES.DRAFT)
  ) {
    return 'so_entry'
  }
  if (stage === WORKFLOW_STAGES.MSCS) return 'mscs'
  if ([WORKFLOW_STAGES.SALES, WORKFLOW_STAGES.SSU0, WORKFLOW_STAGES.PARALLEL].includes(stage)) {
    return 'sales_ssu0'
  }
  if (stage === WORKFLOW_STAGES.SSU1) return 'ssu1'
  if (stage === WORKFLOW_STAGES.TAX) return 'tax'
  if (stage === WORKFLOW_STAGES.SSU2) return 'ssu2'
  if (stage === WORKFLOW_STAGES.TREASURY) return 'treasury'
  if (stage === WORKFLOW_STAGES.PARALLEL_EXPORT) return 'parallel_export'
  if (stage === WORKFLOW_STAGES.TREASURY2) return 'treasury2'
  if (stage === WORKFLOW_STAGES.COMPLETED) return 'archive'
  return 'mscs'
}

/** Treasury stage with BTF Approved clearing status. */
export function isReadyForPayment(tx) {
  return tx.workflowStage === WORKFLOW_STAGES.TREASURY &&
    tx.clearingIncomingStatus === 'BTF Approved'
}

export function isPendingApproval(tx) {
  return tx.status === STATUSES.ON_APPROVAL
}

export function isRejected(tx) {
  return tx.status === STATUSES.NEED_REVIEW
}

function isOverdue(tx, today = new Date()) {
  return tx.status !== STATUSES.COMPLETED && getDaysOverdue(tx, today) > 0
}

function isPendingForPic(tx) {
  return tx.status === STATUSES.ON_APPROVAL || tx.status === STATUSES.NEED_REVIEW
}

function getWatchlistPriority(tx, today = new Date()) {
  let score = 0
  const stageAging = getStageAgingDays(tx, today) || 0
  score += stageAging
  if (isOverdue(tx, today)) score += 40
  if (tx.status === STATUSES.NEED_REVIEW) score += 80
  if (tx.status === STATUSES.ON_APPROVAL) score += 40
  if (tx.workflowStage === WORKFLOW_STAGES.TREASURY) score += 30
  return score
}

function mapHistoryToNode(entry) {
  const { role, action, subStage } = entry
  if (role === 'MSCS') {
    if (subStage === 'MSCS II') return 'parallel_export'
    return 'mscs'
  }
  if (isSalesRole(role)) return 'sales_ssu0'
  if (role === 'SSU') {
    if (subStage === 'SSU 0') return 'sales_ssu0'
    if (subStage === 'SSU I') return 'ssu1'
    if (subStage === 'SSU II') return 'ssu2'
    if (subStage === 'SSU III') return 'parallel_export'
    return 'sales_ssu0'
  }
  if (role === 'Tax') return 'tax'
  if (isTreasuryRole(role)) {
    if (action === 'Completed') return 'archive'
    if (subStage === 'Treasury II') return 'treasury2'
    return 'treasury'
  }
  return null
}

function startOfLocalDay(value) {
  if (!value) return null
  if (value instanceof Date) {
    if (isNaN(value.getTime())) return null
    return new Date(value.getFullYear(), value.getMonth(), value.getDate())
  }
  const raw = String(value).trim()
  if (!raw) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const d = new Date(`${raw}T00:00:00`)
    return isNaN(d.getTime()) ? null : d
  }
  const d = new Date(raw)
  if (isNaN(d.getTime())) return null
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

/** Inclusive calendar-day span between two dates (never negative). */
function calendarDaysBetween(dateA, dateB) {
  const a = startOfLocalDay(dateA)
  const b = startOfLocalDay(dateB)
  if (!a || !b) return null
  return Math.max(0, Math.round((b - a) / 86400000))
}

export function getSoEntryDate(tx) {
  return tx?.orderDate || null
}

/** First MSCS submission (start of the departmental workflow). */
export function getMscsStartDate(tx) {
  const history = tx?.approvalHistory || []
  const submitted = history.find((entry) =>
    entry.role === 'MSCS' &&
    ['Submitted', 'Resubmitted'].includes(entry.action) &&
    entry.subStage !== 'MSCS II'
  )
  return submitted?.date || null
}

/**
 * Final Treasury completion: Treasury II (AWB) for export, or Treasury Completed for domestic.
 */
export function getTreasuryCompletionDate(tx) {
  const history = tx?.approvalHistory || []
  const treasury2 = [...history].reverse().find((entry) =>
    isTreasuryRole(entry.role) &&
    entry.subStage === 'Treasury II' &&
    ['Approve', 'Completed'].includes(entry.action)
  )
  if (treasury2?.date) return treasury2.date

  const completed = [...history].reverse().find((entry) =>
    isTreasuryRole(entry.role) && entry.action === 'Completed'
  )
  if (completed?.date) return completed.date

  if (tx?.status === STATUSES.COMPLETED) {
    return getCompletedDate(tx)
  }
  return null
}

function leadTimeEndDate(tx, today) {
  if (tx.status === STATUSES.COMPLETED) {
    return getTreasuryCompletionDate(tx)
  }
  return today
}

/** Total Invoice & Shipment Docs Lead Time: SO Entry Date → Treasury completion (or today). */
export function getDocsLeadTimeDays(tx, today = new Date()) {
  const start = getSoEntryDate(tx)
  const end = leadTimeEndDate(tx, today)
  if (!start || !end) return null
  return calendarDaysBetween(start, end)
}

/** Stage Lead Time: MSCS start → Treasury completion (or today). */
export function getStageLeadTimeDays(tx, today = new Date()) {
  const start = getMscsStartDate(tx)
  const end = leadTimeEndDate(tx, today)
  if (!start || !end) return null
  return calendarDaysBetween(start, end)
}

/** BL-to-Treasury Lead Time: Treasury completion − B/L Date. */
export function getBlToTreasuryDays(tx, today = new Date()) {
  const start = tx?.billOfLoadingDate
  if (!start) return null
  const end = tx.status === STATUSES.COMPLETED
    ? getTreasuryCompletionDate(tx)
    : today
  if (!end) return null
  return calendarDaysBetween(start, end)
}

/** MSCS start → final Treasury (Treasury II) completion. Completed invoices only. */
export function getMscsToTreasuryDays(tx) {
  if (tx.status !== STATUSES.COMPLETED) return null
  const start = getMscsStartDate(tx)
  const end = getTreasuryCompletionDate(tx)
  if (!start || !end) return null
  return calendarDaysBetween(start, end)
}

/** Stage aging for in-flight invoices (Current Date − MSCS start, else SO Entry). */
export function getStageAgingDays(tx, today = new Date()) {
  if (tx.status === STATUSES.COMPLETED) return 0
  const start = getMscsStartDate(tx) || getSoEntryDate(tx) || tx.createdAt
  if (!start) return 0
  return calendarDaysBetween(start, today) || 0
}

export function getLeadTimeBucketKey(days) {
  if (days == null || Number.isNaN(days)) return null
  if (days <= 2) return '0-2'
  if (days <= 5) return '3-5'
  if (days <= 10) return '6-10'
  return '10+'
}

function buildLeadTimeSeries(transactions, getDays, today) {
  const buckets = LEAD_TIME_BUCKETS.map((bucket) => ({
    ...bucket,
    count: 0,
    value: 0,
  }))
  transactions.forEach((tx) => {
    const days = getDays(tx, today)
    if (days == null) return
    const key = getLeadTimeBucketKey(days)
    const bucket = buckets.find((b) => b.key === key)
    if (!bucket) return
    bucket.count += 1
    bucket.value += getTransactionAmount(tx)
  })
  return buckets
}

function pctOf(count, total) {
  if (!total) return 0
  return Math.round((count / total) * 100)
}

/**
 * Collect dwell times (days) for each departmental handoff from approvalHistory.
 */
function collectHandoffDurations(transactions) {
  const buckets = Object.fromEntries(HANDOFF_DEFS.map((h) => [h.key, []]))

  transactions.forEach((tx) => {
    const soDate = getSoEntryDate(tx)
    const mscsStart = getMscsStartDate(tx)
    if (soDate && mscsStart) {
      const soDays = calendarDaysBetween(soDate, mscsStart)
      if (soDays != null) buckets.so_to_mscs.push(soDays)
    }

    const history = (tx.approvalHistory || [])
      .filter((e) => e?.date && ['Submitted', 'Resubmitted', 'Approve', 'Completed'].includes(e.action))
      .slice()
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))

    if (!history.length) return

    const nodes = []
    history.forEach((entry) => {
      const node = mapHistoryToNode(entry)
      if (!node) return
      const last = nodes[nodes.length - 1]
      if (last && last.node === node) {
        last.date = entry.date
        return
      }
      nodes.push({ node, date: entry.date })
    })

    for (let i = 0; i < nodes.length - 1; i++) {
      const from = nodes[i]
      const to = nodes[i + 1]
      const handoff = HANDOFF_DEFS.find((h) => h.from === from.node && h.to === to.node)
      if (!handoff) continue
      const days = calendarDaysBetween(from.date, to.date)
      if (days != null) buckets[handoff.key].push(days)
    }
  })

  return buckets
}

export function formatProcessingDuration(days) {
  if (days == null || Number.isNaN(days)) return '—'
  if (days < 1) {
    const hours = Math.round(days * 24)
    return hours <= 0 ? '< 1h' : `${hours}h`
  }
  const wholeDays = Math.floor(days)
  const hours = Math.round((days - wholeDays) * 24)
  if (hours <= 0) return `${wholeDays}d`
  return `${wholeDays}d ${hours}h`
}

function buildInvoiceTrend(transactions) {
  const byMonth = {}
  transactions.forEach((tx) => {
    const period = getTransactionPeriod(tx)
    if (!period) return
    if (!byMonth[period]) {
      byMonth[period] = { period, volume: 0, value: 0 }
    }
    byMonth[period].volume += 1
    byMonth[period].value += getTransactionAmount(tx)
  })
  const trend = Object.values(byMonth).sort((a, b) => a.period.localeCompare(b.period))
  const maxVolume = Math.max(...trend.map((t) => t.volume), 1)
  const maxValue = Math.max(...trend.map((t) => t.value), 1)
  return { trend, maxVolume, maxValue }
}

function buildStatusDistribution(transactions) {
  const total = transactions.length || 1
  return PRIMARY_STATUSES.map((status) => {
    const count = transactions.filter((tx) => tx.status === status).length
    return {
      status,
      count,
      percentage: Math.round((count / total) * 100),
      color: STATUS_CHART_COLORS[status] || '#94a3b8',
    }
  })
}

function categorizeRejectionField(field) {
  const value = (field || '').toLowerCase()
  if (value.includes('calculation')) return 'wrong_calculation'
  if (value.includes('bill of lading') || value === 'bl') return 'missing_bl'
  if (value.includes('analysis')) return 'missing_result_analysis'
  return null
}

function categorizeRejectionText(text) {
  const value = (text || '').toLowerCase()
  if (/withholding tax|tax classification|tax treatment|wrong tax|\bppn\b|\bvat\b/.test(value)) {
    return 'wrong_tax'
  }
  if (/bill of lading|\bb\/l\b|missing bl|shipping doc/.test(value)) return 'missing_bl'
  if (/analysis result|missing coa|\bcoa\b|result analysis/.test(value)) {
    return 'missing_result_analysis'
  }
  if (/calculat|currency mismatch|value mismatch/.test(value)) return 'wrong_calculation'
  return null
}

function collectRejectionCategoryKeys(entry) {
  const items = normalizeCorrectionItems(entry?.correctionItems)
  if (items.length) {
    return items
      .map((item) => categorizeRejectionField(item.field) || categorizeRejectionText(item.comment))
      .filter(Boolean)
  }

  if (entry?.role === 'Tax') {
    return [categorizeRejectionText(entry.comment) || 'wrong_tax']
  }
  if (entry?.correction === 'Shipping Doc') {
    return [categorizeRejectionText(entry.comment) || 'missing_bl']
  }

  const fromText = categorizeRejectionText(
    [entry?.correction, entry?.comment].filter(Boolean).join(' ')
  )
  return fromText ? [fromText] : []
}

function buildRejectionReasonDistribution(transactions) {
  const counts = Object.fromEntries(REJECTION_REASON_CATEGORIES.map((c) => [c.key, 0]))

  transactions.forEach((tx) => {
    const rejects = (tx.approvalHistory || []).filter((entry) => entry.action === 'Reject')
    rejects.forEach((entry) => {
      collectRejectionCategoryKeys(entry).forEach((key) => {
        if (counts[key] != null) counts[key] += 1
      })
    })
  })

  const total = Object.values(counts).reduce((sum, n) => sum + n, 0) || 1
  return REJECTION_REASON_CATEGORIES.map((category) => ({
    ...category,
    count: counts[category.key],
    percentage: Math.round((counts[category.key] / total) * 100),
  }))
}

function findOldestPending(transactions, today) {
  const pending = transactions.filter((tx) => tx.status !== STATUSES.COMPLETED)
  if (!pending.length) return null

  let oldest = null
  let maxDays = -1
  pending.forEach((tx) => {
    const days = getStageAgingDays(tx, today)
    if (days > maxDays) {
      maxDays = days
      oldest = tx
    }
  })

  if (!oldest) return null
  return {
    id: oldest.id,
    days: maxDays,
    customer: oldest.customer || 'Unknown',
    invoiceNumber: oldest.invoiceNumber || oldest.salesOrder || '',
  }
}

export function buildDashboardMetrics(transactions, role = null) {
  const today = new Date()
  const active = transactions.filter((tx) => tx.status !== STATUSES.COMPLETED)

  const totalInvoiceValue = transactions.reduce((sum, tx) => sum + getTransactionAmount(tx), 0)
  const totalInvoiceCount = transactions.length

  const pendingApproval = transactions.filter((tx) => isPendingApproval(tx)).length
  const pendingPercentage = pctOf(pendingApproval, totalInvoiceCount)
  const readyForPayment = transactions.filter((tx) => isReadyForPayment(tx)).length
  const rejectedCount = transactions.filter((tx) => isRejected(tx)).length
  const rejectedPercentage = pctOf(rejectedCount, totalInvoiceCount)

  const completedTxs = transactions.filter((tx) => tx.status === STATUSES.COMPLETED)
  const completedCount = completedTxs.length
  const completedPercentage = pctOf(completedCount, totalInvoiceCount)

  const completedWithTime = completedTxs
    .map((tx) => getMscsToTreasuryDays(tx))
    .filter((d) => d != null)
  const avgProcessingTime = completedWithTime.length
    ? completedWithTime.reduce((a, b) => a + b, 0) / completedWithTime.length
    : 0

  const oldestPending = findOldestPending(transactions, today)

  const pipelineTotal = transactions.length || 1
  const pipeline = PIPELINE_STAGES.map((stage) => {
    const count = transactions.filter((tx) => normalizePipelineStage(tx) === stage.key).length
    return {
      ...stage,
      count,
      percentage: Math.round((count / pipelineTotal) * 100),
    }
  })

  const docsLeadTime = buildLeadTimeSeries(transactions, getDocsLeadTimeDays, today)
  const stageLeadTime = buildLeadTimeSeries(transactions, getStageLeadTimeDays, today)
  const blToTreasuryLeadTime = buildLeadTimeSeries(transactions, getBlToTreasuryDays, today)
  const maxDocsLeadTime = Math.max(...docsLeadTime.map((b) => b.count), 1)
  const maxStageLeadTime = Math.max(...stageLeadTime.map((b) => b.count), 1)
  const maxBlLeadTime = Math.max(...blToTreasuryLeadTime.map((b) => b.count), 1)

  const pendingTxs = transactions.filter((tx) => isPendingForPic(tx))
  const picCountsMap = {}
  pendingTxs.forEach((tx) => {
    const pic = getCurrentPIC(tx)
    picCountsMap[pic] = (picCountsMap[pic] || 0) + 1
  })
  const pendingByPic = Object.entries(picCountsMap)
    .map(([pic, count]) => ({ pic, count }))
    .sort((a, b) => b.count - a.count)
  const maxPendingPic = Math.max(...pendingByPic.map((p) => p.count), 1)

  const agingOver30 = transactions.filter(
    (tx) => tx.status !== STATUSES.COMPLETED && getAgingDays(tx, today) > 30
  )
  const customerAging = {}
  agingOver30.forEach((tx) => {
    const customer = tx.customer || 'Unknown'
    customerAging[customer] = (customerAging[customer] || 0) + getTransactionAmount(tx)
  })
  const topAgingCustomers = Object.entries(customerAging)
    .map(([customer, value]) => ({ customer, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10)
  const maxAgingCustomer = Math.max(...topAgingCustomers.map((c) => c.value), 1)

  const handoffDurations = collectHandoffDurations(transactions)
  const processingByActivity = HANDOFF_DEFS.map((handoff) => {
    const requests = handoffDurations[handoff.key] || []
    const avgDays = requests.length
      ? requests.reduce((a, b) => a + b, 0) / requests.length
      : null
    return {
      ...handoff,
      requestCount: requests.length,
      avgDays,
      avgLabel: formatProcessingDuration(avgDays),
    }
  })
  const maxHandoffDays = Math.max(
    ...processingByActivity.map((h) => h.avgDays || 0),
    0.1
  )

  const { trend: invoiceTrend, maxVolume: maxTrendVolume, maxValue: maxTrendValue } =
    buildInvoiceTrend(transactions)

  const statusDistribution = buildStatusDistribution(transactions)
  const rejectionReasons = buildRejectionReasonDistribution(transactions)
  const rejectionTotal = rejectionReasons.reduce((sum, item) => sum + item.count, 0)

  const watchlist = [...transactions]
    .filter((tx) => tx.status !== STATUSES.COMPLETED && tx.status !== STATUSES.DRAFT && tx.status !== STATUSES.NEW)
    .map((tx) => ({
      id: tx.id,
      invoiceNumber: tx.invoiceNumber || tx.salesOrder,
      customer: tx.customer,
      amount: getTransactionAmount(tx),
      currency: tx.currency || 'IDR',
      dueDate: deriveDueDate(tx),
      status: role ? getMyApprovalDisplayStatus(role, tx) : tx.status,
      pic: getCurrentPIC(tx),
      agingDays: getStageAgingDays(tx, today),
      priority: getWatchlistPriority(tx, today),
    }))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 10)

  return {
    kpis: {
      totalInvoiceValue,
      totalInvoiceCount,
      pendingApproval,
      pendingPercentage,
      readyForPayment,
      rejectedCount,
      rejectedPercentage,
      completedCount,
      completedPercentage,
      avgProcessingTime,
      oldestPending,
    },
    pipeline,
    docsLeadTime,
    stageLeadTime,
    blToTreasuryLeadTime,
    maxDocsLeadTime,
    maxStageLeadTime,
    maxBlLeadTime,
    pendingByPic,
    maxPendingPic,
    topAgingCustomers,
    maxAgingCustomer,
    processingByActivity,
    maxHandoffDays,
    invoiceTrend,
    maxTrendVolume,
    maxTrendValue,
    statusDistribution,
    rejectionReasons,
    rejectionTotal,
    watchlist,
    activeCount: active.length,
  }
}

export function buildDashboardExportRows(transactions, today = new Date()) {
  return transactions.map((tx) => ({
    invoiceNumber: tx.invoiceNumber || tx.salesOrder || '',
    salesOrder: tx.salesOrder || '',
    customer: tx.customer || '',
    transactionType: tx.transactionType || '',
    status: tx.status || '',
    pic: getCurrentPIC(tx),
    invoiceDate: getTransactionDate(tx) || '',
    dueDate: deriveDueDate(tx) || '',
    agingDays: getStageAgingDays(tx, today),
    docsLeadTime: getDocsLeadTimeDays(tx, today),
    stageLeadTime: getStageLeadTimeDays(tx, today),
    blToTreasury: getBlToTreasuryDays(tx, today),
    amount: getTransactionAmount(tx),
    currency: tx.currency || 'IDR',
    workflowStage: getStageLabel(tx.workflowStage, tx.pendingApprovals),
  }))
}

export const DASHBOARD_EXPORT_HEADERS = [
  { key: 'invoiceNumber', label: 'Invoice' },
  { key: 'salesOrder', label: 'Sales Order' },
  { key: 'customer', label: 'Customer' },
  { key: 'transactionType', label: 'Type' },
  { key: 'status', label: 'Status' },
  { key: 'pic', label: 'Current PIC' },
  { key: 'invoiceDate', label: 'Invoice Date' },
  { key: 'dueDate', label: 'Due Date' },
  { key: 'agingDays', label: 'Stage Aging' },
  { key: 'docsLeadTime', label: 'Docs Lead Time (days)' },
  { key: 'stageLeadTime', label: 'Stage Lead Time (days)' },
  { key: 'blToTreasury', label: 'BL-to-Treasury (days)' },
  {
    key: 'amount',
    label: 'Invoice Amount',
    value: (row) => `${row.currency} ${new Intl.NumberFormat('en-US').format(row.amount)}`,
  },
  { key: 'workflowStage', label: 'Workflow Stage' },
]

const PIPELINE_DRILL_TITLES = Object.fromEntries(
  PIPELINE_STAGES.map((s) => [s.key, `${s.label} — Pipeline`])
)

export const DRILL_DOWN_TITLES = {
  totalValue: 'Total Invoice Value',
  totalCount: 'Total Invoice Count',
  pending: 'Pending Approval — On Approval',
  ready: `Ready for Payment — ${DEPT_TREASURY} (BTF Approved)`,
  rejected: 'Rejected Invoices',
  completed: 'Completed Invoices',
  oldestPending: 'Oldest Pending Invoice',
  ...Object.fromEntries(
    Object.entries(PIPELINE_DRILL_TITLES).map(([key, title]) => [`pipeline:${key}`, title])
  ),
}

/**
 * Filter filtered dashboard transactions for a KPI or pipeline drill-down.
 * @param {string} drillKey e.g. 'pending' | 'pipeline:tax'
 */
export function getDrillDownTransactions(transactions, drillKey) {
  if (!drillKey) return []

  if (drillKey.startsWith('pipeline:')) {
    const stageKey = drillKey.slice('pipeline:'.length)
    return transactions.filter((tx) => normalizePipelineStage(tx) === stageKey)
  }

  switch (drillKey) {
    case 'totalValue':
    case 'totalCount':
      return [...transactions]
    case 'pending':
      return transactions.filter((tx) => isPendingApproval(tx))
    case 'ready':
      return transactions.filter((tx) => isReadyForPayment(tx))
    case 'rejected':
      return transactions.filter((tx) => isRejected(tx))
    case 'completed':
      return transactions.filter((tx) => tx.status === STATUSES.COMPLETED)
    case 'oldestPending': {
      const oldest = findOldestPending(transactions, new Date())
      if (!oldest) return []
      return transactions.filter((tx) => tx.id === oldest.id)
    }
    default:
      return []
  }
}

/** Map transactions to modal table rows (Invoice, Customer, Invoice Amount, Status, PIC, Stage Aging). */
export function buildDrillDownRows(transactions, role = null, today = new Date()) {
  return transactions.map((tx) => ({
    id: tx.id,
    invoiceNumber: tx.invoiceNumber || tx.salesOrder || '—',
    customer: tx.customer || '—',
    amount: getTransactionAmount(tx),
    currency: tx.currency || 'IDR',
    status: role ? getMyApprovalDisplayStatus(role, tx) : tx.status,
    pic: getCurrentPIC(tx),
    agingDays: getStageAgingDays(tx, today),
  }))
}

export function formatCompactCurrency(value) {
  if (value >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toFixed(1)}B`
  }
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1)}M`
  }
  return `Rp ${new Intl.NumberFormat('en-US').format(Math.round(value))}`
}
