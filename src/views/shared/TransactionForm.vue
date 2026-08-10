<template>
  <div v-if="transaction" class="transaction-form">
    <div class="form-sticky-top">
      <div class="form-header">
        <button class="btn btn-secondary" @click="goBack">&larr; Back</button>
        <div class="header-info">
          <h2>{{ formTitle }} — {{ transaction.salesOrder }}</h2>
          <StatusBadge :status="form.status" />
        </div>
      </div>

      <WorkflowStepper :transaction="transaction" />

      <div v-if="hasFormActions" class="form-actions">
        <button
          v-if="showRejectionReasonButton"
          type="button"
          class="btn btn-secondary"
          @click="showLatestRejectionModal = true"
        >
          Rejection Reason
        </button>
        <template v-if="isMSCS">
          <button
            v-if="showSaveAsDraft"
            type="button"
            class="btn btn-secondary"
            @click="saveDraft"
          >
            Save as Draft
          </button>
          <button type="button" class="btn btn-primary" @click="submitMSCS">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
            Submit
          </button>
        </template>
        <template v-else-if="showApprovalActions">
          <button type="button" class="btn btn-primary" @click="showModal = true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
            Verify
          </button>
        </template>
        <template v-else-if="showTreasuryApprovalOnly">
          <button type="button" class="btn btn-primary" @click="showModal = true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect width="8" height="4" x="8" y="2" rx="1" ry="1"/>
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
              <path d="m9 14 2 2 4-4"/>
            </svg>
            Approve
          </button>
        </template>
        <template v-else-if="showTaxDecision">
          <button type="button" class="btn btn-primary" @click="showModal = true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M22 2L11 13"/>
              <path d="M22 2l-7 20-4-9-9-4 20-7z"/>
            </svg>
            Submit
          </button>
        </template>
        <template v-else-if="showSubmitOnly">
          <button type="button" class="btn btn-primary" @click="submitAndAdvance">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
            Submit
          </button>
        </template>
        <template v-else-if="showFormSubmit">
          <button type="button" class="btn btn-secondary" @click="showModal = true">Reject</button>
          <button type="button" class="btn btn-primary" @click="submitAndAdvance">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
            Submit
          </button>
        </template>
      </div>

      <div v-if="isSSUReadOnly" class="verify-notice">
        <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/></svg>
        <span>This is a verify-only stage ({{ ssuSubStage }}). Review the data below, then use the Verify button above.</span>
      </div>
    </div>

    <form @submit.prevent="handleSubmit">
      <!-- SAP Data (Read-only) -->
      <section class="form-section">
        <h3>SAP Data <span class="readonly-tag">Read-only</span></h3>
        <div class="form-grid">
          <div v-for="field in sapFields" :key="field.key" class="form-field">
            <label>{{ field.label }}</label>
            <input :value="formatSapField(field.key)" readonly class="form-input readonly" />
          </div>
        </div>
      </section>

      <!-- MSCS File Uploads -->
      <section v-if="showMSCSSection" class="form-section">
        <h3>MSCS Inputs</h3>
        <div class="form-grid cols-2">
          <FileUpload
            v-for="file in fileFields"
            :key="file.key"
            v-model="form.files[file.key]"
            :label="file.label"
            :disabled="!canEditMSCS"
            :multiple="!!file.multiple"
            :required="!!file.required"
            :invalid="showValidation && !!file.required && !hasAttachment(file.key)"
          />
        </div>
      </section>

      <!-- SSU Data (SAP-synced fields are read-only; Invoice Number editable at SSU I) -->
      <section v-if="showSSU1Section" class="form-section">
        <h3>
          SSU Data
          <span v-if="!canEditSSU1" class="readonly-tag">Read-only</span>
        </h3>
        <div class="form-grid">
          <div v-for="field in ssuFields" :key="field.key" class="form-field">
            <label>{{ field.label }}</label>
            <input
              v-if="field.editable && canEditSSU1"
              v-model="form[field.key]"
              type="text"
              class="form-input"
              placeholder="Enter invoice number"
            />
            <input
              v-else
              :value="formatSsuField(field.key)"
              readonly
              class="form-input readonly"
            />
          </div>
        </div>
      </section>

      <!-- Tax Inputs -->
      <section v-if="showTaxSection" class="form-section">
        <h3>Tax Inputs</h3>
        <FileUpload
          v-model="form.requestToTax"
          label="Request to Tax"
          :disabled="!canEditTax"
        />
      </section>

      <!-- Treasury Inputs -->
      <section v-if="showTreasurySection" class="form-section">
        <h3>Treasury Inputs</h3>
        <div class="form-grid">
          <FileUpload
            v-model="form.treasuryAttachment"
            label="Treasury Attachment"
            :disabled="!canEditTreasuryAttachment"
          />
          <div class="form-field">
            <label>Clearing Incoming Status</label>
            <input
              :value="form.clearingIncomingStatus || 'Auto (on Approve)'"
              readonly
              class="form-input readonly"
            />
          </div>
          <div v-if="showAwbField" class="form-field">
            <label>
              AWB Number
              <span v-if="canEditTreasury2" class="required">*</span>
            </label>
            <input
              v-model="form.awbNumber"
              type="text"
              class="form-input"
              :class="{ invalid: showAwbValidation && canEditTreasury2 && !form.awbNumber?.trim() }"
              :readonly="!canEditTreasury2"
              :placeholder="canEditTreasury2 ? 'Enter Air Waybill number' : ''"
            />
          </div>
        </div>
      </section>

    </form>

    <ApprovalModal
      :show="showModal"
      :title="`Approval - ${transaction.salesOrder}`"
      :show-correction="isInitialTreasuryStage"
      :show-pic="isTreasury2Stage"
      :require-awb="isTreasury2Stage"
      :awb-number="form.awbNumber || ''"
      :itemized-shipping-doc="isInitialTreasuryStage"
      @close="showModal = false"
      @submit="handleApproval"
    />

    <RejectionHistoryModal
      :show="showLatestRejectionModal"
      title="Latest Rejection Reason"
      kicker="Current Context"
      :entries="latestRejection ? [latestRejection] : []"
      @close="showLatestRejectionModal = false"
    />
  </div>
  <div v-else class="not-found">
    <p>Transaction not found</p>
    <button class="btn btn-secondary" @click="goBack">Go Back</button>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useTransactionsStore } from '../../stores/transactions'
import StatusBadge from '../../components/common/StatusBadge.vue'
import WorkflowStepper from '../../components/common/WorkflowStepper.vue'
import FileUpload from '../../components/common/FileUpload.vue'
import ApprovalModal from '../../components/common/ApprovalModal.vue'
import RejectionHistoryModal from '../../components/common/RejectionHistoryModal.vue'
import { formatNumber, formatDate } from '../../utils/formatters'
import {
  deriveTransactionType,
  canRoleActOnTransaction,
  isSSUReadOnlyStage,
  getSSUSubStage,
  WORKFLOW_STAGES,
  STATUSES,
  isSalesRole,
  isTreasuryRole,
} from '../../utils/workflow'
import { toastSuccess, toastError, toastMessages } from '../../utils/toast'
import { getLatestRejection } from '../../utils/rejections'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const txStore = useTransactionsStore()
const showModal = ref(false)
const showLatestRejectionModal = ref(false)
const showAwbValidation = ref(false)

const transaction = computed(() => txStore.getById(route.params.id))
const latestRejection = computed(() => getLatestRejection(transaction.value))
const showRejectionReasonButton = computed(() =>
  !!latestRejection.value && transaction.value?.status === STATUSES.NEED_REVIEW
)

const form = ref({})

const role = computed(() => auth.actorRole)
const isMSCS = computed(() => role.value === 'MSCS')

const formTitle = computed(() => {
  if (!isMSCS.value) return 'Approval Form'
  const status = transaction.value?.status
  if (status === STATUSES.NEW) return 'Submission'
  if (status === STATUSES.DRAFT || status === STATUSES.NEED_REVIEW) return 'Edit'
  return 'Submission / Edit'
})

const showSaveAsDraft = computed(() => {
  const status = transaction.value?.status
  return status === STATUSES.NEW || status === STATUSES.DRAFT
})

const canEditMSCS = computed(() => isMSCS.value && !auth.isViewer)
const canEditSSU1 = computed(() => {
  if (auth.isViewer || role.value !== 'SSU') return false
  if (transaction.value?.status === STATUSES.NEED_REVIEW &&
      transaction.value?.workflowStage === WORKFLOW_STAGES.SSU1) return true
  return transaction.value?.workflowStage === WORKFLOW_STAGES.SSU1
})
const canEditTax = computed(() => !auth.isViewer && role.value === 'Tax' && transaction.value?.workflowStage === WORKFLOW_STAGES.TAX)
const isInitialTreasuryStage = computed(() =>
  transaction.value?.workflowStage === WORKFLOW_STAGES.TREASURY
)
const isTreasury2Stage = computed(() =>
  transaction.value?.workflowStage === WORKFLOW_STAGES.TREASURY2
)
const canEditTreasury = computed(() =>
  !auth.isViewer && isTreasuryRole(role.value) &&
  (isInitialTreasuryStage.value || isTreasury2Stage.value)
)
const canEditTreasuryAttachment = computed(() =>
  !auth.isViewer && isTreasuryRole(role.value) && isInitialTreasuryStage.value
)
const canEditTreasury2 = computed(() =>
  !auth.isViewer && isTreasuryRole(role.value) && isTreasury2Stage.value
)

const isSSUReadOnly = computed(() => role.value === 'SSU' && isSSUReadOnlyStage(transaction.value))
const ssuSubStage = computed(() => getSSUSubStage(transaction.value))

const showMSCSSection = computed(() => isMSCS.value || true)
const showSSU1Section = computed(() =>
  canEditSSU1.value || isSSUReadOnly.value || role.value === 'SSU' ||
  [
    WORKFLOW_STAGES.SSU1,
    WORKFLOW_STAGES.TAX,
    WORKFLOW_STAGES.SSU2,
    WORKFLOW_STAGES.TREASURY,
    WORKFLOW_STAGES.PARALLEL_EXPORT,
    WORKFLOW_STAGES.TREASURY2,
    WORKFLOW_STAGES.COMPLETED,
  ].includes(transaction.value?.workflowStage)
)
const showTaxSection = computed(() =>
  canEditTax.value || [
    WORKFLOW_STAGES.TAX,
    WORKFLOW_STAGES.SSU2,
    WORKFLOW_STAGES.TREASURY,
    WORKFLOW_STAGES.PARALLEL_EXPORT,
    WORKFLOW_STAGES.TREASURY2,
    WORKFLOW_STAGES.COMPLETED,
  ].includes(transaction.value?.workflowStage)
)
const showTreasurySection = computed(() =>
  canEditTreasury.value || [
    WORKFLOW_STAGES.TREASURY,
    WORKFLOW_STAGES.PARALLEL_EXPORT,
    WORKFLOW_STAGES.TREASURY2,
    WORKFLOW_STAGES.COMPLETED,
  ].includes(transaction.value?.workflowStage)
)
const showAwbField = computed(() =>
  isTreasury2Stage.value || !!form.value.awbNumber
)

const showApprovalActions = computed(() => {
  if (!transaction.value || auth.isViewer) return false
  if (role.value === 'SSU' && isSSUReadOnlyStage(transaction.value)) {
    // SSU III is Detail-only (approve-only); keep Form verify for SSU 0 / SSU II
    if (transaction.value.workflowStage === WORKFLOW_STAGES.PARALLEL_EXPORT) return false
    return canRoleActOnTransaction('SSU', transaction.value)
  }
  if (isSalesRole(role.value)) return canRoleActOnTransaction(role.value, transaction.value)
  return false
})

const isNeedApprovalTurn = computed(() =>
  !auth.isViewer && transaction.value && canRoleActOnTransaction(role.value, transaction.value)
)

const isSSU1NeedReviewResubmit = computed(() =>
  !auth.isViewer &&
  role.value === 'SSU' &&
  transaction.value?.workflowStage === WORKFLOW_STAGES.SSU1 &&
  transaction.value?.status === STATUSES.NEED_REVIEW
)

const showSubmitOnly = computed(() => {
  if (isSSU1NeedReviewResubmit.value) return true
  if (!isNeedApprovalTurn.value) return false
  return role.value === 'SSU' && transaction.value?.workflowStage === WORKFLOW_STAGES.SSU1
})

const showTreasuryApprovalOnly = computed(() =>
  isNeedApprovalTurn.value && canEditTreasury.value
)

const showTaxDecision = computed(() =>
  isNeedApprovalTurn.value && canEditTax.value
)

const showFormSubmit = computed(() =>
  (canEditSSU1.value || canEditTreasury.value) &&
  !showSubmitOnly.value &&
  !showTreasuryApprovalOnly.value &&
  !showTaxDecision.value
)

const hasFormActions = computed(() =>
  !auth.isViewer && (
    isMSCS.value ||
    showApprovalActions.value ||
    showTreasuryApprovalOnly.value ||
    showTaxDecision.value ||
    showSubmitOnly.value ||
    showFormSubmit.value
  )
)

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

const REQUIRED_MSCS_FILES = ['calculation', 'billOfLading']

const fileFields = [
  { key: 'calculation', label: 'Calculation', required: true },
  { key: 'billOfLading', label: 'Bill of Lading', required: true },
  { key: 'analysisResultLoading', label: 'Analysis Result Loading', multiple: true },
  { key: 'analysisResultUnloading', label: 'Analysis Result Unloading', multiple: true },
  { key: 'lc', label: 'LC' },
  { key: 'others', label: 'Others', multiple: true },
]

const showValidation = ref(false)

function hasAttachment(key) {
  const value = form.value?.files?.[key]
  if (value == null || value === '') return false
  if (Array.isArray(value)) return value.length > 0
  return true
}

const missingRequiredFiles = computed(() =>
  REQUIRED_MSCS_FILES.filter((key) => !hasAttachment(key))
)

function normalizeFiles(files = {}) {
  const toMulti = (value) => {
    if (value == null || value === '') return null
    if (Array.isArray(value)) return value.length ? value : null
    return [value]
  }
  return {
    calculation: files.calculation ?? null,
    billOfLading: files.billOfLading ?? null,
    analysisResultLoading: toMulti(files.analysisResultLoading ?? files.coa ?? null),
    analysisResultUnloading: toMulti(files.analysisResultUnloading ?? files.cow ?? null),
    lc: files.lc ?? null,
    others: toMulti(files.others ?? null),
  }
}

watch(transaction, (tx) => {
  if (tx) {
    const next = JSON.parse(JSON.stringify(tx))
    next.files = normalizeFiles(next.files)
    form.value = next
    showValidation.value = false
  }
}, { immediate: true })

const ssuFields = [
  { key: 'ssuInvoiceNumber', label: 'Invoice Number', editable: true },
  { key: 'invoiceNumber', label: 'Invoice Number (SAP)' },
  { key: 'invoiceDate', label: 'Invoice Date' },
  { key: 'invoiceEntryDate', label: 'Invoice Entry Date' },
  { key: 'currency', label: 'Currency' },
  { key: 'transactionType', label: 'Transaction Type' },
  { key: 'invoiceValue', label: 'Invoice Amount' },
]

function formatSapField(key) {
  const val = form.value[key]
  if (val == null || val === '') return '-'
  if (key === 'blQuantity') return formatNumber(val)
  if (key.includes('Date')) return formatDate(val)
  return val
}

function formatSsuField(key) {
  const val = form.value[key]
  if (val == null || val === '') return '-'
  if (key === 'invoiceValue') return formatNumber(val)
  if (key.includes('Date')) return formatDate(val)
  return val
}

function getFormData() {
  return {
    files: normalizeFiles(form.value.files),
    invoiceNumber: form.value.invoiceNumber,
    ssuInvoiceNumber: form.value.ssuInvoiceNumber ?? '',
    invoiceDate: form.value.invoiceDate,
    currency: form.value.currency,
    transactionType: deriveTransactionType(form.value.countryCode),
    invoiceValue: form.value.invoiceValue,
    requestToTax: form.value.requestToTax,
    treasuryAttachment: form.value.treasuryAttachment,
    awbNumber: form.value.awbNumber ?? '',
  }
}

function saveDraft() {
  if (!transaction.value) {
    toastError(toastMessages.draftFailed)
    return
  }
  const result = txStore.saveDraft(
    transaction.value.id,
    getFormData(),
    auth.currentUser?.name
  )
  if (!result) {
    toastError(toastMessages.draftFailed)
    return
  }
  toastSuccess(toastMessages.draftSaved)
  router.push('/my-request')
}

function submitMSCS() {
  if (!transaction.value) {
    toastError(toastMessages.submitFailed)
    return
  }
  showValidation.value = true
  if (missingRequiredFiles.value.length) {
    toastError(toastMessages.mscsRequiredFiles)
    return
  }
  const result = txStore.submitFromMSCS(
    transaction.value.id,
    getFormData(),
    auth.currentUser?.name
  )
  if (!result) {
    toastError(toastMessages.submitFailed)
    return
  }
  toastSuccess(toastMessages.transactionSubmitted)
  router.push('/my-request')
}

function submitAndAdvance() {
  if (!transaction.value) {
    toastError(toastMessages.submitFailed)
    return
  }
  txStore.updateTransaction(transaction.value.id, getFormData())
  const result = txStore.processApproval(transaction.value.id, {
    role: role.value,
    decision: 'Approve',
    comment: '',
    correction: null,
    userName: auth.currentUser?.name,
  })
  if (!result) {
    toastError(toastMessages.submitFailed)
    return
  }
  toastSuccess(toastMessages.transactionSubmitted)
  router.push('/my-approval')
}

function handleApproval({ decision, comment, correction, pic, correctionItems }) {
  if (!transaction.value) {
    toastError(toastMessages.submitFailed)
    return
  }
  if (isTreasury2Stage.value && decision === 'Approve' && !form.value.awbNumber?.trim()) {
    showAwbValidation.value = true
    toastError(toastMessages.awbRequired)
    return
  }
  if (canEditTax.value || canEditTreasury.value || canEditSSU1.value) {
    txStore.updateTransaction(transaction.value.id, getFormData())
  }
  const result = txStore.processApproval(transaction.value.id, {
    role: role.value,
    decision,
    comment,
    correction,
    pic,
    correctionItems,
    userName: auth.currentUser?.name,
  })
  if (!result) {
    toastError(toastMessages.submitFailed)
    return
  }
  if (decision === 'Reject') {
    toastSuccess(toastMessages.sentForReview)
  } else if (showApprovalActions.value) {
    toastSuccess(
      isSSUReadOnly.value ? toastMessages.verificationComplete : toastMessages.transactionApproved
    )
  } else if (showTreasuryApprovalOnly.value || showTaxDecision.value) {
    toastSuccess(toastMessages.transactionApproved)
  } else {
    toastSuccess(toastMessages.transactionSubmitted)
  }
  showModal.value = false
  router.push('/my-approval')
}

function goBack() {
  router.back()
}
</script>

<style scoped>
.form-sticky-top {
  position: sticky;
  top: 0;
  z-index: 10;
  background: #f8fafc;
  padding-bottom: 1rem;
  margin-bottom: 0.5rem;
  border-bottom: 1px solid #e5e7eb;
}
.form-header {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 0;
  flex-wrap: wrap;
}
.header-info { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
.header-info h2 { margin: 0; font-size: 1.25rem; }
.form-section {
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e5e7eb;
  padding: 1.25rem 1.5rem;
  margin-bottom: 1rem;
}
.form-section h3 {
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
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 1rem;
}
.form-grid.cols-2 {
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
}
.form-field label {
  display: block;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #374151;
  margin-bottom: 0.375rem;
}
.form-input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-family: inherit;
}
.form-input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
.form-input.readonly { background: #f9fafb; color: #6b7280; cursor: not-allowed; }
.form-input:disabled { background: #f9fafb; color: #6b7280; cursor: not-allowed; }
.form-input.invalid { border-color: #ef4444; box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1); }
.required { color: #ef4444; }
.verify-notice {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 1.25rem;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 0.5rem;
  margin-top: 0.75rem;
  font-size: 0.875rem;
  color: #92400e;
}
.verify-notice svg { width: 1.25rem; height: 1.25rem; flex-shrink: 0; }
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1rem;
  padding-top: 0.75rem;
}
.form-actions .btn svg {
  width: 1rem;
  height: 1rem;
}
.not-found { text-align: center; padding: 3rem; }
</style>
