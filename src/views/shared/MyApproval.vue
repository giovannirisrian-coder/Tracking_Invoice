<template>
  <TransactionTable
    :rows="filteredTransactions"
    :columns="columns"
    :edit-checker="canEdit"
    :status-resolver="auth.isViewer ? null : resolveStatus"
    :status-options="statusOptions"
    :show-history-action="true"
    @view="goToDetail"
    @edit="goToEdit"
    @history="openHistory"
  />

  <RejectionHistoryModal
    :show="showHistoryModal"
    :title="historyTitle"
    :entries="selectedHistory"
    @close="showHistoryModal = false"
  />
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useTransactionsStore } from '../../stores/transactions'
import TransactionTable from '../../components/common/TransactionTable.vue'
import RejectionHistoryModal from '../../components/common/RejectionHistoryModal.vue'
import {
  canRoleEdit,
  getCompletedDate,
  getMyApprovalDisplayStatus,
  STATUSES,
  WORKFLOW_STAGES,
  APPROVER_KEYS,
  isSalesRole,
  isTreasuryRole,
} from '../../utils/workflow'
import { formatDate, formatDateTime } from '../../utils/formatters'
import { getRejectionHistory } from '../../utils/rejections'

const router = useRouter()
const auth = useAuthStore()
const txStore = useTransactionsStore()
const showHistoryModal = ref(false)
const selectedRow = ref(null)

const approvalStatusOptions = [
  STATUSES.NEED_APPROVAL,
  STATUSES.ON_APPROVAL,
  STATUSES.NEED_REVIEW,
  STATUSES.COMPLETED,
]

const viewerStatusOptions = [
  STATUSES.NEW,
  STATUSES.DRAFT,
  STATUSES.ON_APPROVAL,
  STATUSES.NEED_REVIEW,
  STATUSES.COMPLETED,
]

const statusOptions = computed(() =>
  auth.isViewer ? viewerStatusOptions : approvalStatusOptions
)

const columns = [
  { key: 'month', label: 'Month' },
  { key: 'salesOrder', label: 'Sales Order No.' },
  { key: 'orderDate', label: 'SO Entry Date', format: formatDate },
  { key: 'sapSyncAt', label: 'SAP Sync Date', format: formatDateTime },
  { key: 'deliveryOrder', label: 'Delivery Order' },
  { key: 'customer', label: 'Cust. Name' },
  { key: 'incoterms', label: 'Incoterms' },
  { key: 'country', label: 'Invoice Country' },
  { key: 'invoiceNumber', label: 'Invoice No.' },
  { key: 'vesselName', label: 'Vessel Name' },
  { key: 'billOfLoadingDate', label: 'B/L Date', format: formatDate },
  { key: 'invoiceEntryDate', label: 'Invoice Entry Date', format: formatDate },
  { key: 'status', label: 'Status' },
  {
    key: 'completedDate',
    label: 'Completed Date',
    value: (row) => {
      const date = getCompletedDate(row)
      if (!date) return '-'
      return String(date).includes('T') ? formatDateTime(date) : formatDate(date)
    },
  },
  { key: 'currentTeam', label: 'Current PIC' },
]

const selectedHistory = computed(() => getRejectionHistory(selectedRow.value))
const historyTitle = computed(() =>
  selectedRow.value ? `Rejection History - ${selectedRow.value.salesOrder}` : 'Rejection History'
)

function resolveStatus(row) {
  return getMyApprovalDisplayStatus(auth.actorRole, row)
}

const filteredTransactions = computed(() => {
  const role = auth.actorRole
  return txStore.transactions.filter((tx) => {
    if (isSalesRole(role)) {
      return tx.workflowStage === WORKFLOW_STAGES.SALES ||
        (tx.workflowStage === WORKFLOW_STAGES.PARALLEL && tx.pendingApprovals.includes(APPROVER_KEYS.SALES)) ||
        tx.approvalHistory?.some((h) => isSalesRole(h.role))
    }
    if (role === 'SSU') {
      return [
        WORKFLOW_STAGES.SSU0,
        WORKFLOW_STAGES.SSU1,
        WORKFLOW_STAGES.SSU2,
        WORKFLOW_STAGES.PARALLEL,
        WORKFLOW_STAGES.PARALLEL_EXPORT,
      ].includes(tx.workflowStage) ||
        (tx.status === STATUSES.NEED_REVIEW && tx.workflowStage === WORKFLOW_STAGES.SSU1) ||
        tx.approvalHistory?.some((h) => h.role === 'SSU')
    }
    if (role === 'Tax') {
      return tx.workflowStage === WORKFLOW_STAGES.TAX ||
        tx.approvalHistory?.some((h) => h.role === 'Tax')
    }
    if (isTreasuryRole(role)) {
      return tx.workflowStage === WORKFLOW_STAGES.TREASURY ||
        tx.workflowStage === WORKFLOW_STAGES.TREASURY2 ||
        tx.workflowStage === WORKFLOW_STAGES.COMPLETED ||
        tx.approvalHistory?.some((h) => isTreasuryRole(h.role))
    }
    return true
  })
})

function canEdit(row) {
  if (auth.isViewer) return false
  return canRoleEdit(auth.actorRole, row)
}

function goToDetail(row) {
  router.push(`/transaction/${row.id}`)
}

function goToEdit(row) {
  router.push(`/transaction/${row.id}/edit`)
}

function openHistory(row) {
  selectedRow.value = row
  showHistoryModal.value = true
}
</script>
