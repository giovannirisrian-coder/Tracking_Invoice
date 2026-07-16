<template>
  <form class="password-form" @submit.prevent="submitForm">
    <div class="form-field">
      <label for="new-password">New Password</label>
      <div class="password-input">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <rect x="3" y="11" width="18" height="10" rx="2"/>
          <path d="M7 11V7a5 5 0 0110 0v4"/>
        </svg>
        <input
          id="new-password"
          v-model="newPassword"
          :type="showNewPassword ? 'text' : 'password'"
          autocomplete="new-password"
          minlength="8"
          placeholder="Enter at least 8 characters"
          required
        />
        <button
          type="button"
          class="visibility-button"
          :aria-label="showNewPassword ? 'Hide new password' : 'Show new password'"
          @click="showNewPassword = !showNewPassword"
        >
          <svg v-if="!showNewPassword" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 4.2A9.7 9.7 0 0112 4c6.5 0 10 8 10 8a16.3 16.3 0 01-2 3M6.6 6.6C3.6 8.6 2 12 2 12s3.5 8 10 8a9.8 9.8 0 005.4-1.6"/>
          </svg>
        </button>
      </div>
    </div>

    <div class="form-field">
      <label for="confirm-password">Confirm New Password</label>
      <div class="password-input" :class="{ invalid: mismatch }">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M9 12l2 2 4-4"/>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
        <input
          id="confirm-password"
          v-model="confirmPassword"
          :type="showConfirmPassword ? 'text' : 'password'"
          autocomplete="new-password"
          minlength="8"
          placeholder="Re-enter your new password"
          required
        />
        <button
          type="button"
          class="visibility-button"
          :aria-label="showConfirmPassword ? 'Hide confirmed password' : 'Show confirmed password'"
          @click="showConfirmPassword = !showConfirmPassword"
        >
          <svg v-if="!showConfirmPassword" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 4.2A9.7 9.7 0 0112 4c6.5 0 10 8 10 8a16.3 16.3 0 01-2 3M6.6 6.6C3.6 8.6 2 12 2 12s3.5 8 10 8a9.8 9.8 0 005.4-1.6"/>
          </svg>
        </button>
      </div>
      <p v-if="mismatch" class="field-error" role="alert">The password confirmation does not match.</p>
    </div>

    <button type="submit" class="btn btn-primary submit-button">Update Password</button>
  </form>
</template>

<script setup>
import { computed, ref } from 'vue'
import { toastError, toastMessages } from '../../utils/toast'

const emit = defineEmits(['submit'])

const newPassword = ref('')
const confirmPassword = ref('')
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)
const submitted = ref(false)

const mismatch = computed(
  () => submitted.value && newPassword.value !== confirmPassword.value,
)

function submitForm() {
  submitted.value = true
  if (newPassword.value !== confirmPassword.value) {
    toastError(toastMessages.passwordMismatch)
    return
  }
  emit('submit')
  newPassword.value = ''
  confirmPassword.value = ''
  submitted.value = false
}
</script>

<style scoped>
.password-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.form-field label {
  display: block;
  margin-bottom: 0.5rem;
  color: #374151;
  font-size: 0.8125rem;
  font-weight: 600;
}
.password-input {
  display: flex;
  align-items: center;
  overflow: hidden;
  border: 1px solid #dbe3ee;
  border-radius: 0.625rem;
  background: #fff;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.password-input:focus-within {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}
.password-input.invalid {
  border-color: #ef4444;
}
.password-input > svg {
  width: 1.125rem;
  height: 1.125rem;
  margin-left: 0.875rem;
  color: #94a3b8;
  flex-shrink: 0;
}
.password-input input {
  min-width: 0;
  flex: 1;
  padding: 0.75rem;
  border: 0;
  outline: 0;
  color: #111827;
  font-size: 0.9375rem;
}
.visibility-button {
  display: flex;
  padding: 0.75rem;
  border: 0;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
}
.visibility-button:hover {
  color: #475569;
}
.visibility-button svg {
  width: 1.125rem;
  height: 1.125rem;
}
.field-error {
  margin-top: 0.375rem;
  color: #dc2626;
  font-size: 0.75rem;
}
.submit-button {
  width: 100%;
  min-height: 2.75rem;
}
</style>
