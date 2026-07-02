<template>
  <TransactionTable
    :rows="transactions"
    :edit-checker="canEdit"
    @view="goToDetail"
    @edit="goToEdit"
  />
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useTransactionsStore } from '../../stores/transactions'
import TransactionTable from '../../components/common/TransactionTable.vue'
import { canMSEdit } from '../../utils/workflow'

const router = useRouter()
const txStore = useTransactionsStore()

const transactions = computed(() => txStore.transactions)

function canEdit(row) {
  return canMSEdit(row)
}

function goToDetail(row) {
  router.push(`/transaction/${row.id}`)
}

function goToEdit(row) {
  router.push(`/transaction/${row.id}/edit`)
}
</script>
