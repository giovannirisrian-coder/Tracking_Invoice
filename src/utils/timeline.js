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
  MSCS: 'MSCS Team',
  Sales: 'Sales Division',
  SSU: 'SSU Team',
  Tax: 'Tax Team',
  Banking: 'Banking Team',
}

function getUserForRole(role) {
  const user =
    mockUsers.find((u) => u.role === 'Admin' && u.department === role && u.status === 'Active') ||
    mockUsers.find((u) => u.role === 'Admin' && u.department === role) ||
    mockUsers.find((u) => u.role === role)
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
    if (transaction.workflowStage === WORKFLOW_STAGES.MSCS) {
      steps.push({
        status: STEP_STATUS.PENDING,
        role: 'MSCS',
        roleLabel: formatRoleDisplay('MSCS'),
        userName: getUserForRole('MSCS'),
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

export const STEPPER_NODE_STATE = {
  COMPLETED: 'completed',
  ACTIVE: 'active',
  UPCOMING: 'upcoming',
}

const STEPPER_NODE_DEFS = {
  mscs: { label: 'MSCS Submission', icon: 'document' },
  ssu0: { label: 'SSU 0', icon: 'shield' },
  parallel: { label: 'Sales & SSU 0', icon: 'users' },
  ssu1: { label: 'SSU I', icon: 'cog' },
  tax: { label: 'Tax Review', icon: 'calculator' },
  ssu2: { label: 'SSU II', icon: 'shield-check' },
  banking: { label: 'Banking', icon: 'bank' },
  archive: { label: 'Archive (Completed)', icon: 'archive' },
}

function buildStepperNodeSequence(transaction) {
  const domestic = isDomestic(transaction.countryCode)
  const ids = ['mscs', domestic ? 'ssu0' : 'parallel', 'ssu1']
  if (domestic) {
    ids.push('tax', 'ssu2')
  }
  ids.push('banking', 'archive')
  return ids
}

export function getActiveStepperNodeId(transaction) {
  if (!transaction) return 'mscs'

  const domestic = isDomestic(transaction.countryCode)
  const { status, workflowStage } = transaction

  if (status === STATUSES.NEW || status === STATUSES.DRAFT) return 'mscs'

  if (status === STATUSES.NEED_REVIEW) {
    if (workflowStage === WORKFLOW_STAGES.SSU1) return 'ssu1'
    return 'mscs'
  }

  if (status === STATUSES.COMPLETED) return 'archive'

  const stageToNode = {
    [WORKFLOW_STAGES.MSCS]: 'mscs',
    [WORKFLOW_STAGES.SSU0]: 'ssu0',
    [WORKFLOW_STAGES.SALES]: domestic ? 'ssu0' : 'parallel',
    [WORKFLOW_STAGES.PARALLEL]: domestic ? 'ssu0' : 'parallel',
    [WORKFLOW_STAGES.SSU1]: 'ssu1',
    [WORKFLOW_STAGES.TAX]: 'tax',
    [WORKFLOW_STAGES.SSU2]: 'ssu2',
    [WORKFLOW_STAGES.BANKING]: 'banking',
    [WORKFLOW_STAGES.COMPLETED]: 'archive',
  }

  return stageToNode[workflowStage] || 'mscs'
}

export function buildWorkflowStepper(transaction) {
  if (!transaction) return []

  const nodeIds = buildStepperNodeSequence(transaction)
  const activeId = getActiveStepperNodeId(transaction)
  const activeIndex = nodeIds.indexOf(activeId)
  const isFullyCompleted = transaction.status === STATUSES.COMPLETED

  return nodeIds.map((id, index) => {
    const def = STEPPER_NODE_DEFS[id]
    let state = STEPPER_NODE_STATE.UPCOMING
    if (isFullyCompleted) {
      state = STEPPER_NODE_STATE.COMPLETED
    } else if (index < activeIndex) {
      state = STEPPER_NODE_STATE.COMPLETED
    } else if (index === activeIndex) {
      state = STEPPER_NODE_STATE.ACTIVE
    }

    return {
      id,
      label: def.label,
      icon: def.icon,
      state,
    }
  })
}
