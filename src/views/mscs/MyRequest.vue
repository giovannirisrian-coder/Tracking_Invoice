<template>
  <TransactionTable
    :rows="transactions"
    :columns="columns"
    :edit-checker="canEdit"
    :status-resolver="resolveStatus"
    :status-options="statusOptions"
    :export-config="exportConfig"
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
  canMSEdit,
  canRoleActOnTransaction,
  getMyApprovalDisplayStatus,
  STATUSES,
} from '../../utils/workflow'
import { formatDate, formatDateTime } from '../../utils/formatters'
import { getRejectionHistory } from '../../utils/rejections'

const router = useRouter()
const auth = useAuthStore()
const txStore = useTransactionsStore()
const showHistoryModal = ref(false)
const selectedRow = ref(null)

const transactions = computed(() => txStore.transactions)
const statusOptions = [
  STATUSES.NEW,
  STATUSES.DRAFT,
  STATUSES.NEED_APPROVAL,
  STATUSES.ON_APPROVAL,
  STATUSES.NEED_REVIEW,
  STATUSES.COMPLETED,
]
const columns = [
  { key: 'salesOrder', label: 'Sales Order' },
  { key: 'giDate', label: 'GI Date', format: formatDate },
  { key: 'sapSyncAt', label: 'SAP Sync At', format: formatDateTime },
  { key: 'customer', label: 'Customer' },
  { key: 'processOrder', label: 'Process Order' },
  { key: 'deliveryNumber', label: 'Delivery Number' },
  { key: 'transportOrder', label: 'Transport Order' },
  { key: 'invoiceNumber', label: 'Invoice Number' },
  { key: 'transactionType', label: 'Transaction Type' },
  { key: 'status', label: 'Status' },
  { key: 'currentTeam', label: 'Current Team' },
]
const exportConfig = {
  title: 'MSCS My Request',
  filename: 'mscs-my-request',
}
const selectedHistory = computed(() => getRejectionHistory(selectedRow.value))
const historyTitle = computed(() =>
  selectedRow.value ? `Rejection History - ${selectedRow.value.salesOrder}` : 'Rejection History'
)

function resolveStatus(row) {
  if (auth.isViewer) return row.status
  if (canRoleActOnTransaction('MSCS', row)) {
    return getMyApprovalDisplayStatus('MSCS', row)
  }
  return row.status
}

function canEdit(row) {
  if (auth.isViewer) return false
  return canMSEdit(row)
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
