<template>
  <div class="transaction-table-wrapper">
    <div v-if="exportConfig" class="table-toolbar">
      <div class="export-actions">
        <button
          type="button"
          class="export-btn excel"
          :disabled="filteredRows.length === 0"
          title="Export current list to Excel"
          @click="handleExportExcel"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M3 3a1 1 0 011-1h4a1 1 0 011 1v2h2V3a1 1 0 011-1h4a1 1 0 011 1v14a1 1 0 01-1 1h-4a1 1 0 01-1-1v-2H9v2a1 1 0 01-1 1H4a1 1 0 01-1-1V3zm6 10V7h2v6H9zm-4 2h2V5H5v10zm10 0h-2V5h2v10z"/>
          </svg>
          <span>Export to Excel</span>
        </button>
        <button
          type="button"
          class="export-btn pdf"
          :disabled="filteredRows.length === 0"
          title="Export current list to PDF"
          @click="handleExportPdf"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fill-rule="evenodd" d="M4 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V8.414A2 2 0 0013.414 7L9 2.586A2 2 0 007.586 2H4zm4 6a1 1 0 011-1h.01a1 1 0 110 2H9a1 1 0 01-1-1zm-2 3a1 1 0 100 2h6a1 1 0 100-2H6zm0 3a1 1 0 100 2h4a1 1 0 100-2H6z" clip-rule="evenodd"/>
          </svg>
          <span>Export to PDF</span>
        </button>
      </div>
      <span class="export-summary">{{ filteredRows.length }} request{{ filteredRows.length === 1 ? '' : 's' }}</span>
    </div>
    <SearchFilter
      v-model:search="search"
      v-model:status-filter="statusFilter"
      v-model:type-filter="typeFilter"
      :status-options="resolvedStatusOptions"
      :type-options="typeOptions"
    />
    <div class="table-container">
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th class="expand-col"></th>
              <th v-for="col in columns" :key="col.key">{{ col.label }}</th>
              <th v-if="showActions">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredRows.length === 0">
              <td :colspan="columns.length + (showActions ? 2 : 1)" class="empty-row">
                No records found
              </td>
            </tr>
            <template v-for="row in paginatedRows" :key="row.id">
              <tr
                class="data-row"
                :class="{ 'row-expanded': isExpanded(row.id) }"
                @click="toggleExpand(row.id)"
              >
                <td class="expand-cell" @click.stop="toggleExpand(row.id)">
                  <button
                    class="expand-btn"
                    :class="{ expanded: isExpanded(row.id) }"
                    :title="isExpanded(row.id) ? 'Collapse timeline' : 'Expand timeline'"
                    :aria-expanded="isExpanded(row.id)"
                  >
                    <svg viewBox="0 0 20 20" fill="currentColor">
                      <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd"/>
                    </svg>
                  </button>
                </td>
                <td v-for="col in columns" :key="col.key">
                  <StatusBadge v-if="col.key === 'status'" :status="getDisplayStatus(row)" />
                  <span v-else-if="col.key === 'currentTeam'" class="current-team">
                    {{ getCurrentTeam(row) }}
                  </span>
                  <span v-else>{{ formatCell(row, col) }}</span>
                </td>
                <td v-if="showActions" class="actions-cell" @click.stop>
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
                  <button
                    v-if="showHistoryAction && hasRejectedHistory(row)"
                    class="action-btn history"
                    title="View Rejection History"
                    @click="$emit('history', row)"
                  >
                    <svg viewBox="0 0 20 20" fill="currentColor">
                      <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.5 2.5a1 1 0 001.414-1.414L11 9.586V6z" clip-rule="evenodd"/>
                    </svg>
                  </button>
                </td>
              </tr>
              <tr v-if="isExpanded(row.id)" class="timeline-row">
                <td :colspan="columns.length + (showActions ? 2 : 1)">
                  <ApprovalTimeline :transaction="row" />
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
      <TablePagination
        :current-page="currentPage"
        :total-pages="totalPages"
        :total-items="totalItems"
        :range-start="rangeStart"
        :range-end="rangeEnd"
        :page-size="pageSize"
        :visible-pages="visiblePages"
        :page-size-options="pageSizeOptions"
        @previous="goToPrevious"
        @next="goToNext"
        @go-to-page="goToPage"
        @update:page-size="setPageSize"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import SearchFilter from '../common/SearchFilter.vue'
import StatusBadge from '../common/StatusBadge.vue'
import ApprovalTimeline from '../common/ApprovalTimeline.vue'
import TablePagination from '../common/TablePagination.vue'
import { usePagination } from '../../composables/usePagination'
import { getCurrentTeam } from '../../utils/workflow'
import { exportToExcel, exportToPdf } from '../../utils/exportFile'
import { toastSuccess, toastError } from '../../utils/toast'
import { hasRejectedHistory } from '../../utils/rejections'

const defaultColumns = [
  { key: 'salesOrder', label: 'Sales Order' },
  { key: 'customer', label: 'Customer' },
  { key: 'processOrder', label: 'Process Order' },
  { key: 'deliveryOrder', label: 'Delivery Order' },
  { key: 'transportOrder', label: 'Transport Order' },
  { key: 'invoiceNumber', label: 'Invoice Number' },
  { key: 'transactionType', label: 'Transaction Type' },
  { key: 'status', label: 'Status' },
  { key: 'currentTeam', label: 'Current Team' },
]

const props = defineProps({
  rows: { type: Array, required: true },
  showActions: { type: Boolean, default: true },
  editChecker: { type: Function, default: () => false },
  statusResolver: { type: Function, default: null },
  statusOptions: { type: Array, default: null },
  columns: { type: Array, default: null },
  exportConfig: { type: Object, default: null },
  showHistoryAction: { type: Boolean, default: false },
})

defineEmits(['view', 'edit', 'history'])

const search = ref('')
const statusFilter = ref('')
const typeFilter = ref('')
const expandedIds = ref(new Set())

const defaultStatusOptions = ['New', 'Draft', 'On Approval', 'Rejected', 'Completed']
const resolvedStatusOptions = computed(() => props.statusOptions ?? defaultStatusOptions)
const typeOptions = ['Domestic', 'Export']

const columns = computed(() => props.columns ?? defaultColumns)

function getDisplayStatus(row) {
  return props.statusResolver ? props.statusResolver(row) : row.status
}

const filteredRows = computed(() => {
  let result = props.rows
  if (statusFilter.value) {
    result = result.filter((r) => getDisplayStatus(r) === statusFilter.value)
  }
  if (typeFilter.value) {
    result = result.filter((r) => r.transactionType === typeFilter.value)
  }
  if (search.value) {
    const q = search.value.toLowerCase()
    result = result.filter((r) =>
      columns.value.some((col) => {
        let val
        if (typeof col.value === 'function') {
          val = col.value(r)
        } else if (col.key === 'status') {
          val = getDisplayStatus(r)
        } else if (col.key === 'currentTeam') {
          val = getCurrentTeam(r)
        } else {
          val = r[col.key]
          if (col.format) val = col.format(val, r)
        }
        return val && String(val).toLowerCase().includes(q)
      })
    )
  }
  return result
})

const {
  currentPage,
  pageSize,
  totalItems,
  totalPages,
  paginatedItems: paginatedRows,
  rangeStart,
  rangeEnd,
  visiblePages,
  pageSizeOptions,
  goToPage,
  goToPrevious,
  goToNext,
  setPageSize,
} = usePagination(filteredRows)

function formatCell(row, col) {
  if (typeof col.value === 'function') {
    const computed = col.value(row)
    return computed == null || computed === '' ? '-' : computed
  }
  const val = row[col.key]
  if (val == null || val === '') return '-'
  if (col.format) return col.format(val, row)
  return val
}

const exportHeaders = computed(() =>
  columns.value.map((col) => ({
    key: col.key,
    label: col.label,
    value: (row) => {
      if (col.key === 'status') return getDisplayStatus(row) || '-'
      if (col.key === 'currentTeam') return getCurrentTeam(row) || '-'
      return formatCell(row, col)
    },
  }))
)

function handleExportExcel() {
  const filename = props.exportConfig?.filename || 'requests-export'
  exportToExcel(exportHeaders.value, filteredRows.value, filename)
  toastSuccess('Request list exported to Excel')
}

function handleExportPdf() {
  const title = props.exportConfig?.title || 'Request List'
  const filename = props.exportConfig?.filename || 'requests-export'
  const opened = exportToPdf(title, exportHeaders.value, filteredRows.value, filename)
  if (opened) {
    toastSuccess('PDF export opened — use Print to save')
  } else {
    toastError('Allow pop-ups to export the request list to PDF')
  }
}

function canEdit(row) {
  return props.editChecker(row)
}

function isExpanded(id) {
  return expandedIds.value.has(id)
}

function toggleExpand(id) {
  const next = new Set(expandedIds.value)
  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
  }
  expandedIds.value = next
}
</script>

<style scoped>
.table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}
.export-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
}
.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5625rem 0.875rem;
  border: 1px solid #dbe2ea;
  border-radius: 0.5rem;
  background: #ffffff;
  color: #374151;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
  transition: background 0.15s, border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}
.export-btn svg {
  width: 1rem;
  height: 1rem;
}
.export-btn.excel svg { color: #15803d; }
.export-btn.pdf svg { color: #dc2626; }
.export-btn:hover:not(:disabled) {
  background: #f8fafc;
  border-color: #cbd5e1;
  box-shadow: 0 2px 5px rgb(15 23 42 / 0.08);
  transform: translateY(-1px);
}
.export-btn:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}
.export-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.export-summary {
  color: #64748b;
  font-size: 0.8125rem;
  font-weight: 500;
}
.table-container {
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e5e7eb;
  overflow: hidden;
}
.table-scroll {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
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
.expand-col {
  width: 2.5rem;
  padding: 0.75rem 0.5rem !important;
}
.data-table td {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #f3f4f6;
  color: #4b5563;
  white-space: nowrap;
}
.data-row {
  cursor: pointer;
  transition: background 0.15s;
}
.data-row:hover { background: #f9fafb; }
.data-row.row-expanded { background: #f8fafc; }
.current-team {
  font-weight: 600;
  color: #374151;
}
.expand-cell {
  padding: 0.75rem 0.5rem !important;
  width: 2.5rem;
}
.expand-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border: none;
  border-radius: 0.375rem;
  background: transparent;
  color: #9ca3af;
  cursor: pointer;
  transition: all 0.2s;
}
.expand-btn:hover {
  background: #f3f4f6;
  color: #4b5563;
}
.expand-btn svg {
  width: 1.125rem;
  height: 1.125rem;
  transition: transform 0.2s;
}
.expand-btn.expanded svg {
  transform: rotate(180deg);
}
.timeline-row td {
  padding: 0 !important;
  border-bottom: 1px solid #e5e7eb;
  white-space: normal;
}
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
.action-btn.history { background: #fff7ed; color: #c2410c; }
.action-btn.history:hover { background: #ffedd5; }
</style>
