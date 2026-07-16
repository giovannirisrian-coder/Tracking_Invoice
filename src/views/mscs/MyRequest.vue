<template>
  <TransactionTable
    :rows="transactions"
    :columns="columns"
    :edit-checker="canEdit"
    :export-config="exportConfig"
    @view="goToDetail"
    @edit="goToEdit"
  />
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useTransactionsStore } from '../../stores/transactions'
import TransactionTable from '../../components/common/TransactionTable.vue'
import { canMSEdit } from '../../utils/workflow'
import { formatDate, formatDateTime } from '../../utils/formatters'

const router = useRouter()
const auth = useAuthStore()
const txStore = useTransactionsStore()

const transactions = computed(() => txStore.transactions)
const columns = [
  { key: 'salesOrder', label: 'Sales Order' },
  { key: 'giDate', label: 'GI Date', format: formatDate },
  { key: 'sapSyncAt', label: 'SAP Sync At', format: formatDateTime },
  { key: 'customer', label: 'Customer' },
  { key: 'processOrder', label: 'Process Order' },
  { key: 'deliveryNumber', label: 'Delivery Number' },
  { key: 'transportOrder', label: 'Transport Order' },
  { key: 'readinessStatus', label: 'Readiness Status' },
  { key: 'invoiceNumber', label: 'Invoice Number' },
  { key: 'transactionType', label: 'Transaction Type' },
  { key: 'status', label: 'Status' },
  { key: 'currentTeam', label: 'Current Team' },
]
const exportConfig = {
  title: 'MSCS My Request',
  filename: 'mscs-my-request',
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
</script>
