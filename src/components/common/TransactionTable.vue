<template>
  <div class="transaction-table-wrapper">
    <SearchFilter
      v-model:search="search"
      v-model:status-filter="statusFilter"
      v-model:type-filter="typeFilter"
      :status-options="statusOptions"
      :type-options="typeOptions"
    />
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key">{{ col.label }}</th>
            <th v-if="showActions">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="filteredRows.length === 0">
            <td :colspan="columns.length + (showActions ? 1 : 0)" class="empty-row">
              No records found
            </td>
          </tr>
          <tr v-for="row in filteredRows" :key="row.id">
            <td v-for="col in columns" :key="col.key">
              <StatusBadge v-if="col.key === 'status'" :status="row.status" />
              <span v-else>{{ formatCell(row, col) }}</span>
            </td>
            <td v-if="showActions" class="actions-cell">
              <button class="action-btn view" title="View Detail" @click="$emit('view', row)">
                <svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/><path fill-rule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clip-rule="evenodd"/></svg>
              </button>
              <button
                v-if="canEdit(row)"
                class="action-btn edit"
                title="Edit"
                @click="$emit('edit', row)"
              >
                <svg viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"/></svg>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import SearchFilter from '../common/SearchFilter.vue'
import StatusBadge from '../common/StatusBadge.vue'
import { formatNumber } from '../../utils/formatters'

const props = defineProps({
  rows: { type: Array, required: true },
  showActions: { type: Boolean, default: true },
  editChecker: { type: Function, default: () => false },
})

defineEmits(['view', 'edit'])

const search = ref('')
const statusFilter = ref('')
const typeFilter = ref('')

const statusOptions = ['New', 'Draft', 'On Approval', 'Need Review', 'Completed']
const typeOptions = ['Domestic', 'Export']

const columns = [
  { key: 'salesOrder', label: 'Sales Order' },
  { key: 'customer', label: 'Customer' },
  { key: 'processOrder', label: 'Process Order' },
  { key: 'deliveryNumber', label: 'Delivery Number' },
  { key: 'transportOrder', label: 'Transport Order' },
  { key: 'readinessStatus', label: 'Readiness Status' },
  { key: 'invoiceNumber', label: 'Invoice Number' },
  { key: 'transactionType', label: 'Transaction Type' },
  { key: 'status', label: 'Status' },
]

const filteredRows = computed(() => {
  let result = props.rows
  if (statusFilter.value) {
    result = result.filter((r) => r.status === statusFilter.value)
  }
  if (typeFilter.value) {
    result = result.filter((r) => r.transactionType === typeFilter.value)
  }
  if (search.value) {
    const q = search.value.toLowerCase()
    result = result.filter((r) =>
      columns.some((col) => {
        const val = r[col.key]
        return val && String(val).toLowerCase().includes(q)
      })
    )
  }
  return result
})

function formatCell(row, col) {
  const val = row[col.key]
  if (val == null || val === '') return '-'
  return val
}

function canEdit(row) {
  return props.editChecker(row)
}
</script>

<style scoped>
.table-container {
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e5e7eb;
  overflow-x: auto;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.data-table th {
  background: #f9fafb;
  padding: 0.75rem 1rem;
  text-align: left;
  font-weight: 600;
  color: #374151;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
}
.data-table td {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #f3f4f6;
  color: #4b5563;
  white-space: nowrap;
}
.data-table tbody tr:hover { background: #f9fafb; }
.empty-row {
  text-align: center;
  padding: 2rem !important;
  color: #9ca3af;
}
.actions-cell {
  display: flex;
  gap: 0.375rem;
}
.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border: none;
  border-radius: 0.375rem;
  cursor: pointer;
  transition: background 0.15s;
}
.action-btn svg { width: 1rem; height: 1rem; }
.action-btn.view { background: #eff6ff; color: #2563eb; }
.action-btn.view:hover { background: #dbeafe; }
.action-btn.edit { background: #f0fdf4; color: #16a34a; }
.action-btn.edit:hover { background: #dcfce7; }
</style>
