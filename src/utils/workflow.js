/** Permission tiers (User Management Role field) */
export const ROLES = ['Super Admin', 'Admin', 'Viewer']

/** Consolidated departmental nomenclature */
export const DEPT_SALES = 'Sales'
export const DEPT_TREASURY = 'Treasury'

/** Organizational departments (User Management dropdown) */
export const DEPARTMENTS = ['MSCS', DEPT_SALES, 'SSU', 'Tax', DEPT_TREASURY]

/** Departments that map to workflow approval actors */
export const WORKFLOW_DEPARTMENTS = ['MSCS', DEPT_SALES, 'SSU', 'Tax', DEPT_TREASURY]

/** Admin actor roles that use the My Approval worklist */
export const APPROVAL_ACTOR_ROLES = [DEPT_SALES, 'SSU', 'Tax', DEPT_TREASURY]

/** Internal pending-approval / approver keys (not display labels) */
export const APPROVER_KEYS = {
  SALES: 'sales',
  SSU0: 'ssu0',
  SSU1: 'ssu1',
  SSU2: 'ssu2',
  SSU3: 'ssu3',
  MSCS2: 'mscs2',
  TAX: 'tax',
  TREASURY: 'treasury',
  TREASURY2: 'treasury2',
}

/**
 * Treasury II reject correction options.
 * Distinct from Treasury I `correction` routing in handleNeedReview.
 */
export const TREASURY2_CORRECTION = {
  SHIPPING_DOC: 'Shipping Doc',
  COMMERCIAL_INVOICE: 'Commercial Invoice',
  BOTH: 'Shipping Doc and Commercial Invoice',
}

export function getTreasury2CorrectionAssignedTo(correction) {
  if (correction === TREASURY2_CORRECTION.SHIPPING_DOC) return 'MSCS'
  if (correction === TREASURY2_CORRECTION.COMMERCIAL_INVOICE) return 'SSU'
  if (correction === TREASURY2_CORRECTION.BOTH) return 'MSCS and SSU'
  return null
}

const LEGACY_DEPT_MAP = {
  Banking: DEPT_TREASURY,
}

/** Migrate legacy department values to consolidated nomenclature */
export function normalizeDepartment(dept) {
  if (!dept) return dept
  return LEGACY_DEPT_MAP[dept] || dept
}

export function isSalesRole(role) {
  return role === DEPT_SALES
}

export function isTreasuryRole(role) {
  return role === DEPT_TREASURY || role === 'Banking'
}

/**
 * Resolves the workflow actor identity for permission checks.
 * Admin + Department (e.g. Tax) acts as that team node; Viewer/Super Admin have none.
 */
export function getActorRole(user) {
  if (!user || user.role === 'Viewer' || user.role === 'Super Admin') return null
  if (user.role === 'Admin' && WORKFLOW_DEPARTMENTS.includes(user.department)) {
    return user.department
  }
  return null
}

export function isReadOnlyUser(user) {
  return user?.role === 'Viewer'
}

/** Primary worklist route for Viewer users based on assigned department */
export function getViewerWorklistRoute(user) {
  if (!user || user.role !== 'Viewer') return null
  return user.department === 'MSCS' ? 'MyRequest' : 'MyApproval'
}

export function canViewerAccessRoute(user, routeName) {
  const worklistRoute = getViewerWorklistRoute(user)
  if (!worklistRoute) return false
  return routeName === worklistRoute
}

export function getDefaultRouteForUser(user) {
  if (!user) return 'Login'
  if (user.role === 'Super Admin') return 'UserManagement'
  if (user.role === 'Viewer') return 'Dashboard'
  if (user.role === 'Admin') {
    if (user.department === 'MSCS') return 'MyRequest'
    if (APPROVAL_ACTOR_ROLES.includes(user.department)) return 'MyApproval'
    return 'Dashboard'
  }
  return 'Dashboard'
}

/** @deprecated Prefer getDefaultRouteForUser — kept for callers that only have a role string */
export function getDefaultRouteForRole(role) {
  if (role === 'Super Admin') return 'UserManagement'
  if (role === 'Viewer' || role === 'Admin') return 'Dashboard'
  if (role === 'MSCS') return 'MyRequest'
  if (APPROVAL_ACTOR_ROLES.includes(role)) return 'MyApproval'
  return 'Login'
}

export const USER_STATUS = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
}

export const STATUSES = {
  NEW: 'New',
  DRAFT: 'Draft',
  ON_APPROVAL: 'On Approval',
  NEED_APPROVAL: 'Need Approval',
  NEED_REVIEW: 'Rejected',
  COMPLETED: 'Completed',
}

export const WORKFLOW_STAGES = {
  MSCS: 'mscs',
  SALES: 'sales',
  SSU0: 'ssu0',
  PARALLEL: 'parallel',
  SSU1: 'ssu1',
  TAX: 'tax',
  SSU2: 'ssu2',
  TREASURY: 'treasury',
  /** Export-only: parallel MSCS II & SSU III after initial Treasury */
  PARALLEL_EXPORT: 'parallel_export',
  TREASURY2: 'treasury2',
  COMPLETED: 'completed',
}

export const RETURN_PATHS = {
  INITIAL: 'initial_submit',
  TREASURY_DIRECT: 'treasury_direct',
  SSU1_STANDARD: 'ssu1_standard',
}

export function isDomestic(countryCode) {
  return countryCode === 'ID'
}

export function deriveTransactionType(countryCode) {
  return isDomestic(countryCode) ? 'Domestic' : 'Export'
}

export function getInitialStageOnSubmit(transaction) {
  if (transaction.returnPath === RETURN_PATHS.TREASURY_DIRECT) {
    return { stage: WORKFLOW_STAGES.TREASURY, pendingApprovals: [] }
  }
  if (transaction.returnPath === RETURN_PATHS.SSU1_STANDARD) {
    return { stage: WORKFLOW_STAGES.SSU1, pendingApprovals: [] }
  }
  // Domestic (ID): parallel Sales & SSU 0; Export (!ID): SSU 0 only
  if (isDomestic(transaction.countryCode)) {
    return {
      stage: WORKFLOW_STAGES.PARALLEL,
      pendingApprovals: [APPROVER_KEYS.SALES, APPROVER_KEYS.SSU0],
    }
  }
  return { stage: WORKFLOW_STAGES.SSU0, pendingApprovals: [] }
}

export function getNextStageAfterApproval(transaction, approverRole) {
  const stage = transaction.workflowStage
  const domestic = isDomestic(transaction.countryCode)

  if (stage === WORKFLOW_STAGES.PARALLEL) {
    const remaining = transaction.pendingApprovals.filter((r) => r !== approverRole)
    if (remaining.length > 0) {
      return { stage: WORKFLOW_STAGES.PARALLEL, pendingApprovals: remaining }
    }
    return { stage: WORKFLOW_STAGES.SSU1, pendingApprovals: [] }
  }

  if (stage === WORKFLOW_STAGES.SSU0) {
    return { stage: WORKFLOW_STAGES.SSU1, pendingApprovals: [] }
  }

  if (stage === WORKFLOW_STAGES.SALES) {
    return { stage: WORKFLOW_STAGES.SSU1, pendingApprovals: [] }
  }

  if (stage === WORKFLOW_STAGES.SSU1) {
    if (domestic) {
      return { stage: WORKFLOW_STAGES.TAX, pendingApprovals: [] }
    }
    return { stage: WORKFLOW_STAGES.TREASURY, pendingApprovals: [] }
  }

  if (stage === WORKFLOW_STAGES.TAX) {
    return { stage: WORKFLOW_STAGES.SSU2, pendingApprovals: [] }
  }

  if (stage === WORKFLOW_STAGES.SSU2) {
    return { stage: WORKFLOW_STAGES.TREASURY, pendingApprovals: [] }
  }

  if (stage === WORKFLOW_STAGES.TREASURY) {
    // Domestic completes; Export continues to MSCS II & SSU III parallel review
    if (domestic) {
      return { stage: WORKFLOW_STAGES.COMPLETED, pendingApprovals: [] }
    }
    return {
      stage: WORKFLOW_STAGES.PARALLEL_EXPORT,
      pendingApprovals: [APPROVER_KEYS.MSCS2, APPROVER_KEYS.SSU3],
    }
  }

  if (stage === WORKFLOW_STAGES.PARALLEL_EXPORT) {
    const remaining = (transaction.pendingApprovals || []).filter((r) => r !== approverRole)
    if (remaining.length > 0) {
      return { stage: WORKFLOW_STAGES.PARALLEL_EXPORT, pendingApprovals: remaining }
    }
    return { stage: WORKFLOW_STAGES.TREASURY2, pendingApprovals: [] }
  }

  if (stage === WORKFLOW_STAGES.TREASURY2) {
    return { stage: WORKFLOW_STAGES.COMPLETED, pendingApprovals: [] }
  }

  return { stage, pendingApprovals: transaction.pendingApprovals }
}

/** Treasury II reject → route back to selected correction target(s); status becomes Rejected */
export function handleTreasury2Reject(correction) {
  if (correction === TREASURY2_CORRECTION.SHIPPING_DOC) {
    return {
      status: STATUSES.NEED_REVIEW,
      workflowStage: WORKFLOW_STAGES.PARALLEL_EXPORT,
      pendingApprovals: [APPROVER_KEYS.MSCS2],
      correction: null,
    }
  }
  if (correction === TREASURY2_CORRECTION.COMMERCIAL_INVOICE) {
    return {
      status: STATUSES.NEED_REVIEW,
      workflowStage: WORKFLOW_STAGES.PARALLEL_EXPORT,
      pendingApprovals: [APPROVER_KEYS.SSU3],
      correction: null,
    }
  }
  return {
    status: STATUSES.NEED_REVIEW,
    workflowStage: WORKFLOW_STAGES.PARALLEL_EXPORT,
    pendingApprovals: [APPROVER_KEYS.MSCS2, APPROVER_KEYS.SSU3],
    correction: null,
  }
}

export function handleNeedReview(transaction, approverRole, correction = null) {
  const result = {
    status: STATUSES.NEED_REVIEW,
    workflowStage: WORKFLOW_STAGES.MSCS,
    pendingApprovals: [],
    returnPath: RETURN_PATHS.INITIAL,
    correction: null,
  }

  if (approverRole === APPROVER_KEYS.TAX) {
    result.workflowStage = WORKFLOW_STAGES.SSU1
    result.returnPath = RETURN_PATHS.SSU1_STANDARD
    return result
  }

  if (approverRole === APPROVER_KEYS.TREASURY && correction === 'Commercial Invoice') {
    result.workflowStage = WORKFLOW_STAGES.SSU1
    result.returnPath = RETURN_PATHS.SSU1_STANDARD
    result.correction = correction
    return result
  }

  if (approverRole === APPROVER_KEYS.TREASURY && correction === 'Shipping Doc') {
    result.returnPath = RETURN_PATHS.TREASURY_DIRECT
    result.correction = correction
    return result
  }

  return result
}

export function isParallelExportStage(transaction) {
  return transaction?.workflowStage === WORKFLOW_STAGES.PARALLEL_EXPORT
}

/** Treasury II reject returns to MSCS II / SSU III with Rejected status */
export function isTreasury2RejectReturn(transaction) {
  return transaction?.status === STATUSES.NEED_REVIEW && isParallelExportStage(transaction)
}

export function isTreasury2Stage(transaction) {
  return transaction?.workflowStage === WORKFLOW_STAGES.TREASURY2
}

export function isExportPostTreasuryReadOnlyStage(transaction) {
  if (!isParallelExportStage(transaction)) return false
  const pending = transaction.pendingApprovals || []
  return pending.includes(APPROVER_KEYS.MSCS2) || pending.includes(APPROVER_KEYS.SSU3)
}

export function getStageLabel(stage, pendingApprovals = []) {
  const labels = {
    [WORKFLOW_STAGES.MSCS]: 'MSCS',
    [WORKFLOW_STAGES.SALES]: DEPT_SALES,
    [WORKFLOW_STAGES.SSU0]: 'SSU 0',
    [WORKFLOW_STAGES.PARALLEL]: pendingApprovals.length
      ? `Pending: ${pendingApprovals.map(formatRole).join(' & ')}`
      : `${DEPT_SALES} & SSU 0`,
    [WORKFLOW_STAGES.SSU1]: 'SSU I',
    [WORKFLOW_STAGES.TAX]: 'Tax Team',
    [WORKFLOW_STAGES.SSU2]: 'SSU II',
    [WORKFLOW_STAGES.TREASURY]: DEPT_TREASURY,
    [WORKFLOW_STAGES.PARALLEL_EXPORT]: pendingApprovals.length
      ? `Pending: ${pendingApprovals.map(formatRole).join(' & ')}`
      : 'MSCS II & SSU III',
    [WORKFLOW_STAGES.TREASURY2]: 'Treasury II',
    [WORKFLOW_STAGES.COMPLETED]: 'Completed',
  }
  return labels[stage] || stage
}

/**
 * Department(s) currently responsible for the transaction.
 * Keep this status-first so completed requests never retain a stale workflow owner.
 */
export function getCurrentTeam(transaction) {
  if (!transaction) return ''

  const { status, workflowStage } = transaction

  if (status === STATUSES.NEW || status === STATUSES.DRAFT) return 'MSCS'
  if (status === STATUSES.COMPLETED) return ''

  if (status === STATUSES.NEED_REVIEW && workflowStage !== WORKFLOW_STAGES.PARALLEL_EXPORT) {
    return workflowStage === WORKFLOW_STAGES.SSU1 ? 'SSU' : 'MSCS'
  }

  if (
    ![STATUSES.ON_APPROVAL, STATUSES.NEED_APPROVAL].includes(status) &&
    !isTreasury2RejectReturn(transaction)
  ) return ''

  if (workflowStage === WORKFLOW_STAGES.PARALLEL) {
    const pending = transaction.pendingApprovals || []
    const teams = []
    if (pending.includes(APPROVER_KEYS.SALES)) teams.push(DEPT_SALES)
    if (pending.includes(APPROVER_KEYS.SSU0)) teams.push('SSU')
    return teams.join(' & ')
  }

  if (workflowStage === WORKFLOW_STAGES.PARALLEL_EXPORT) {
    const pending = transaction.pendingApprovals || []
    const teams = []
    if (pending.includes(APPROVER_KEYS.MSCS2)) teams.push('MSCS')
    if (pending.includes(APPROVER_KEYS.SSU3)) teams.push('SSU')
    return teams.join(' & ')
  }

  const stageTeams = {
    [WORKFLOW_STAGES.SALES]: DEPT_SALES,
    [WORKFLOW_STAGES.SSU0]: 'SSU',
    [WORKFLOW_STAGES.SSU1]: 'SSU',
    [WORKFLOW_STAGES.TAX]: 'Tax',
    [WORKFLOW_STAGES.SSU2]: 'SSU',
    [WORKFLOW_STAGES.TREASURY]: DEPT_TREASURY,
    [WORKFLOW_STAGES.TREASURY2]: DEPT_TREASURY,
  }

  return stageTeams[workflowStage] || ''
}

/**
 * Archive completion timestamp — only when status is Completed.
 * Prefers an explicit Completed history entry, then the final approval that reached Archive.
 */
export function getCompletedDate(transaction) {
  if (!transaction || transaction.status !== STATUSES.COMPLETED) return null

  const history = transaction.approvalHistory || []
  const completedEntry = [...history].reverse().find((entry) => entry.action === 'Completed')
  if (completedEntry?.date) return completedEntry.date

  const lastEntry = history[history.length - 1]
  if (lastEntry?.date) return lastEntry.date

  return transaction.updatedAt || transaction.completedAt || null
}

function formatRole(role) {
  const map = {
    [APPROVER_KEYS.SALES]: DEPT_SALES,
    [APPROVER_KEYS.SSU0]: 'SSU 0',
    [APPROVER_KEYS.MSCS2]: 'MSCS II',
    [APPROVER_KEYS.SSU3]: 'SSU III',
  }
  return map[role] || role
}

export function getMyApprovalDisplayStatus(role, transaction) {
  if (transaction.status === STATUSES.ON_APPROVAL) {
    return canRoleActOnTransaction(role, transaction)
      ? STATUSES.NEED_APPROVAL
      : STATUSES.ON_APPROVAL
  }
  return transaction.status
}

export function canRoleActOnTransaction(role, transaction) {
  if (transaction.status !== STATUSES.ON_APPROVAL && !isTreasury2RejectReturn(transaction)) return false
  const stage = transaction.workflowStage
  const pending = transaction.pendingApprovals || []

  if (role === 'MSCS') {
    return stage === WORKFLOW_STAGES.PARALLEL_EXPORT && pending.includes(APPROVER_KEYS.MSCS2)
  }
  if (isSalesRole(role)) {
    return stage === WORKFLOW_STAGES.SALES ||
      (stage === WORKFLOW_STAGES.PARALLEL && pending.includes(APPROVER_KEYS.SALES))
  }
  if (role === 'SSU') {
    return [WORKFLOW_STAGES.SSU0, WORKFLOW_STAGES.SSU1, WORKFLOW_STAGES.SSU2].includes(stage) ||
      (stage === WORKFLOW_STAGES.PARALLEL && pending.includes(APPROVER_KEYS.SSU0)) ||
      (stage === WORKFLOW_STAGES.PARALLEL_EXPORT && pending.includes(APPROVER_KEYS.SSU3))
  }
  if (role === 'Tax') return stage === WORKFLOW_STAGES.TAX
  if (isTreasuryRole(role)) {
    return stage === WORKFLOW_STAGES.TREASURY || stage === WORKFLOW_STAGES.TREASURY2
  }
  return false
}

export function getSSUSubStage(transaction) {
  const stage = transaction.workflowStage
  if (stage === WORKFLOW_STAGES.SSU0) return 'SSU 0'
  if (stage === WORKFLOW_STAGES.SSU1) return 'SSU I'
  if (stage === WORKFLOW_STAGES.SSU2) return 'SSU II'
  if (stage === WORKFLOW_STAGES.PARALLEL && transaction.pendingApprovals.includes(APPROVER_KEYS.SSU0)) return 'SSU 0'
  if (stage === WORKFLOW_STAGES.PARALLEL_EXPORT && transaction.pendingApprovals?.includes(APPROVER_KEYS.SSU3)) {
    return 'SSU III'
  }
  return null
}

export function getMSCSSubStage(transaction) {
  if (
    transaction?.workflowStage === WORKFLOW_STAGES.PARALLEL_EXPORT &&
    transaction.pendingApprovals?.includes(APPROVER_KEYS.MSCS2)
  ) {
    return 'MSCS II'
  }
  return null
}

export function getTreasurySubStage(transaction) {
  if (transaction?.workflowStage === WORKFLOW_STAGES.TREASURY2) return 'Treasury II'
  if (transaction?.workflowStage === WORKFLOW_STAGES.TREASURY) return null
  return null
}

export function canMSEdit(transaction) {
  return [STATUSES.NEW, STATUSES.DRAFT, STATUSES.NEED_REVIEW].includes(transaction.status) &&
    (transaction.status !== STATUSES.NEED_REVIEW || transaction.workflowStage === WORKFLOW_STAGES.MSCS)
}

export function canRoleEdit(role, transaction) {
  if (role === 'MSCS') return canMSEdit(transaction)
  if (isSalesRole(role)) return false
  if (role === 'Tax') return canRoleActOnTransaction('Tax', transaction)
  if (isTreasuryRole(role)) return canRoleActOnTransaction(role, transaction)
  if (role === 'SSU') {
    if (transaction.status === STATUSES.NEED_REVIEW && transaction.workflowStage === WORKFLOW_STAGES.SSU1) {
      return true
    }
    return transaction.status === STATUSES.ON_APPROVAL && transaction.workflowStage === WORKFLOW_STAGES.SSU1
  }
  return false
}

export function mapApproverRoleToKey(role, transaction = null) {
  if (role === 'MSCS') {
    if (transaction && isParallelExportStage(transaction)) return APPROVER_KEYS.MSCS2
    return 'mscs'
  }
  if (isSalesRole(role)) return APPROVER_KEYS.SALES
  if (role === 'SSU') return APPROVER_KEYS.SSU0
  if (role === 'Tax') return APPROVER_KEYS.TAX
  if (isTreasuryRole(role)) {
    if (transaction?.workflowStage === WORKFLOW_STAGES.TREASURY2) return APPROVER_KEYS.TREASURY2
    return APPROVER_KEYS.TREASURY
  }
  return role.toLowerCase()
}

export function getSSUApproverKey(transaction) {
  const stage = transaction.workflowStage
  if (stage === WORKFLOW_STAGES.SSU0) return APPROVER_KEYS.SSU0
  if (stage === WORKFLOW_STAGES.SSU1) return APPROVER_KEYS.SSU1
  if (stage === WORKFLOW_STAGES.SSU2) return APPROVER_KEYS.SSU2
  if (stage === WORKFLOW_STAGES.PARALLEL) return APPROVER_KEYS.SSU0
  if (stage === WORKFLOW_STAGES.PARALLEL_EXPORT) return APPROVER_KEYS.SSU3
  return null
}

export function isSSUReadOnlyStage(transaction) {
  const stage = transaction.workflowStage
  return stage === WORKFLOW_STAGES.SSU0 || stage === WORKFLOW_STAGES.SSU2 ||
    (stage === WORKFLOW_STAGES.PARALLEL && transaction.pendingApprovals.includes(APPROVER_KEYS.SSU0)) ||
    (stage === WORKFLOW_STAGES.PARALLEL_EXPORT && transaction.pendingApprovals?.includes(APPROVER_KEYS.SSU3))
}

/** Approve-only Detail stage (no Reject) for Export post-Treasury MSCS II / SSU III */
export function isApproveOnlyDetailStage(transaction) {
  return isParallelExportStage(transaction)
}
