<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="modal-overlay"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      @click.self="$emit('close')"
    >
      <div
        class="modal-content"
        tabindex="-1"
        ref="panelRef"
        @keydown.esc.prevent="$emit('close')"
      >
        <div class="modal-header">
          <div class="modal-heading">
            <h3>{{ title }}</h3>
            <span class="modal-count">{{ rows.length }} record{{ rows.length === 1 ? '' : 's' }}</span>
          </div>
          <button type="button" class="close-btn" aria-label="Close" @click="$emit('close')">&times;</button>
        </div>

        <div class="modal-body">
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Invoice Amount</th>
                  <th>Status</th>
                  <th>Current PIC</th>
                  <th>Stage Aging</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in rows" :key="row.id">
                  <td>
                    <router-link
                      :to="`/transaction/${row.id}`"
                      class="invoice-link"
                      @click="$emit('close')"
                    >
                      {{ row.invoiceNumber }}
                    </router-link>
                  </td>
                  <td>{{ row.customer }}</td>
                  <td class="amount-cell">{{ formatCurrency(row.amount, row.currency) }}</td>
                  <td><StatusBadge :status="row.status" /></td>
                  <td><span class="pic-badge">{{ row.pic }}</span></td>
                  <td>
                    <span class="aging-badge" :class="agingClass(row.agingDays)">
                      {{ row.agingDays > 0 ? `${row.agingDays} days` : 'On track' }}
                    </span>
                  </td>
                  <td>
                    <router-link
                      :to="`/transaction/${row.id}`"
                      class="action-btn"
                      title="View detail"
                      @click="$emit('close')"
                    >
                      <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z"/>
                      </svg>
                    </router-link>
                  </td>
                </tr>
                <tr v-if="!rows.length">
                  <td colspan="7" class="empty-row">No transactions match this selection</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn-close-footer" @click="$emit('close')">Close</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import StatusBadge from './StatusBadge.vue'
import { formatCurrency } from '../../utils/formatters'

const props = defineProps({
  show: { type: Boolean, default: false },
  title: { type: String, default: 'Transactions' },
  rows: { type: Array, default: () => [] },
})

defineEmits(['close'])

const panelRef = ref(null)

watch(
  () => props.show,
  async (open) => {
    if (open) {
      await nextTick()
      panelRef.value?.focus()
    }
  }
)

function agingClass(days) {
  if (days > 10) return 'aging-critical'
  if (days > 5) return 'aging-warning'
  if (days > 2) return 'aging-mild'
  return 'aging-ok'
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
  backdrop-filter: blur(2px);
}

.modal-content {
  background: white;
  border-radius: 0.75rem;
  width: 100%;
  max-width: 960px;
  max-height: min(85vh, 720px);
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  border: 1px solid #e5e7eb;
  outline: none;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
  flex-shrink: 0;
}

.modal-heading h3 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 800;
  color: #000000;
}

.modal-count {
  display: inline-block;
  margin-top: 0.25rem;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #1a1a1a;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #1a1a1a;
  line-height: 1;
  padding: 0.125rem;
  border-radius: 0.375rem;
  transition: color 0.15s, background 0.15s;
}

.close-btn:hover {
  color: #111827;
  background: #f3f4f6;
}

.modal-body {
  padding: 0;
  overflow: auto;
  flex: 1;
  min-height: 0;
}

.table-wrapper {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 1rem;
}

.data-table th {
  text-align: left;
  padding: 1rem 1.125rem;
  font-weight: 800;
  color: #000000;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  font-size: 0.875rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  background: #f9fafb;
  position: sticky;
  top: 0;
  z-index: 1;
}

.data-table td {
  padding: 1rem 1.125rem;
  border-bottom: 1px solid #f3f4f6;
  color: #1a1a1a;
  vertical-align: middle;
}

.data-table :deep(.status-badge) {
  font-size: 0.8125rem;
  font-weight: 700;
}

.data-table tbody tr:hover {
  background: #f9fafb;
}

.invoice-link {
  color: #1d4ed8;
  font-weight: 700;
  text-decoration: none;
}

.invoice-link:hover {
  text-decoration: underline;
}

.amount-cell {
  font-weight: 600;
  white-space: nowrap;
}

.pic-badge {
  display: inline-block;
  padding: 0.3rem 0.7rem;
  background: #f3f4f6;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: #1a1a1a;
}

.aging-badge {
  display: inline-block;
  padding: 0.3rem 0.7rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 700;
}

.aging-ok { background: #dcfce7; color: #166534; }
.aging-mild { background: #fef9c3; color: #854d0e; }
.aging-warning { background: #ffedd5; color: #c2410c; }
.aging-critical { background: #fee2e2; color: #991b1b; }

.action-btn {
  display: inline-flex;
  padding: 0.25rem;
  color: #1a1a1a;
  border-radius: 0.25rem;
  transition: color 0.15s, background 0.15s;
}

.action-btn:hover {
  color: #000000;
  background: #f3f4f6;
}

.action-btn svg {
  width: 1.125rem;
  height: 1.125rem;
}

.empty-row {
  text-align: center;
  color: #1a1a1a;
  font-weight: 600;
  padding: 2.5rem 1rem !important;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  padding: 0.875rem 1.5rem;
  border-top: 1px solid #e5e7eb;
  flex-shrink: 0;
  background: #fafafa;
  border-radius: 0 0 0.75rem 0.75rem;
}

.btn-close-footer {
  padding: 0.5rem 1rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  background: white;
  color: #1a1a1a;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.btn-close-footer:hover {
  background: #f9fafb;
  border-color: #9ca3af;
}
</style>
