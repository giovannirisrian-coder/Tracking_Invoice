<template>
  <div class="file-upload">
    <label v-if="label" class="file-label">{{ label }}</label>
    <div class="file-area" :class="{ disabled, 'has-file': modelValue }">
      <input
        type="file"
        :disabled="disabled"
        @change="onFileChange"
        class="file-input"
      />
      <div class="file-content">
        <svg class="file-icon" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clip-rule="evenodd"/>
        </svg>
        <span v-if="modelValue" class="file-name">{{ displayName }}</span>
        <span v-else class="file-placeholder">{{ placeholder }}</span>
      </div>
      <button
        v-if="modelValue && !disabled"
        type="button"
        class="clear-btn"
        @click.stop="clearFile"
      >&times;</button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: [String, File], default: null },
  label: { type: String, default: '' },
  placeholder: { type: String, default: 'Choose file or drag here' },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const displayName = computed(() => {
  if (!props.modelValue) return ''
  if (typeof props.modelValue === 'string') return props.modelValue
  return props.modelValue.name
})

function onFileChange(e) {
  const file = e.target.files?.[0]
  if (file) {
    emit('update:modelValue', file.name)
  }
}

function clearFile() {
  emit('update:modelValue', null)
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
.file-area {
  position: relative;
  border: 1px dashed #d1d5db;
  border-radius: 0.5rem;
  padding: 0.625rem 0.75rem;
  background: #fafafa;
  transition: border-color 0.15s;
}
.file-area:not(.disabled):hover { border-color: #3b82f6; }
.file-area.has-file { border-style: solid; background: #f0f9ff; }
.file-area.disabled { opacity: 0.6; cursor: not-allowed; }
.file-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}
.file-area.disabled .file-input { cursor: not-allowed; }
.file-content {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  pointer-events: none;
}
.file-icon { width: 1.25rem; height: 1.25rem; color: #6b7280; flex-shrink: 0; }
.file-name { font-size: 0.8125rem; color: #1e40af; word-break: break-all; }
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
  z-index: 1;
}
</style>
