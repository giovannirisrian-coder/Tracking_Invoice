<template>
  <div v-if="transaction" class="transaction-detail">
    <div class="detail-sticky-top">
      <div class="detail-header">
        <div class="header-left">
          <button class="btn btn-secondary back-btn" @click="goBack">&larr; Back</button>
          <div>
            <h2>{{ transaction.salesOrder }}</h2>
            <p class="subtitle">{{ transaction.customer }}</p>
          </div>
        </div>
        <div class="header-right">
          <StatusBadge :status="transaction.status" />
          <span class="stage-badge">{{ stageLabel }}</span>
        </div>
      </div>

      <WorkflowStepper :transaction="transaction" />

      <div v-if="showApprovalButton" class="detail-actions">
        <button class="btn btn-primary" @click="showModal = true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <template v-if="isVerifyAction">
              <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>
              <path d="m9 12 2 2 4-4"/>
            </template>
            <template v-else>
              <rect width="8" height="4" x="8" y="2" rx="1" ry="1"/>
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
              <path d="m9 14 2 2 4-4"/>
            </template>
          </svg>
          {{ actionButtonLabel }}
        </button>
      </div>
    </div>

    <div class="detail-sections">
      <section class="detail-section">
        <h3>SAP Data <span class="readonly-tag">Read-only</span></h3>
        <div class="field-grid">
          <div v-for="field in sapFields" :key="field.key" class="field-item">
            <label>{{ field.label }}</label>
            <span>{{ formatField(field.key) }}</span>
          </div>
        </div>
      </section>

      <section class="detail-section">
        <h3>MSCS Files</h3>
        <div class="field-grid">
          <div v-for="file in fileFields" :key="file.key" class="field-item">
            <label>{{ file.label }}</label>
            <span :class="{ 'file-attached': hasFileAttachment(transaction.files[file.key]) }">
              {{ formatFileAttachment(transaction.files[file.key]) }}
            </span>
          </div>
        </div>
      </section>

      <section class="detail-section">
        <h3>SSU Data <span class="readonly-tag">Read-only</span></h3>
        <div class="field-grid">
          <div v-for="field in ssu1Fields" :key="field.key" class="field-item">
            <label>{{ field.label }}</label>
            <span>{{ formatField(field.key) }}</span>
          </div>
        </div>
      </section>

      <section v-if="transaction.requestToTax" class="detail-section">
        <h3>Tax Data</h3>
        <div class="field-grid">
          <div class="field-item">
            <label>Request to Tax</label>
            <span class="file-attached">{{ transaction.requestToTax }}</span>
          </div>
        </div>
      </section>

      <section v-if="transaction.treasuryAttachment || transaction.clearingIncomingStatus || transaction.awbNumber" class="detail-section">
        <h3>Treasury Data</h3>
        <div class="field-grid">
          <div class="field-item">
            <label>Treasury Attachment</label>
            <span :class="{ 'file-attached': transaction.treasuryAttachment }">
              {{ transaction.treasuryAttachment || 'Not uploaded' }}
            </span>
          </div>
          <div class="field-item">
            <label>Clearing Incoming Status</label>
            <span>{{ transaction.clearingIncomingStatus || '-' }}</span>
          </div>
          <div v-if="transaction.awbNumber" class="field-item">
            <label>AWB Number</label>
            <span>{{ transaction.awbNumber }}</span>
          </div>
          <div v-if="transaction.correction" class="field-item">
            <label>Correction</label>
            <span>{{ transaction.correction }}</span>
          </div>
        </div>
      </section>

      <section v-if="transaction.approvalHistory?.length" class="detail-section">
        <h3>Approval History</h3>
        <div class="history-list">
          <div v-for="(entry, idx) in transaction.approvalHistory" :key="idx" class="history-item">
            <div class="history-meta">
              <span class="history-role">{{ entry.role }}{{ entry.subStage ? ` (${entry.subStage})` : '' }}</span>
              <span class="history-action" :class="entry.action === 'Approve' ? 'approved' : 'review'">
                {{ entry.action }}
              </span>
              <span class="history-date">{{ entry.date }}</span>
            </div>
            <p v-if="entry.comment" class="history-comment">{{ entry.comment }}</p>
            <p v-if="entry.correction" class="history-correction">Correction: {{ entry.correction }}</p>
            <p v-if="entry.pic" class="history-correction">PIC: {{ entry.pic }}</p>
          </div>
        </div>
      </section>
    </div>

    <ApprovalModal
      :show="showModal"
      :title="`Approval - ${transaction.salesOrder}`"
      :approve-only="isApproveOnlyStage"
      @close="showModal = false"
      @submit="handleApproval"
    />
  </div>
  <div v-else class="not-found">
    <p>Transaction not found</p>
    <button class="btn btn-secondary" @click="goBack">Go Back</button>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useTransactionsStore } from '../../stores/transactions'
import StatusBadge from '../../components/common/StatusBadge.vue'
import WorkflowStepper from '../../components/common/WorkflowStepper.vue'
import ApprovalModal from '../../components/common/ApprovalModal.vue'
import { formatNumber, formatDate } from '../../utils/formatters'
import {
  canRoleActOnTransaction,
  getStageLabel,
  isSSUReadOnlyStage,
  isApproveOnlyDetailStage,
  WORKFLOW_STAGES,
  isSalesRole,
  isTreasuryRole,
} from '../../utils/workflow'
import { toastSuccess, toastError, toastMessages } from '../../utils/toast'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const txStore = useTransactionsStore()
const showModal = ref(false)

const transaction = computed(() => txStore.getById(route.params.id))

const stageLabel = computed(() => {
  if (!transaction.value) return ''
  return getStageLabel(transaction.value.workflowStage, transaction.value.pendingApprovals)
})

const isApproveOnlyStage = computed(() =>
  transaction.value ? isApproveOnlyDetailStage(transaction.value) : false
)

const showApprovalButton = computed(() => {
  if (!transaction.value || auth.isViewer) return false
  const role = auth.actorRole
  if (!canRoleActOnTransaction(role, transaction.value)) return false

  // Form-based stages: approval must be done via the Edit form Submit action
  if (role === 'Tax' || isTreasuryRole(role)) return false
  if (role === 'SSU' && transaction.value.workflowStage === WORKFLOW_STAGES.SSU1) return false

  // MSCS II / SSU III / Sales / SSU read-only verify stages use Detail page
  if (role === 'MSCS' && isApproveOnlyStage.value) return true
  if (role === 'SSU' && isSSUReadOnlyStage(transaction.value)) return true
  if (isSalesRole(role)) return true
  return false
})

const isVerifyAction = computed(() =>
  auth.actorRole === 'SSU' && isSSUReadOnlyStage(transaction.value) && !isApproveOnlyStage.value
)

const actionButtonLabel = computed(() => {
  if (isApproveOnlyStage.value) return 'Approve'
  if (isVerifyAction.value) return 'Verify'
  if (isSalesRole(auth.actorRole)) return 'Approve'
  return 'Approval'
})

const sapFields = [
  { key: 'month', label: 'Month' },
  { key: 'salesOrder', label: 'Sales Order' },
  { key: 'orderDate', label: 'Sales Order Entry Date' },
  { key: 'customer', label: 'Customer Name' },
  { key: 'country', label: 'Invoice Country' },
  { key: 'countryCode', label: 'Country Code' },
  { key: 'deliveryOrder', label: 'Delivery Order' },
  { key: 'deliveryDate', label: 'DO Entry Date' },
  { key: 'transportOrder', label: 'Transport Order' },
  { key: 'transportEntryDate', label: 'Transport Entry Date' },
  { key: 'billOfLoadingDate', label: 'B/L Date' },
  { key: 'blQuantity', label: 'B/L Quantity' },
  { key: 'unit', label: 'Unit' },
  { key: 'brand', label: 'Brand' },
  { key: 'vesselName', label: 'Vessel Name' },
  { key: 'incoterms', label: 'Incoterms' },
  { key: 'shipmentCode', label: 'Shipment Code' },
  { key: 'contractNumber', label: 'Contract Number' },
  { key: 'contractDocDate', label: 'Contract Doc Date' },
  { key: 'giEntryDate', label: 'GI Entry Date' },
  { key: 'grEntryDate', label: 'GR Entry Date' },
  { key: 'grPostingDate', label: 'GR Posting Date' },
]

const fileFields = [
  { key: 'calculation', label: 'Calculation' },
  { key: 'billOfLading', label: 'Bill of Lading' },
  { key: 'analysisResultLoading', label: 'Analysis Result Loading' },
  { key: 'analysisResultUnloading', label: 'Analysis Result Unloading' },
  { key: 'lc', label: 'LC' },
  { key: 'others', label: 'Others' },
]

function hasFileAttachment(value) {
  if (value == null || value === '') return false
  if (Array.isArray(value)) return value.length > 0
  return true
}

function formatFileAttachment(value) {
  if (!hasFileAttachment(value)) return 'Not uploaded'
  if (Array.isArray(value)) return value.join(', ')
  return value
}

const ssu1Fields = [
  { key: 'ssuInvoiceNumber', label: 'Invoice Number' },
  { key: 'invoiceNumber', label: 'Invoice Number (SAP)' },
  { key: 'invoiceDate', label: 'Invoice Date' },
  { key: 'invoiceEntryDate', label: 'Invoice Entry Date' },
  { key: 'currency', label: 'Currency' },
  { key: 'transactionType', label: 'Transaction Type' },
  { key: 'invoiceValue', label: 'Invoice Amount' },
]

function formatField(key) {
  const val = transaction.value?.[key]
  if (val == null || val === '') return '-'
  if (key === 'invoiceValue' || key === 'blQuantity') return formatNumber(val)
  if (key.includes('Date')) return formatDate(val)
  return val
}

function goBack() {
  router.back()
}

function handleApproval({ decision, comment, correction }) {
  if (!transaction.value) {
    toastError(toastMessages.submitFailed)
    return
  }
  const result = txStore.processApproval(transaction.value.id, {
    role: auth.actorRole,
    decision,
    comment,
    correction,
    userName: auth.currentUser?.name,
  })
  if (!result) {
    toastError(toastMessages.submitFailed)
    return
  }
  if (decision === 'Reject') {
    toastSuccess(toastMessages.sentForReview)
  } else if (isVerifyAction.value) {
    toastSuccess(toastMessages.verificationComplete)
  } else {
    toastSuccess(toastMessages.transactionApproved)
  }
  showModal.value = false
}
</script>

<style scoped>
.detail-sticky-top {
  position: sticky;
  top: 0;
  z-index: 10;
  background: #f8fafc;
  padding-bottom: 1rem;
  margin-bottom: 0.5rem;
  border-bottom: 1px solid #e5e7eb;
}
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0;
  flex-wrap: wrap;
  gap: 1rem;
}
.header-left { display: flex; align-items: flex-start; gap: 1rem; }
.back-btn { flex-shrink: 0; }
.header-left h2 { margin: 0; font-size: 1.25rem; }
.subtitle { margin: 0.25rem 0 0; color: #6b7280; font-size: 0.875rem; }
.header-right { display: flex; align-items: center; gap: 0.75rem; }
.stage-badge {
  padding: 0.25rem 0.75rem;
  background: #f3f4f6;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  color: #4b5563;
}
.detail-section {
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e5e7eb;
  padding: 1.25rem 1.5rem;
  margin-bottom: 1rem;
}
.detail-section h3 {
  margin: 0 0 1rem;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.readonly-tag {
  font-size: 0.6875rem;
  font-weight: 500;
  padding: 0.15rem 0.5rem;
  background: #f3f4f6;
  color: #6b7280;
  border-radius: 0.25rem;
}
.field-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 1rem;
}
.field-item label {
  display: block;
  font-size: 0.75rem;
  font-weight: 500;
  color: #6b7280;
  margin-bottom: 0.25rem;
}
.field-item span { font-size: 0.875rem; color: #111827; }
.file-attached { color: #1e40af !important; }
.history-list { display: flex; flex-direction: column; gap: 0.75rem; }
.history-item {
  padding: 0.75rem 1rem;
  background: #f9fafb;
  border-radius: 0.5rem;
  border-left: 3px solid #d1d5db;
}
.history-meta { display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
.history-role { font-weight: 600; font-size: 0.8125rem; }
.history-action {
  font-size: 0.75rem;
  padding: 0.15rem 0.5rem;
  border-radius: 0.25rem;
  font-weight: 600;
}
.history-action.approved { background: #dcfce7; color: #166534; }
.history-action.review { background: #fee2e2; color: #991b1b; }
.history-date { font-size: 0.75rem; color: #9ca3af; }
.history-comment { margin: 0.5rem 0 0; font-size: 0.8125rem; color: #4b5563; }
.history-correction { margin: 0.25rem 0 0; font-size: 0.75rem; color: #6b7280; font-style: italic; }
.detail-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1rem;
  padding-top: 0.75rem;
}
.detail-actions .btn svg {
  width: 1rem;
  height: 1rem;
}
.not-found { text-align: center; padding: 3rem; }
</style>
