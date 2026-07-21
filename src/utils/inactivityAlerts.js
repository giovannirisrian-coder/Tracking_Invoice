import { WORKFLOW_DEPARTMENTS, getCurrentTeam } from './workflow'

/** Max idle time (ms) before a department pending queue raises a warning */
export const INACTIVITY_THRESHOLD_MS = 2 * 24 * 60 * 60 * 1000

/**
 * Departments currently waiting on a transaction.
 * Matches known department names (including multi-word "Marketing & Sales")
 * instead of naively splitting on "&".
 */
export function getWaitingDepartments(transaction) {
  const team = getCurrentTeam(transaction)
  if (!team) return []

  const matched = []
  let remaining = team
  // Prefer longer names first so "Marketing & Sales" is not split into Marketing / Sales
  const departmentsByLength = [...WORKFLOW_DEPARTMENTS].sort((a, b) => b.length - a.length)
  for (const dept of departmentsByLength) {
    if (remaining.includes(dept)) {
      matched.push(dept)
      remaining = remaining.split(dept).join(' ')
    }
  }
  return matched
}

/**
 * Best-effort last activity timestamp for SLA simulation.
 * Prefer approval history dates over runtime-defaulted updatedAt so mock data ages correctly.
 */
export function getLastActivityDate(transaction) {
  if (!transaction) return null

  const history = transaction.approvalHistory || []
  if (history.length) {
    let latest = null
    for (const entry of history) {
      const parsed = parseActivityDate(entry.date)
      if (parsed && (!latest || parsed > latest)) latest = parsed
    }
    if (latest) return latest
  }

  if (transaction.orderDate) {
    const fromOrder = parseActivityDate(transaction.orderDate)
    if (fromOrder) return fromOrder
  }

  const fromCreated = parseActivityDate(transaction.createdAt)
  if (fromCreated) return fromCreated

  return null
}

function parseActivityDate(value) {
  if (!value) return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }
  const raw = String(value).trim()
  if (!raw) return null
  // Date-only strings (YYYY-MM-DD) — treat as local midnight
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const d = new Date(`${raw}T00:00:00`)
    return Number.isNaN(d.getTime()) ? null : d
  }
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? null : d
}

function idleDaysBetween(from, to) {
  const ms = to.getTime() - from.getTime()
  return Math.floor(ms / (24 * 60 * 60 * 1000))
}

/**
 * Build department inactivity warnings for pending requests idle ≥ 2 days.
 * One alert per department that has at least one stale pending item.
 */
export function buildInactivityAlerts(transactions, now = new Date()) {
  const byDepartment = Object.fromEntries(
    WORKFLOW_DEPARTMENTS.map((dept) => [
      dept,
      { department: dept, pendingCount: 0, maxIdleDays: 0, oldestSince: null },
    ])
  )

  for (const tx of transactions || []) {
    const departments = getWaitingDepartments(tx)
    if (!departments.length) continue

    const lastActivity = getLastActivityDate(tx)
    if (!lastActivity) continue

    const idleMs = now.getTime() - lastActivity.getTime()
    if (idleMs < INACTIVITY_THRESHOLD_MS) continue

    const days = idleDaysBetween(lastActivity, now)
    for (const dept of departments) {
      const bucket = byDepartment[dept]
      if (!bucket) continue
      bucket.pendingCount += 1
      if (days > bucket.maxIdleDays) {
        bucket.maxIdleDays = days
        bucket.oldestSince = lastActivity
      }
    }
  }

  return WORKFLOW_DEPARTMENTS.map((dept) => byDepartment[dept])
    .filter((bucket) => bucket.pendingCount > 0)
    .map((bucket) => ({
      id: `inactivity-${bucket.department}`,
      type: 'inactivity',
      department: bucket.department,
      idleDays: bucket.maxIdleDays,
      pendingCount: bucket.pendingCount,
      oldestSince: bucket.oldestSince,
      message: `Warning: No activity in the ${bucket.department} for over 48 hours. Follow-up required.`,
    }))
}

/** Worklist path for the “View Pending Transactions” CTA in the mock email */
export function getPendingWorklistPath(department) {
  return department === 'MSCS' ? '/my-request' : '/my-approval'
}
