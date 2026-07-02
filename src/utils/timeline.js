import {
  WORKFLOW_STAGES,
  STATUSES,
  isDomestic,
  getStageLabel,
} from './workflow'
import { mockUsers } from '../data/mockData'

export const STEP_STATUS = {
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  RECOMMENDED: 'Recommended',
  PENDING: 'Pending',
  NEED_REVIEW: 'Need Review',
  RESUBMITTED: 'Resubmitted',
  COMPLETED: 'Completed',
}

const ROLE_DISPLAY = {
  MSAS: 'MSAS Team',
  Sales: 'Sales Division',
  SSU: 'SSU Team',
  Tax: 'Tax Team',
  Banking: 'Banking Team',
}

function getUserForRole(role) {
  const user = mockUsers.find((u) => u.role === role)
  return user?.name ?? role
}

function formatRoleDisplay(role, subStage = null) {
  const base = ROLE_DISPLAY[role] || role
  if (subStage) return `${base} (${subStage})`
  return `${base} (${role})`
}

function historyActionToStatus(action) {
  const map = {
    Submitted: STEP_STATUS.SUBMITTED,
    Resubmitted: STEP_STATUS.RESUBMITTED,
    Approve: STEP_STATUS.APPROVED,
    Approved: STEP_STATUS.APPROVED,
    Recommended: STEP_STATUS.RECOMMENDED,
    'Need Review': STEP_STATUS.NEED_REVIEW,
    Completed: STEP_STATUS.COMPLETED,
  }
  return map[action] || action
}

function historyEntryToStep(entry) {
  const subStage = entry.subStage || null
  return {
    status: historyActionToStatus(entry.action),
    role: entry.role,
    roleLabel: formatRoleDisplay(entry.role, subStage),
    userName: entry.userName || getUserForRole(entry.role),
    timestamp: entry.date,
    comment: entry.comment || null,
    state: entry.action === 'Need Review' ? 'rejected' : 'completed',
  }
}

function getPendingSteps(transaction) {
  const stage = transaction.workflowStage
  const domestic = isDomestic(transaction.countryCode)
  const steps = []

  if (stage === WORKFLOW_STAGES.PARALLEL) {
    const pending = transaction.pendingApprovals || []
    if (pending.includes('sales')) {
      steps.push({
        status: STEP_STATUS.PENDING,
        role: 'Sales',
        roleLabel: formatRoleDisplay('Sales'),
        userName: getUserForRole('Sales'),
        timestamp: null,
        comment: null,
        state: 'current',
      })
    }
    if (pending.includes('ssu0')) {
      steps.push({
        status: STEP_STATUS.PENDING,
        role: 'SSU',
        roleLabel: formatRoleDisplay('SSU', 'SSU 0'),
        userName: getUserForRole('SSU'),
        timestamp: null,
        comment: null,
        state: 'current',
      })
    }
    return steps
  }

  const stageMap = {
    [WORKFLOW_STAGES.SSU0]: { role: 'SSU', subStage: 'SSU 0' },
    [WORKFLOW_STAGES.SALES]: { role: 'Sales', subStage: null },
    [WORKFLOW_STAGES.SSU1]: { role: 'SSU', subStage: 'SSU I' },
    [WORKFLOW_STAGES.TAX]: { role: 'Tax', subStage: null },
    [WORKFLOW_STAGES.SSU2]: { role: 'SSU', subStage: 'SSU II' },
    [WORKFLOW_STAGES.BANKING]: { role: 'Banking', subStage: null },
  }

  const mapping = stageMap[stage]
  if (mapping) {
    steps.push({
      status: STEP_STATUS.PENDING,
      role: mapping.role,
      roleLabel: formatRoleDisplay(mapping.role, mapping.subStage),
      userName: getUserForRole(mapping.role),
      timestamp: null,
      comment: null,
      state: 'current',
    })
  }

  return steps
}

export function buildApprovalTimeline(transaction) {
  if (!transaction) return []
  if (transaction.status === STATUSES.NEW) return []

  const steps = []

  for (const entry of transaction.approvalHistory || []) {
    steps.push(historyEntryToStep(entry))
  }

  if (transaction.status === STATUSES.ON_APPROVAL) {
    steps.push(...getPendingSteps(transaction))
  }

  if (transaction.status === STATUSES.COMPLETED) {
    const lastEntry = transaction.approvalHistory?.[transaction.approvalHistory.length - 1]
    if (!lastEntry || lastEntry.action !== 'Completed') {
      steps.push({
        status: STEP_STATUS.COMPLETED,
        role: 'Banking',
        roleLabel: formatRoleDisplay('Banking'),
        userName: getUserForRole('Banking'),
        timestamp: transaction.updatedAt?.split('T')[0] || '',
        comment: null,
        state: 'completed',
      })
    }
  }

  if (transaction.status === STATUSES.NEED_REVIEW) {
    if (transaction.workflowStage === WORKFLOW_STAGES.MSAS) {
      steps.push({
        status: STEP_STATUS.PENDING,
        role: 'MSAS',
        roleLabel: formatRoleDisplay('MSAS'),
        userName: getUserForRole('MSAS'),
        timestamp: null,
        comment: 'Awaiting correction and resubmission',
        state: 'current',
      })
    } else if (transaction.workflowStage === WORKFLOW_STAGES.SSU1) {
      steps.push({
        status: STEP_STATUS.PENDING,
        role: 'SSU',
        roleLabel: formatRoleDisplay('SSU', 'SSU I'),
        userName: getUserForRole('SSU'),
        timestamp: null,
        comment: 'Awaiting commercial invoice correction',
        state: 'current',
      })
    }
  }

  return steps
}

export function getTimelineStageSummary(transaction) {
  if (!transaction) return ''
  return getStageLabel(transaction.workflowStage, transaction.pendingApprovals)
}
