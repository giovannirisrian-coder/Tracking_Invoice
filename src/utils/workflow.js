/** Permission tiers (User Management Role field) */
export const ROLES = ['Super Admin', 'Admin', 'Viewer']

/** Organizational departments (includes UI placeholders Treasury & Marketing) */
export const DEPARTMENTS = ['MSCS', 'Sales', 'SSU', 'Tax', 'Banking', 'Treasury', 'Marketing']

/** Departments that map to workflow approval actors */
export const WORKFLOW_DEPARTMENTS = ['MSCS', 'Sales', 'SSU', 'Tax', 'Banking']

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
    if (['Sales', 'SSU', 'Tax', 'Banking'].includes(user.department)) return 'MyApproval'
    return 'Dashboard'
  }
  return 'Dashboard'
}

/** @deprecated Prefer getDefaultRouteForUser — kept for callers that only have a role string */
export function getDefaultRouteForRole(role) {
  if (role === 'Super Admin') return 'UserManagement'
  if (role === 'Viewer' || role === 'Admin') return 'Dashboard'
  if (role === 'MSCS') return 'MyRequest'
  if (['Sales', 'SSU', 'Tax', 'Banking'].includes(role)) return 'MyApproval'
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
  BANKING: 'banking',
  COMPLETED: 'completed',
}

export const RETURN_PATHS = {
  INITIAL: 'initial_submit',
  BANKING_DIRECT: 'banking_direct',
  SSU1_STANDARD: 'ssu1_standard',
}

export function isDomestic(countryCode) {
  return countryCode === 'ID'
}

export function deriveTransactionType(countryCode) {
  return isDomestic(countryCode) ? 'Domestic' : 'Export'
}

export function getInitialStageOnSubmit(transaction) {
  if (transaction.returnPath === RETURN_PATHS.BANKING_DIRECT) {
    return { stage: WORKFLOW_STAGES.BANKING, pendingApprovals: [] }
  }
  if (transaction.returnPath === RETURN_PATHS.SSU1_STANDARD) {
    return { stage: WORKFLOW_STAGES.SSU1, pendingApprovals: [] }
  }
  if (isDomestic(transaction.countryCode)) {
    return { stage: WORKFLOW_STAGES.SSU0, pendingApprovals: [] }
  }
  return {
    stage: WORKFLOW_STAGES.PARALLEL,
    pendingApprovals: ['sales', 'ssu0'],
  }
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
    return { stage: WORKFLOW_STAGES.BANKING, pendingApprovals: [] }
  }

  if (stage === WORKFLOW_STAGES.TAX) {
    return { stage: WORKFLOW_STAGES.SSU2, pendingApprovals: [] }
  }

  if (stage === WORKFLOW_STAGES.SSU2) {
    return { stage: WORKFLOW_STAGES.BANKING, pendingApprovals: [] }
  }

  if (stage === WORKFLOW_STAGES.BANKING) {
    return { stage: WORKFLOW_STAGES.COMPLETED, pendingApprovals: [] }
  }

  return { stage, pendingApprovals: transaction.pendingApprovals }
}

export function handleNeedReview(transaction, approverRole, correction = null) {
  const result = {
    status: STATUSES.NEED_REVIEW,
    workflowStage: WORKFLOW_STAGES.MSCS,
    pendingApprovals: [],
    returnPath: RETURN_PATHS.INITIAL,
    correction: null,
  }

  if (approverRole === 'banking' && correction === 'Commercial Invoice') {
    result.workflowStage = WORKFLOW_STAGES.SSU1
    result.returnPath = RETURN_PATHS.SSU1_STANDARD
    result.correction = correction
    return result
  }

  if (approverRole === 'banking' && correction === 'Shipping Doc') {
    result.returnPath = RETURN_PATHS.BANKING_DIRECT
    result.correction = correction
    return result
  }

  return result
}

export function getStageLabel(stage, pendingApprovals = []) {
  const labels = {
    [WORKFLOW_STAGES.MSCS]: 'MSCS',
    [WORKFLOW_STAGES.SALES]: 'Sales',
    [WORKFLOW_STAGES.SSU0]: 'SSU 0',
    [WORKFLOW_STAGES.PARALLEL]: pendingApprovals.length
      ? `Pending: ${pendingApprovals.map(formatRole).join(' & ')}`
      : 'Sales & SSU 0',
    [WORKFLOW_STAGES.SSU1]: 'SSU I',
    [WORKFLOW_STAGES.TAX]: 'Tax Team',
    [WORKFLOW_STAGES.SSU2]: 'SSU II',
    [WORKFLOW_STAGES.BANKING]: 'Banking',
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

  if (status === STATUSES.NEED_REVIEW) {
    return workflowStage === WORKFLOW_STAGES.SSU1 ? 'SSU' : 'MSCS'
  }

  if (![STATUSES.ON_APPROVAL, STATUSES.NEED_APPROVAL].includes(status)) return ''

  if (workflowStage === WORKFLOW_STAGES.PARALLEL) {
    const pending = transaction.pendingApprovals || []
    const teams = []
    if (pending.includes('sales')) teams.push('Sales')
    if (pending.includes('ssu0')) teams.push('SSU')
    return teams.join(' & ')
  }

  const stageTeams = {
    [WORKFLOW_STAGES.SALES]: 'Sales',
    [WORKFLOW_STAGES.SSU0]: 'SSU',
    [WORKFLOW_STAGES.SSU1]: 'SSU',
    [WORKFLOW_STAGES.TAX]: 'Tax',
    [WORKFLOW_STAGES.SSU2]: 'SSU',
    [WORKFLOW_STAGES.BANKING]: 'Banking',
  }

  return stageTeams[workflowStage] || ''
}

function formatRole(role) {
  const map = { sales: 'Sales', ssu0: 'SSU 0' }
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
  if (transaction.status !== STATUSES.ON_APPROVAL) return false
  const stage = transaction.workflowStage

  if (role === 'Sales') {
    return stage === WORKFLOW_STAGES.SALES ||
      (stage === WORKFLOW_STAGES.PARALLEL && transaction.pendingApprovals.includes('sales'))
  }
  if (role === 'SSU') {
    return [WORKFLOW_STAGES.SSU0, WORKFLOW_STAGES.SSU1, WORKFLOW_STAGES.SSU2].includes(stage) ||
      (stage === WORKFLOW_STAGES.PARALLEL && transaction.pendingApprovals.includes('ssu0'))
  }
  if (role === 'Tax') return stage === WORKFLOW_STAGES.TAX
  if (role === 'Banking') return stage === WORKFLOW_STAGES.BANKING
  return false
}

export function getSSUSubStage(transaction) {
  const stage = transaction.workflowStage
  if (stage === WORKFLOW_STAGES.SSU0) return 'SSU 0'
  if (stage === WORKFLOW_STAGES.SSU1) return 'SSU I'
  if (stage === WORKFLOW_STAGES.SSU2) return 'SSU II'
  if (stage === WORKFLOW_STAGES.PARALLEL && transaction.pendingApprovals.includes('ssu0')) return 'SSU 0'
  return null
}

export function canMSEdit(transaction) {
  return [STATUSES.NEW, STATUSES.DRAFT, STATUSES.NEED_REVIEW].includes(transaction.status) &&
    (transaction.status !== STATUSES.NEED_REVIEW || transaction.workflowStage === WORKFLOW_STAGES.MSCS)
}

export function canRoleEdit(role, transaction) {
  if (role === 'MSCS') return canMSEdit(transaction)
  if (role === 'Sales') return false
  if (role === 'Tax') return canRoleActOnTransaction('Tax', transaction)
  if (role === 'Banking') return canRoleActOnTransaction('Banking', transaction)
  if (role === 'SSU') {
    if (transaction.status === STATUSES.NEED_REVIEW && transaction.workflowStage === WORKFLOW_STAGES.SSU1) {
      return true
    }
    return transaction.status === STATUSES.ON_APPROVAL && transaction.workflowStage === WORKFLOW_STAGES.SSU1
  }
  return false
}

export function mapApproverRoleToKey(role) {
  if (role === 'Sales') return 'sales'
  if (role === 'SSU') return 'ssu0'
  if (role === 'Tax') return 'tax'
  if (role === 'Banking') return 'banking'
  return role.toLowerCase()
}

export function getSSUApproverKey(transaction) {
  const stage = transaction.workflowStage
  if (stage === WORKFLOW_STAGES.SSU0) return 'ssu0'
  if (stage === WORKFLOW_STAGES.SSU1) return 'ssu1'
  if (stage === WORKFLOW_STAGES.SSU2) return 'ssu2'
  if (stage === WORKFLOW_STAGES.PARALLEL) return 'ssu0'
  return null
}

export function isSSUReadOnlyStage(transaction) {
  const stage = transaction.workflowStage
  return stage === WORKFLOW_STAGES.SSU0 || stage === WORKFLOW_STAGES.SSU2 ||
    (stage === WORKFLOW_STAGES.PARALLEL && transaction.pendingApprovals.includes('ssu0'))
}
