import { defineStore } from 'pinia'
import { ref } from 'vue'
import { mockTransactions, createTransaction } from '../data/mockData'
import { useUsersStore } from './users'
import {
  STATUSES,
  WORKFLOW_STAGES,
  RETURN_PATHS,
  deriveTransactionType,
  getInitialStageOnSubmit,
  getNextStageAfterApproval,
  handleNeedReview,
  mapApproverRoleToKey,
  getSSUApproverKey,
  isSSUReadOnlyStage,
  isTreasuryRole,
} from '../utils/workflow'

function getSSUSubStageLabel(tx) {
  const stage = tx.workflowStage
  if (stage === WORKFLOW_STAGES.SSU0) return 'SSU 0'
  if (stage === WORKFLOW_STAGES.SSU1) return 'SSU I'
  if (stage === WORKFLOW_STAGES.SSU2) return 'SSU II'
  if (stage === WORKFLOW_STAGES.PARALLEL) return 'SSU 0'
  return null
}

function recordFlowActivity(userName, activity, transaction) {
  if (!userName || !activity || !transaction) return
  const requestReference = transaction.salesOrder ? ` ${transaction.salesOrder}` : ''
  useUsersStore().recordActivityByUserName(userName, `${activity}${requestReference}`)
}

export const useTransactionsStore = defineStore('transactions', () => {
  const transactions = ref([...mockTransactions])

  function getById(id) {
    return transactions.value.find((t) => t.id === id)
  }

  function updateTransaction(id, data) {
    const idx = transactions.value.findIndex((t) => t.id === id)
    if (idx === -1) return null
    const updated = {
      ...transactions.value[idx],
      ...data,
      transactionType: deriveTransactionType(
        data.countryCode ?? transactions.value[idx].countryCode
      ),
      updatedAt: new Date().toISOString(),
    }
    transactions.value[idx] = updated
    return updated
  }

  function createFromSAP(sapData, userName = null) {
    const transaction = createTransaction({
      ...sapData,
      sapSyncAt: sapData.sapSyncAt ?? new Date().toISOString(),
      status: STATUSES.NEW,
      workflowStage: WORKFLOW_STAGES.MSCS,
    })
    transactions.value.unshift(transaction)
    recordFlowActivity(userName, 'Created request', transaction)
    return transaction
  }

  function saveDraft(id, data, userName = null) {
    const result = updateTransaction(id, {
      ...data,
      status: STATUSES.DRAFT,
      workflowStage: WORKFLOW_STAGES.MSCS,
    })
    if (result) {
      recordFlowActivity(userName, 'Saved draft request', result)
    }
    return result
  }

  function submitFromMSCS(id, data, userName = null) {
    const current = getById(id)
    if (!current) return null
    const merged = { ...current, ...data }
    const { stage, pendingApprovals } = getInitialStageOnSubmit(merged)
    const isResubmit = current.status === STATUSES.NEED_REVIEW
    const historyEntry = {
      role: 'MSCS',
      action: isResubmit ? 'Resubmitted' : 'Submitted',
      comment: isResubmit ? 'Corrected and resubmitted for approval' : '',
      date: new Date().toISOString().split('T')[0],
      userName,
    }
    const approvalHistory = [...(current.approvalHistory || []), historyEntry]
    const result = updateTransaction(id, {
      ...data,
      status: STATUSES.ON_APPROVAL,
      workflowStage: stage,
      pendingApprovals,
      returnPath: null,
      correction: null,
      approvalHistory,
    })
    if (result) {
      recordFlowActivity(
        userName,
        isResubmit ? 'Resubmitted request' : 'Submitted request',
        result
      )
    }
    return result
  }

  function processApproval(id, { role, decision, comment, correction, userName = null }) {
    const tx = getById(id)
    if (!tx) return null

    const historyEntry = {
      role,
      action: decision,
      comment: comment || '',
      date: new Date().toISOString().split('T')[0],
      correction: correction || null,
      subStage: role === 'SSU' ? getSSUSubStageLabel(tx) : null,
      userName,
    }
    const approvalHistory = [...(tx.approvalHistory || []), historyEntry]

    if (decision === 'Reject') {
      const approverKey = role === 'SSU' ? getSSUApproverKey(tx) : mapApproverRoleToKey(role)
      const reviewResult = handleNeedReview(tx, approverKey, correction)
      const reviewUpdates = {
        ...reviewResult,
        approvalHistory,
      }
      if (isTreasuryRole(role)) {
        reviewUpdates.clearingIncomingStatus = 'BTF Rejected'
      }
      const result = updateTransaction(id, reviewUpdates)
      if (result) {
        recordFlowActivity(userName, 'Rejected request', result)
      }
      return result
    }

    const approverKey = role === 'SSU' ? getSSUApproverKey(tx) : mapApproverRoleToKey(role)
    const { stage, pendingApprovals } = getNextStageAfterApproval(tx, approverKey)

    const updates = {
      workflowStage: stage,
      pendingApprovals,
      approvalHistory,
    }

    if (stage === WORKFLOW_STAGES.COMPLETED) {
      updates.status = STATUSES.COMPLETED
    } else {
      updates.status = STATUSES.ON_APPROVAL
    }

    if (isTreasuryRole(role) && decision === 'Approve') {
      updates.clearingIncomingStatus = 'BTF Approved'
    }

    const result = updateTransaction(id, updates)
    if (result && decision === 'Approve' && userName) {
      const activityType = role === 'SSU' && isSSUReadOnlyStage(tx) ? 'Verified' : 'Approved'
      recordFlowActivity(userName, `${activityType} request`, result)
    }
    return result
  }

  return {
    transactions,
    getById,
    updateTransaction,
    createFromSAP,
    saveDraft,
    submitFromMSCS,
    processApproval,
  }
})
