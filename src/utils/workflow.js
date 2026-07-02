export const ROLES = ['Admin', 'MSAS', 'Sales', 'SSU', 'Tax', 'Banking']

const DEFAULT_ROUTE_BY_ROLE = {
  Admin: 'UserManagement',
  MSAS: 'MyRequest',
  Sales: 'MyApproval',
  SSU: 'MyApproval',
  Tax: 'MyApproval',
  Banking: 'MyApproval',
}

export function getDefaultRouteForRole(role) {
  return DEFAULT_ROUTE_BY_ROLE[role] ?? 'Login'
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
  NEED_REVIEW: 'Need Review',
  COMPLETED: 'Completed',
}

export const WORKFLOW_STAGES = {
  MSAS: 'msas',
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
    workflowStage: WORKFLOW_STAGES.MSAS,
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
    [WORKFLOW_STAGES.MSAS]: 'MSAS',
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
    (transaction.status !== STATUSES.NEED_REVIEW || transaction.workflowStage === WORKFLOW_STAGES.MSAS)
}

export function canRoleEdit(role, transaction) {
  if (role === 'MSAS') return canMSEdit(transaction)
  if (role === 'Sales') return canRoleActOnTransaction('Sales', transaction)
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
