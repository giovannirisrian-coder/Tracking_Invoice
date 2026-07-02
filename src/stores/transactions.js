import { defineStore } from 'pinia'
import { ref } from 'vue'
import { mockTransactions } from '../data/mockData'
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

  function saveDraft(id, data) {
    return updateTransaction(id, {
      ...data,
      status: STATUSES.DRAFT,
      workflowStage: WORKFLOW_STAGES.MSAS,
    })
  }

  function submitFromMSAS(id, data) {
    const current = getById(id)
    const merged = { ...current, ...data }
    const { stage, pendingApprovals } = getInitialStageOnSubmit(merged)
    return updateTransaction(id, {
      ...data,
      status: STATUSES.ON_APPROVAL,
      workflowStage: stage,
      pendingApprovals,
      returnPath: null,
      correction: null,
    })
  }

  function processApproval(id, { role, decision, comment, correction }) {
    const tx = getById(id)
    if (!tx) return null

    const historyEntry = {
      role,
      action: decision,
      comment: comment || '',
      date: new Date().toISOString().split('T')[0],
      correction: correction || null,
    }
    const approvalHistory = [...(tx.approvalHistory || []), historyEntry]

    if (decision === 'Need Review') {
      const approverKey = role === 'SSU' ? getSSUApproverKey(tx) : mapApproverRoleToKey(role)
      const reviewResult = handleNeedReview(tx, approverKey, correction)
      return updateTransaction(id, {
        ...reviewResult,
        approvalHistory,
      })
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
      updates.clearingIncomingStatus = 'BTF Approved'
    } else {
      updates.status = STATUSES.ON_APPROVAL
    }

    return updateTransaction(id, updates)
  }

  return {
    transactions,
    getById,
    updateTransaction,
    saveDraft,
    submitFromMSAS,
    processApproval,
  }
})
