import {
  STATUSES,
  WORKFLOW_STAGES,
  getStageLabel,
  getMyApprovalDisplayStatus,
} from './workflow'
import { parseNumber } from './formatters'

const PIPELINE_STAGES = [
  { key: 'msas', label: 'MSAS', color: '#3b82f6' },
  { key: 'sales_ssu0', label: 'Sales/SSU 0', color: '#6366f1' },
  { key: 'ssu1', label: 'SSU I', color: '#8b5cf6' },
  { key: 'tax', label: 'Tax Team', color: '#a855f7' },
  { key: 'ssu2', label: 'SSU II', color: '#d946ef' },
  { key: 'banking', label: 'Banking', color: '#10b981' },
  { key: 'archive', label: 'Archive', color: '#14b8a6' },
]

const AGING_BUCKETS = [
  { key: 'notDue', label: 'Not Due' },
  { key: '1-7', label: '1-7 Days' },
  { key: '8-14', label: '8-14 Days' },
  { key: '15-30', label: '15-30 Days' },
  { key: '30+', label: '>30 Days' },
]

export const DEFAULT_DASHBOARD_FILTERS = {
  period: '',
  transactionType: '',
  customer: '',
  status: '',
  agingBucket: '',
  pic: '',
}

export function getTransactionPeriod(tx) {
  const dateStr = tx.invoiceDate || tx.orderDate || tx.createdAt?.split('T')[0]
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
  const periods = new Set()
  const customers = new Set()
  const statuses = new Set()
  const pics = new Set()

  transactions.forEach((tx) => {
    const period = getTransactionPeriod(tx)
    if (period) periods.add(period)
    if (tx.customer) customers.add(tx.customer)
    if (tx.status) statuses.add(tx.status)
    pics.add(getCurrentPIC(tx))
  })

  return {
    periods: [...periods].sort().reverse(),
    transactionTypes: ['Domestic', 'Export'],
    customers: [...customers].sort(),
    statuses: [...statuses].sort(),
    agingBuckets: AGING_BUCKETS.map((b) => ({ key: b.key, label: b.label })),
    pics: [...pics].sort(),
  }
}

export function applyDashboardFilters(transactions, filters, today = new Date()) {
  return transactions.filter((tx) => {
    if (filters.period && getTransactionPeriod(tx) !== filters.period) return false
    if (filters.transactionType && tx.transactionType !== filters.transactionType) return false
    if (filters.customer && tx.customer !== filters.customer) return false
    if (filters.status && tx.status !== filters.status) return false
    if (filters.agingBucket && getAgingBucket(tx, today) !== filters.agingBucket) return false
    if (filters.pic && getCurrentPIC(tx) !== filters.pic) return false
    return true
  })
}

const BOTTLENECK_ROLES = ['MSAS', 'Sales', 'SSU', 'Tax Team', 'Banking']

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

export function getAgingBucket(tx, today = new Date()) {
  if (tx.status === STATUSES.COMPLETED) return 'notDue'
  const due = deriveDueDate(tx)
  if (!due) return 'notDue'
  const dueDate = new Date(due)
  const daysOverdue = Math.floor((today - dueDate) / 86400000)
  if (daysOverdue <= 0) return 'notDue'
  if (daysOverdue <= 7) return '1-7'
  if (daysOverdue <= 14) return '8-14'
  if (daysOverdue <= 30) return '15-30'
  return '30+'
}

export function getCurrentPIC(tx) {
  const stage = tx.workflowStage
  if (stage === WORKFLOW_STAGES.MSAS) return 'MSAS'
  if (stage === WORKFLOW_STAGES.SALES) return 'Sales'
  if (stage === WORKFLOW_STAGES.SSU0) return 'SSU 0'
  if (stage === WORKFLOW_STAGES.PARALLEL) {
    const pending = tx.pendingApprovals || []
    if (pending.includes('sales') && pending.includes('ssu0')) return 'Sales & SSU 0'
    if (pending.includes('sales')) return 'Sales'
    if (pending.includes('ssu0')) return 'SSU 0'
    return 'Sales & SSU 0'
  }
  if (stage === WORKFLOW_STAGES.SSU1) return 'SSU I'
  if (stage === WORKFLOW_STAGES.TAX) return 'Tax Team'
  if (stage === WORKFLOW_STAGES.SSU2) return 'SSU II'
  if (stage === WORKFLOW_STAGES.BANKING) return 'Banking'
  if (stage === WORKFLOW_STAGES.COMPLETED) return 'Archive'
  return getStageLabel(stage, tx.pendingApprovals)
}

function normalizePipelineStage(tx) {
  const stage = tx.workflowStage
  if (stage === WORKFLOW_STAGES.MSAS) return 'msas'
  if ([WORKFLOW_STAGES.SALES, WORKFLOW_STAGES.SSU0, WORKFLOW_STAGES.PARALLEL].includes(stage)) {
    return 'sales_ssu0'
  }
  if (stage === WORKFLOW_STAGES.SSU1) return 'ssu1'
  if (stage === WORKFLOW_STAGES.TAX) return 'tax'
  if (stage === WORKFLOW_STAGES.SSU2) return 'ssu2'
  if (stage === WORKFLOW_STAGES.BANKING) return 'banking'
  if (stage === WORKFLOW_STAGES.COMPLETED) return 'archive'
  return 'msas'
}

function getBottleneckRole(tx) {
  if (tx.status !== STATUSES.ON_APPROVAL) return null
  const pic = getCurrentPIC(tx)
  if (pic === 'Tax Team') return 'Tax Team'
  if (pic.startsWith('SSU') || pic.includes('SSU')) return 'SSU'
  if (pic === 'Sales' || pic.includes('Sales')) return 'Sales'
  if (pic === 'Banking') return 'Banking'
  if (pic === 'MSAS') return 'MSAS'
  return null
}

function getProcessingDays(tx) {
  const start = new Date(tx.createdAt)
  if (isNaN(start.getTime())) return null
  let end
  if (tx.status === STATUSES.COMPLETED) {
    const lastHistory = tx.approvalHistory?.[tx.approvalHistory.length - 1]
    end = lastHistory?.date ? new Date(lastHistory.date) : new Date(tx.updatedAt)
  } else {
    end = new Date()
  }
  if (isNaN(end.getTime())) return null
  return Math.max(0, Math.floor((end - start) / 86400000))
}

function isReadyForPayment(tx) {
  return tx.workflowStage === WORKFLOW_STAGES.BANKING ||
    tx.clearingIncomingStatus === 'BTF Approved'
}

function isPendingApproval(tx, role) {
  if (tx.status === STATUSES.ON_APPROVAL) return true
  if (role && tx.status === STATUSES.ON_APPROVAL) {
    return getMyApprovalDisplayStatus(role, tx) === STATUSES.NEED_APPROVAL
  }
  return false
}

function isOverdue(tx, today = new Date()) {
  return tx.status !== STATUSES.COMPLETED && getDaysOverdue(tx, today) > 0
}

function getWatchlistPriority(tx, today = new Date()) {
  let score = 0
  if (isOverdue(tx, today)) score += 100 + getDaysOverdue(tx, today)
  if (tx.status === STATUSES.NEED_REVIEW) score += 80
  if (tx.status === STATUSES.ON_APPROVAL) score += 40
  if (tx.workflowStage === WORKFLOW_STAGES.BANKING) score += 30
  if (tx.readinessStatus === 'Not Ready') score += 20
  return score
}

export function buildDashboardMetrics(transactions, role = null) {
  const today = new Date()
  const active = transactions.filter((tx) => tx.status !== STATUSES.COMPLETED)

  const totalInvoiceValue = transactions.reduce((sum, tx) => sum + getTransactionAmount(tx), 0)
  const totalInvoiceCount = transactions.length

  const pendingApproval = transactions.filter((tx) => isPendingApproval(tx)).length
  const readyForPayment = transactions.filter((tx) => isReadyForPayment(tx)).length

  const overdueTxs = transactions.filter((tx) => isOverdue(tx, today))
  const overdueValue = overdueTxs.reduce((sum, tx) => sum + getTransactionAmount(tx), 0)
  const overdueCount = overdueTxs.length

  const completedWithTime = transactions
    .filter((tx) => tx.status === STATUSES.COMPLETED)
    .map((tx) => getProcessingDays(tx))
    .filter((d) => d != null)
  const avgProcessingTime = completedWithTime.length
    ? completedWithTime.reduce((a, b) => a + b, 0) / completedWithTime.length
    : 0

  const pipelineTotal = transactions.length || 1
  const pipeline = PIPELINE_STAGES.map((stage) => {
    const count = transactions.filter((tx) => normalizePipelineStage(tx) === stage.key).length
    return {
      ...stage,
      count,
      percentage: Math.round((count / pipelineTotal) * 100),
    }
  })

  const agingByBucket = AGING_BUCKETS.map((bucket) => {
    const matching = transactions.filter((tx) => getAgingBucket(tx, today) === bucket.key)
    return {
      ...bucket,
      count: matching.length,
      value: matching.reduce((sum, tx) => sum + getTransactionAmount(tx), 0),
    }
  })
  const maxAgingValue = Math.max(...agingByBucket.map((b) => b.value), 1)

  const bottleneckCounts = BOTTLENECK_ROLES.map((roleName) => ({
    role: roleName,
    count: transactions.filter((tx) => getBottleneckRole(tx) === roleName).length,
  }))
  const maxBottleneck = Math.max(...bottleneckCounts.map((b) => b.count), 1)

  const customerOverdue = {}
  overdueTxs.forEach((tx) => {
    const customer = tx.customer || 'Unknown'
    customerOverdue[customer] = (customerOverdue[customer] || 0) + getTransactionAmount(tx)
  })
  const topOverdueCustomers = Object.entries(customerOverdue)
    .map(([customer, value]) => ({ customer, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10)
  const maxOverdueCustomer = Math.max(...topOverdueCustomers.map((c) => c.value), 1)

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
      agingDays: getDaysOverdue(tx, today),
      priority: getWatchlistPriority(tx, today),
    }))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 10)

  return {
    kpis: {
      totalInvoiceValue,
      totalInvoiceCount,
      pendingApproval,
      readyForPayment,
      overdueValue,
      overdueCount,
      avgProcessingTime,
    },
    pipeline,
    agingByBucket,
    maxAgingValue,
    bottleneckCounts,
    maxBottleneck,
    topOverdueCustomers,
    maxOverdueCustomer,
    watchlist,
    activeCount: active.length,
  }
}

export function formatCompactCurrency(value, currency = 'IDR') {
  if (value >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toFixed(1)}B`
  }
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1)}M`
  }
  return `Rp ${new Intl.NumberFormat('en-US').format(Math.round(value))}`
}
