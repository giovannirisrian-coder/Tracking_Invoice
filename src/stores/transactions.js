import { defineStore } from 'pinia'
import { ref } from 'vue'
import { mockTransactions, createTransaction } from '../data/mockData'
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
} from '../utils/workflow'

function getSSUSubStageLabel(tx) {
  const stage = tx.workflowStage
  if (stage === WORKFLOW_STAGES.SSU0) return 'SSU 0'
  if (stage === WORKFLOW_STAGES.SSU1) return 'SSU I'
  if (stage === WORKFLOW_STAGES.SSU2) return 'SSU II'
  if (stage === WORKFLOW_STAGES.PARALLEL) return 'SSU 0'
  return null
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

  function createFromSAP(sapData) {
    const transaction = createTransaction({
      ...sapData,
      status: STATUSES.NEW,
      workflowStage: WORKFLOW_STAGES.MSAS,
    })
    transactions.value.unshift(transaction)
    return transaction
  }

  function saveDraft(id, data) {
    return updateTransaction(id, {
      ...data,
      status: STATUSES.DRAFT,
      workflowStage: WORKFLOW_STAGES.MSAS,
    })
  }

  function submitFromMSAS(id, data, userName = null) {
    const current = getById(id)
    if (!current) return null
    const merged = { ...current, ...data }
    const { stage, pendingApprovals } = getInitialStageOnSubmit(merged)
    const isResubmit = current.status === STATUSES.NEED_REVIEW
    const historyEntry = {
      role: 'MSAS',
      action: isResubmit ? 'Resubmitted' : 'Submitted',
      comment: isResubmit ? 'Corrected and resubmitted for approval' : '',
      date: new Date().toISOString().split('T')[0],
      userName,
    }
    const approvalHistory = [...(current.approvalHistory || []), historyEntry]
    return updateTransaction(id, {
      ...data,
      status: STATUSES.ON_APPROVAL,
      workflowStage: stage,
      pendingApprovals,
      returnPath: null,
      correction: null,
      approvalHistory,
    })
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

    if (decision === 'Need Review') {
      const approverKey = role === 'SSU' ? getSSUApproverKey(tx) : mapApproverRoleToKey(role)
      const reviewResult = handleNeedReview(tx, approverKey, correction)
      const reviewUpdates = {
        ...reviewResult,
        approvalHistory,
      }
      if (role === 'Banking') {
        reviewUpdates.clearingIncomingStatus = 'BTF Rejected'
      }
      return updateTransaction(id, reviewUpdates)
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

    if (role === 'Banking' && decision === 'Approve') {
      updates.clearingIncomingStatus = 'BTF Approved'
    }

    return updateTransaction(id, updates)
  }

  return {
    transactions,
    getById,
    updateTransaction,
    createFromSAP,
    saveDraft,
    submitFromMSAS,
    processApproval,
  }
})
