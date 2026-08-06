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

          <div v-if="showPic && decision === 'Reject'" class="form-group">
            <label class="form-label">PIC <span class="required">*</span></label>
            <div class="radio-group radio-group-wrap">
              <label class="radio-label">
                <input type="radio" v-model="pic" :value="TREASURY2_PIC.MSCS" />
                <span>MSCS</span>
              </label>
              <label class="radio-label">
                <input type="radio" v-model="pic" :value="TREASURY2_PIC.SSU" />
                <span>SSU</span>
              </label>
              <label class="radio-label">
                <input type="radio" v-model="pic" :value="TREASURY2_PIC.BOTH" />
                <span>MSCS and SSU</span>
              </label>
            </div>
          </div>

          <div class="form-group">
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
import { TREASURY2_PIC } from '../../utils/workflow'

const props = defineProps({
  show: { type: Boolean, default: false },
  title: { type: String, default: 'Approval' },
  showCorrection: { type: Boolean, default: false },
  /** Hide Reject — used for MSCS II / SSU III Detail approvals */
  approveOnly: { type: Boolean, default: false },
  /** Treasury II reject PIC routing */
  showPic: { type: Boolean, default: false },
  /** When approving, require non-empty AWB (Treasury II) */
  requireAwb: { type: Boolean, default: false },
  awbNumber: { type: String, default: '' },
})

const emit = defineEmits(['close', 'submit'])

const decision = ref('')
const comment = ref('')
const correction = ref('')
const pic = ref('')

const isReject = computed(() => decision.value === 'Reject')

const isValid = computed(() => {
  if (!decision.value) return false
  if (isReject.value) {
    if (!comment.value.trim()) return false
    if (props.showCorrection && !correction.value) return false
    if (props.showPic && !pic.value) return false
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
    pic.value = ''
  }
})

function submit() {
  if (!isValid.value) return
  emit('submit', {
    decision: decision.value,
    comment: comment.value,
    correction: correction.value || null,
    pic: pic.value || null,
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
  max-width: 480px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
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
}
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid #e5e7eb;
}
.form-group {
  margin-bottom: 1.25rem;
}
.form-group:last-child {
  margin-bottom: 0;
}
.form-label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  margin-bottom: 0.5rem;
  color: #374151;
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
</style>
