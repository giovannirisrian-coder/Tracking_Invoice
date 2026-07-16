<template>
  <div class="create-new-form">
    <div class="form-sticky-top">
      <div class="form-header">
        <button type="button" class="btn btn-secondary" @click="goBack">&larr; Back</button>
        <div class="header-info">
          <h2>Submission</h2>
          <span class="simulation-tag">SAP Simulation</span>
        </div>
      </div>
      <p class="form-description">
        Simulate manual creation of records normally sent from SAP. The record will appear in My Request with status New.
      </p>
    </div>

    <form @submit.prevent="handleSubmit">
      <section class="form-section">
        <h3>SAP Source Data</h3>
        <div class="form-grid">
          <div v-for="field in sapFields" :key="field.key" class="form-field">
            <label :for="field.key">
              {{ field.label }}
              <span v-if="field.required" class="required">*</span>
            </label>
            <input
              v-if="field.type === 'text'"
              :id="field.key"
              v-model="form[field.key]"
              type="text"
              class="form-input"
              :required="field.required"
            />
            <input
              v-else-if="field.type === 'date'"
              :id="field.key"
              v-model="form[field.key]"
              type="date"
              class="form-input"
            />
            <input
              v-else-if="field.type === 'number'"
              :id="field.key"
              :value="salesOrderValueDisplay"
              type="text"
              inputmode="decimal"
              class="form-input"
              placeholder="0"
              @input="onSalesOrderValueInput"
              @blur="formatSalesOrderValue"
            />
          </div>
        </div>
      </section>

      <div class="form-actions">
        <button type="button" class="btn btn-secondary" @click="resetForm">Reset</button>
        <button type="submit" class="btn btn-primary">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 2L11 13"/>
            <path d="M22 2l-7 20-4-9-9-4 20-7z"/>
          </svg>
          Submit
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useTransactionsStore } from '../../stores/transactions'
import { useAuthStore } from '../../stores/auth'
import { formatNumber, parseNumber } from '../../utils/formatters'
import { toastSuccess, toastError, toastMessages } from '../../utils/toast'

const router = useRouter()
const txStore = useTransactionsStore()
const auth = useAuthStore()

const sapFields = [
  { key: 'salesOrder', label: 'Sales Order', type: 'text', required: true },
  { key: 'orderDate', label: 'Order Date', type: 'date' },
  { key: 'salesOrderValue', label: 'Sales Order Value', type: 'number' },
  { key: 'customer', label: 'Customer', type: 'text' },
  { key: 'processOrder', label: 'Process Order', type: 'text' },
  { key: 'deliveryNumber', label: 'Delivery Number', type: 'text' },
  { key: 'deliveryDate', label: 'Delivery Date', type: 'date' },
  { key: 'transportOrder', label: 'Transport Order', type: 'text' },
  { key: 'billOfLoadingDate', label: 'Bill of Loading Date (Marine)', type: 'date' },
  { key: 'giDate', label: 'GI Date', type: 'date' },
  { key: 'country', label: 'Country', type: 'text' },
  { key: 'countryCode', label: 'Country Code', type: 'text' },
]

const emptyForm = () => ({
  salesOrder: '',
  orderDate: '',
  salesOrderValue: 0,
  customer: '',
  processOrder: '',
  deliveryNumber: '',
  deliveryDate: '',
  transportOrder: '',
  billOfLoadingDate: '',
  giDate: '',
  country: '',
  countryCode: 'ID',
})

const form = ref(emptyForm())
const salesOrderValueDisplay = ref('')

function onSalesOrderValueInput(event) {
  const raw = event.target.value.replace(/[^\d.,]/g, '')
  salesOrderValueDisplay.value = raw
  form.value.salesOrderValue = parseNumber(raw)
}

function formatSalesOrderValue() {
  if (form.value.salesOrderValue) {
    salesOrderValueDisplay.value = formatNumber(form.value.salesOrderValue)
  } else {
    salesOrderValueDisplay.value = ''
  }
}

function resetForm() {
  form.value = emptyForm()
  salesOrderValueDisplay.value = ''
}

function handleSubmit() {
  if (!form.value.salesOrder?.trim()) {
    toastError('Sales Order is required.')
    return
  }

  const duplicate = txStore.transactions.find(
    (t) => t.salesOrder === form.value.salesOrder.trim()
  )
  if (duplicate) {
    toastError('A record with this Sales Order already exists.')
    return
  }

  const result = txStore.createFromSAP(
    {
      ...form.value,
      salesOrder: form.value.salesOrder.trim(),
      countryCode: form.value.countryCode?.trim() || 'ID',
    },
    auth.currentUser?.name
  )

  if (!result) {
    toastError(toastMessages.submitFailed)
    return
  }

  toastSuccess(toastMessages.sapRecordCreated)
  router.push('/my-request')
}

function goBack() {
  router.push('/my-request')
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
  margin-bottom: 0.5rem;
  flex-wrap: wrap;
}
.header-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.header-info h2 {
  margin: 0;
  font-size: 1.25rem;
}
.simulation-tag {
  font-size: 0.6875rem;
  font-weight: 600;
  padding: 0.2rem 0.6rem;
  background: #dbeafe;
  color: #1d4ed8;
  border-radius: 0.25rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.form-description {
  margin: 0;
  font-size: 0.875rem;
  color: #6b7280;
  line-height: 1.5;
}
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
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 1rem;
}
.form-field label {
  display: block;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #374151;
  margin-bottom: 0.375rem;
}
.required {
  color: #ef4444;
}
.form-input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-family: inherit;
}
.form-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
}
.form-actions .btn svg {
  width: 1rem;
  height: 1rem;
}
</style>
