import {
  WORKFLOW_STAGES,
  STATUSES,
  isDomestic,
  getStageLabel,
  DEPT_SALES,
  DEPT_TREASURY,
  APPROVER_KEYS,
  isTreasury2RejectReturn,
} from './workflow'
import { mockUsers } from '../data/mockData'
import { getTimelineRejectionSummary } from './rejections'

export const STEP_STATUS = {
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  RECOMMENDED: 'Recommended',
  PENDING: 'Pending',
  NEED_REVIEW: 'Rejected',
  RESUBMITTED: 'Resubmitted',
  COMPLETED: 'Completed',
}

const ROLE_DISPLAY = {
  MSCS: 'MSCS Team',
  [DEPT_SALES]: 'Sales Division',
  SSU: 'SSU Team',
  Tax: 'Tax Team',
  [DEPT_TREASURY]: 'Treasury Team',
  Banking: 'Treasury Team',
}

function getUserForRole(role) {
  const dept = role === 'Banking' ? DEPT_TREASURY : role
  const user =
    mockUsers.find((u) => u.role === 'Admin' && u.department === dept && u.status === 'Active') ||
    mockUsers.find((u) => u.role === 'Admin' && u.department === dept) ||
    mockUsers.find((u) => u.role === dept)
  return user?.name ?? dept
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
    Reject: STEP_STATUS.NEED_REVIEW,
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
    comment: entry.action === 'Reject'
      ? getTimelineRejectionSummary(entry)
      : (entry.comment || null),
    invoiceNumber: entry.invoiceNumber || null,
    state: entry.action === 'Reject' ? 'rejected' : 'completed',
  }
}

function getPendingSteps(transaction) {
  const stage = transaction.workflowStage
  const steps = []

  if (stage === WORKFLOW_STAGES.PARALLEL) {
    const pending = transaction.pendingApprovals || []
    if (pending.includes(APPROVER_KEYS.SALES)) {
      steps.push({
        status: STEP_STATUS.PENDING,
        role: DEPT_SALES,
        roleLabel: formatRoleDisplay(DEPT_SALES),
        userName: getUserForRole(DEPT_SALES),
        timestamp: null,
        comment: null,
        state: 'current',
      })
    }
    if (pending.includes(APPROVER_KEYS.SSU0)) {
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

  if (stage === WORKFLOW_STAGES.PARALLEL_EXPORT) {
    const pending = transaction.pendingApprovals || []
    if (pending.includes(APPROVER_KEYS.MSCS2)) {
      steps.push({
        status: STEP_STATUS.PENDING,
        role: 'MSCS',
        roleLabel: formatRoleDisplay('MSCS', 'MSCS II'),
        userName: getUserForRole('MSCS'),
        timestamp: null,
        comment: null,
        state: 'current',
      })
    }
    if (pending.includes(APPROVER_KEYS.SSU3)) {
      steps.push({
        status: STEP_STATUS.PENDING,
        role: 'SSU',
        roleLabel: formatRoleDisplay('SSU', 'SSU III'),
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
    [WORKFLOW_STAGES.SALES]: { role: DEPT_SALES, subStage: null },
    [WORKFLOW_STAGES.SSU1]: { role: 'SSU', subStage: 'SSU I' },
    [WORKFLOW_STAGES.TAX]: { role: 'Tax', subStage: null },
    [WORKFLOW_STAGES.SSU2]: { role: 'SSU', subStage: 'SSU II' },
    [WORKFLOW_STAGES.TREASURY]: { role: DEPT_TREASURY, subStage: null },
    [WORKFLOW_STAGES.TREASURY2]: { role: DEPT_TREASURY, subStage: 'Treasury II' },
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

  if (transaction.status === STATUSES.ON_APPROVAL || isTreasury2RejectReturn(transaction)) {
    steps.push(...getPendingSteps(transaction))
  }

  if (transaction.status === STATUSES.COMPLETED) {
    const lastEntry = transaction.approvalHistory?.[transaction.approvalHistory.length - 1]
    if (!lastEntry || lastEntry.action !== 'Completed') {
      steps.push({
        status: STEP_STATUS.COMPLETED,
        role: DEPT_TREASURY,
        roleLabel: formatRoleDisplay(DEPT_TREASURY),
        userName: getUserForRole(DEPT_TREASURY),
        timestamp: transaction.updatedAt?.split('T')[0] || '',
        comment: null,
        state: 'completed',
      })
    }
  }

  if (transaction.status === STATUSES.NEED_REVIEW && !isTreasury2RejectReturn(transaction)) {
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
      const lastReject = [...(transaction.approvalHistory || [])]
        .reverse()
        .find((e) => e.action === 'Reject')
      const pendingComment =
        lastReject?.role === 'Tax'
          ? 'Awaiting SSU I review after Tax rejection'
          : lastReject?.correction === 'Commercial Invoice'
            ? 'Awaiting commercial invoice correction'
            : 'Awaiting SSU I review'
      steps.push({
        status: STEP_STATUS.PENDING,
        role: 'SSU',
        roleLabel: formatRoleDisplay('SSU', 'SSU I'),
        userName: getUserForRole('SSU'),
        timestamp: null,
        comment: pendingComment,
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
  parallel: { label: `${DEPT_SALES} & SSU 0`, icon: 'users' },
  ssu1: { label: 'SSU I', icon: 'cog' },
  tax: { label: 'Tax Review', icon: 'calculator' },
  ssu2: { label: 'SSU II', icon: 'shield-check' },
  treasury: { label: DEPT_TREASURY, icon: 'treasury' },
  parallel_export: { label: 'MSCS II & SSU III', icon: 'users' },
  treasury2: { label: 'Treasury II', icon: 'treasury' },
  archive: { label: 'Archive (Completed)', icon: 'archive' },
}

function buildStepperNodeSequence(transaction) {
  const domestic = isDomestic(transaction.countryCode)
  // Domestic: MSCS → Sales & SSU 0 → SSU I → Tax → SSU II → Treasury → Archive
  // Export:   MSCS → SSU 0 → SSU I → Treasury → MSCS II & SSU III → Treasury II → Archive
  const ids = ['mscs', domestic ? 'parallel' : 'ssu0', 'ssu1']
  if (domestic) {
    ids.push('tax', 'ssu2')
  }
  ids.push('treasury')
  if (!domestic) {
    ids.push('parallel_export', 'treasury2')
  }
  ids.push('archive')
  return ids
}

export function getActiveStepperNodeId(transaction) {
  if (!transaction) return 'mscs'

  const domestic = isDomestic(transaction.countryCode)
  const { status, workflowStage } = transaction

  if (status === STATUSES.NEW || status === STATUSES.DRAFT) return 'mscs'

  if (status === STATUSES.NEED_REVIEW) {
    if (workflowStage === WORKFLOW_STAGES.SSU1) return 'ssu1'
    if (workflowStage === WORKFLOW_STAGES.PARALLEL_EXPORT) return 'parallel_export'
    return 'mscs'
  }

  if (status === STATUSES.COMPLETED) return 'archive'

  const stageToNode = {
    [WORKFLOW_STAGES.MSCS]: 'mscs',
    [WORKFLOW_STAGES.SSU0]: 'ssu0',
    [WORKFLOW_STAGES.SALES]: domestic ? 'parallel' : 'ssu0',
    [WORKFLOW_STAGES.PARALLEL]: 'parallel',
    [WORKFLOW_STAGES.SSU1]: 'ssu1',
    [WORKFLOW_STAGES.TAX]: 'tax',
    [WORKFLOW_STAGES.SSU2]: 'ssu2',
    [WORKFLOW_STAGES.TREASURY]: 'treasury',
    [WORKFLOW_STAGES.PARALLEL_EXPORT]: 'parallel_export',
    [WORKFLOW_STAGES.TREASURY2]: 'treasury2',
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
