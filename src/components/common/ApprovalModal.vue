<template>
  <Teleport to="body">
    <div v-if="show" class="modal-overlay" @click.self="$emit('close')">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ title }}</h3>
          <button class="close-btn" @click="$emit('close')" aria-label="Close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Decision <span class="required">*</span></label>
            <div class="radio-group">
              <label class="radio-label">
                <input type="radio" v-model="decision" value="Approve" />
                <span>Approve</span>
              </label>
              <label v-if="!approveOnly" class="radio-label">
                <input type="radio" v-model="decision" value="Reject" />
                <span>Reject</span>
              </label>
            </div>
          </div>

          <div v-if="showCorrection && decision === 'Reject'" class="form-group">
            <label class="form-label">Correction <span class="required">*</span></label>
            <div class="radio-group">
              <label class="radio-label">
                <input type="radio" v-model="correction" value="Shipping Doc" />
                <span>Shipping Doc</span>
              </label>
              <label class="radio-label">
                <input type="radio" v-model="correction" value="Commercial Invoice" />
                <span>Commercial Invoice</span>
              </label>
            </div>
          </div>

          <div v-if="showTreasury2Correction && decision === 'Reject'" class="form-group">
            <label class="form-label">Correction <span class="required">*</span></label>
            <div class="radio-group radio-group-wrap">
              <label class="radio-label">
                <input type="radio" v-model="correction" :value="TREASURY2_CORRECTION.SHIPPING_DOC" />
                <span>{{ TREASURY2_CORRECTION.SHIPPING_DOC }}</span>
              </label>
              <label class="radio-label">
                <input type="radio" v-model="correction" :value="TREASURY2_CORRECTION.COMMERCIAL_INVOICE" />
                <span>{{ TREASURY2_CORRECTION.COMMERCIAL_INVOICE }}</span>
              </label>
              <label class="radio-label">
                <input type="radio" v-model="correction" :value="TREASURY2_CORRECTION.BOTH" />
                <span>{{ TREASURY2_CORRECTION.BOTH }}</span>
              </label>
            </div>
          </div>

          <div v-if="showStandardComment" class="form-group">
            <label class="form-label">
              Comment
              <span v-if="isReject" class="required">*</span>
            </label>
            <textarea
              v-model="comment"
              rows="3"
              class="form-textarea"
              :placeholder="isReject ? 'Comment is required for rejection...' : 'Optional comment...'"
            />
          </div>

          <div v-if="showCorrectionItems" class="form-group">
            <div class="section-header">
              <div>
                <label class="form-label">Correction Items <span class="required">*</span></label>
                <p class="section-caption">List each MSCS document correction required for this rejection.</p>
              </div>
              <button type="button" class="icon-btn add-btn" @click="addCorrectionItem">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 5v14"/>
                  <path d="M5 12h14"/>
                </svg>
              </button>
            </div>

            <div class="correction-list">
              <div
                v-for="(item, index) in correctionItems"
                :key="`correction-${index}`"
                class="correction-card"
              >
                <div class="correction-card-header">
                  <span>Item {{ index + 1 }}</span>
                  <button
                    v-if="correctionItems.length > 1"
                    type="button"
                    class="icon-btn delete-btn"
                    @click="removeCorrectionItem(index)"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M3 6h18"/>
                      <path d="M8 6V4h8v2"/>
                      <path d="M19 6l-1 14H6L5 6"/>
                      <path d="M10 11v6"/>
                      <path d="M14 11v6"/>
                    </svg>
                  </button>
                </div>

                <div class="form-grid">
                  <div class="form-group compact">
                    <label class="form-label">MSCS Field</label>
                    <select v-model="item.field" class="form-select">
                      <option value="">Select field</option>
                      <option v-for="option in fieldOptions" :key="option" :value="option">
                        {{ option }}
                      </option>
                    </select>
                  </div>

                  <div class="form-group compact">
                    <FileUpload
                      v-model="item.attachment"
                      label="Attachment"
                    />
                  </div>
                </div>

                <div class="form-group compact">
                  <label class="form-label">Comment</label>
                  <textarea
                    v-model="item.comment"
                    rows="3"
                    class="form-textarea"
                    placeholder="Add specific instructions for this correction item..."
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="$emit('close')">Cancel</button>
          <button class="btn btn-primary" :disabled="!isValid" @click="submit">Submit</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { TREASURY2_CORRECTION } from '../../utils/workflow'
import FileUpload from './FileUpload.vue'
import {
  MSCS_CORRECTION_FIELD_OPTIONS,
  createEmptyCorrectionItem,
  isCorrectionItemComplete,
} from '../../utils/rejections'

const props = defineProps({
  show: { type: Boolean, default: false },
  title: { type: String, default: 'Approval' },
  showCorrection: { type: Boolean, default: false },
  /** Hide Reject — used for MSCS II / SSU III Detail approvals */
  approveOnly: { type: Boolean, default: false },
  /** Treasury II reject correction routing (not Treasury I correction) */
  showTreasury2Correction: { type: Boolean, default: false },
  /** When approving, require non-empty AWB (Treasury II) */
  requireAwb: { type: Boolean, default: false },
  awbNumber: { type: String, default: '' },
  /** Treasury-only structured shipping doc rejection on transaction form */
  itemizedShippingDoc: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'submit'])

const decision = ref('')
const comment = ref('')
const correction = ref('')
const correctionItems = ref([createEmptyCorrectionItem()])

const fieldOptions = MSCS_CORRECTION_FIELD_OPTIONS

const isReject = computed(() => decision.value === 'Reject')
const showCorrectionItems = computed(() =>
  props.itemizedShippingDoc &&
  props.showCorrection &&
  isReject.value &&
  correction.value === 'Shipping Doc'
)
const hasCompleteCorrectionItem = computed(() =>
  correctionItems.value.some((item) => isCorrectionItemComplete(item))
)
const showStandardComment = computed(() => !showCorrectionItems.value)

const isValid = computed(() => {
  if (!decision.value) return false
  if (isReject.value) {
    if (showCorrectionItems.value) {
      if (!hasCompleteCorrectionItem.value) return false
    } else if (!comment.value.trim()) return false
    if ((props.showCorrection || props.showTreasury2Correction) && !correction.value) return false
  } else if (props.requireAwb && !props.awbNumber?.trim()) {
    return false
  }
  return true
})

watch(() => props.show, (val) => {
  if (val) {
    decision.value = props.approveOnly ? 'Approve' : ''
    comment.value = ''
    correction.value = ''
    correctionItems.value = [createEmptyCorrectionItem()]
  }
})

watch(showCorrectionItems, (active) => {
  if (!active) {
    correctionItems.value = [createEmptyCorrectionItem()]
  }
})

function addCorrectionItem() {
  correctionItems.value.push(createEmptyCorrectionItem())
}

function removeCorrectionItem(index) {
  correctionItems.value.splice(index, 1)
  if (!correctionItems.value.length) {
    correctionItems.value = [createEmptyCorrectionItem()]
  }
}

function submit() {
  if (!isValid.value) return
  emit('submit', {
    decision: decision.value,
    comment: showCorrectionItems.value ? '' : comment.value,
    correction: correction.value || null,
    correctionItems: showCorrectionItems.value ? correctionItems.value : [],
  })
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}
.modal-content {
  background: white;
  border-radius: 0.75rem;
  width: 100%;
  max-width: 760px;
  max-height: calc(100vh - 2rem);
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
  flex-shrink: 0;
}
.modal-header h3 {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
}
.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #6b7280;
  line-height: 1;
}
.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1 1 auto;
  min-height: 0;
}
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid #e5e7eb;
  flex-shrink: 0;
}
.form-group {
  margin-bottom: 1.25rem;
}
.form-group:last-child {
  margin-bottom: 0;
}
.compact {
  margin-bottom: 0;
}
.form-label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  margin-bottom: 0.5rem;
  color: #374151;
}
.section-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.875rem;
}
.section-caption {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
}
.required { color: #ef4444; }
.radio-group {
  display: flex;
  gap: 1.5rem;
}
.radio-group-wrap {
  flex-wrap: wrap;
  gap: 0.75rem 1.5rem;
}
.radio-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  font-size: 0.875rem;
}
.form-textarea {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  resize: vertical;
  font-family: inherit;
}
.form-textarea:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}
.form-select {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-family: inherit;
  background: #fff;
}
.form-select:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}
.correction-list {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}
.correction-card {
  border: 1px solid #dbeafe;
  background: linear-gradient(180deg, #f8fbff 0%, #ffffff 100%);
  border-radius: 0.75rem;
  padding: 1rem;
}
.correction-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.875rem;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #1e3a8a;
}
.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.5rem;
  border: 1px solid #dbe2ea;
  background: #fff;
  cursor: pointer;
}
.icon-btn svg {
  width: 1rem;
  height: 1rem;
}
.add-btn {
  color: #2563eb;
}
.delete-btn {
  color: #dc2626;
}
</style>
