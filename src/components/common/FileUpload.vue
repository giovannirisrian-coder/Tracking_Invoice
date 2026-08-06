<template>
  <div class="file-upload">
    <label v-if="label" class="file-label">
      {{ label }}
      <span v-if="required" class="required" aria-hidden="true">*</span>
    </label>
    <div
      class="file-area"
      :class="{ disabled, 'has-file': hasFiles, 'is-invalid': showInvalid, 'has-clear': showClearAll }"
    >
      <input
        ref="inputRef"
        type="file"
        :disabled="disabled"
        :multiple="multiple"
        @change="onFileChange"
        class="file-input"
      />
      <div class="file-content">
        <svg class="file-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="17 8 12 3 7 8"/>
          <line x1="12" x2="12" y1="3" y2="15"/>
        </svg>
        <template v-if="hasFiles">
          <div class="file-list">
            <span
              v-for="(name, idx) in fileNames"
              :key="`${name}-${idx}`"
              class="file-chip"
            >
              <svg class="chip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
              <span class="file-name">{{ name }}</span>
              <button
                v-if="!disabled"
                type="button"
                class="chip-remove"
                :aria-label="`Remove ${name}`"
                @mousedown.prevent.stop="removeFile(idx)"
                @click.prevent.stop="removeFile(idx)"
              >&times;</button>
            </span>
          </div>
        </template>
        <span v-else class="file-placeholder">{{ placeholderText }}</span>
      </div>
      <button
        v-if="showClearAll"
        type="button"
        class="clear-btn"
        aria-label="Clear all attachments"
        @mousedown.prevent.stop="clearFile"
        @click.prevent.stop="clearFile"
      >&times;</button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  modelValue: { type: [String, Array, File], default: null },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])
const inputRef = ref(null)

const fileNames = computed(() => {
  const value = props.modelValue
  if (value == null || value === '') return []
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item : item?.name))
      .filter(Boolean)
  }
  if (typeof value === 'string') return [value]
  if (value?.name) return [value.name]
  return []
})

const hasFiles = computed(() => fileNames.value.length > 0)

const showInvalid = computed(() => props.invalid && !hasFiles.value)

const showClearAll = computed(() =>
  props.multiple && hasFiles.value && !props.disabled
)

const placeholderText = computed(() => {
  if (props.placeholder) return props.placeholder
  return props.multiple ? 'Choose files or drag here' : 'Choose file or drag here'
})

function onFileChange(e) {
  const selected = Array.from(e.target.files || [])
  if (!selected.length) return

  if (props.multiple) {
    const existing = fileNames.value
    const next = [...existing]
    selected.forEach((file) => {
      if (!next.includes(file.name)) next.push(file.name)
    })
    emit('update:modelValue', next)
  } else {
    emit('update:modelValue', selected[0].name)
  }

  e.target.value = ''
}

function removeFile(index) {
  if (!props.multiple) {
    clearFile()
    return
  }
  const next = fileNames.value.filter((_, i) => i !== index)
  emit('update:modelValue', next.length ? next : null)
  if (inputRef.value) inputRef.value.value = ''
}

function clearFile() {
  emit('update:modelValue', null)
  if (inputRef.value) inputRef.value.value = ''
}
</script>

<style scoped>
.file-upload { margin-bottom: 0.75rem; }
.file-label {
  display: block;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #374151;
  margin-bottom: 0.375rem;
}
.required { color: #ef4444; margin-left: 0.15rem; }
.file-area {
  position: relative;
  border: 1px dashed #d1d5db;
  border-radius: 0.5rem;
  padding: 0.625rem 0.75rem;
  background: #fafafa;
  transition: border-color 0.15s, background 0.15s;
  min-height: 2.5rem;
}
.file-area.has-clear { padding-right: 2rem; }
.file-area:not(.disabled):hover { border-color: #3b82f6; }
.file-area.has-file { border-style: solid; background: #f0f9ff; }
.file-area.is-invalid { border-color: #ef4444; background: #fef2f2; }
.file-area.disabled { opacity: 0.6; cursor: not-allowed; }
.file-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
  z-index: 0;
}
.file-area.disabled .file-input { cursor: not-allowed; }
.file-content {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  pointer-events: none;
}
.file-icon { width: 1.25rem; height: 1.25rem; color: #6b7280; flex-shrink: 0; margin-top: 0.1rem; }
.file-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  flex: 1;
  pointer-events: none;
}
.file-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  max-width: 100%;
  padding: 0.15rem 0.4rem;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 0.375rem;
  font-size: 0.75rem;
  color: #1e40af;
  pointer-events: none;
}
.chip-icon { width: 0.875rem; height: 0.875rem; flex-shrink: 0; }
.file-name { word-break: break-all; }
.chip-remove {
  position: relative;
  z-index: 2;
  background: none;
  border: none;
  font-size: 1rem;
  line-height: 1;
  color: #6b7280;
  cursor: pointer;
  padding: 0 0.1rem;
  flex-shrink: 0;
  pointer-events: auto;
}
.chip-remove:hover { color: #ef4444; }
.file-placeholder { font-size: 0.8125rem; color: #9ca3af; }
.clear-btn {
  position: absolute;
  right: 0.5rem;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  font-size: 1.25rem;
  color: #6b7280;
  cursor: pointer;
  z-index: 2;
  pointer-events: auto;
  line-height: 1;
  padding: 0.15rem;
}
.clear-btn:hover { color: #ef4444; }
</style>
