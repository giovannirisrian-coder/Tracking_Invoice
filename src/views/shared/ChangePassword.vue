<template>
  <section class="password-settings">
    <div class="settings-card">
      <header class="card-header">
        <div class="header-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <rect x="3" y="11" width="18" height="10" rx="2"/>
            <path d="M7 11V7a5 5 0 0110 0v4"/>
            <path d="M12 15v2"/>
          </svg>
        </div>
        <div>
          <h2>Change Password</h2>
          <p>Set a new password for {{ auth.currentUser?.email }}.</p>
        </div>
      </header>
      <div class="card-body">
        <PasswordForm @submit="handlePasswordUpdate" />
      </div>
    </div>

    <aside class="security-guidance">
      <h3>Password guidance</h3>
      <ul>
        <li>Use at least 8 characters.</li>
        <li>Keep your account credentials private.</li>
      </ul>
    </aside>
  </section>
</template>

<script setup>
import PasswordForm from '../../components/common/PasswordForm.vue'
import { useAuthStore } from '../../stores/auth'
import { useUsersStore } from '../../stores/users'
import { toastError, toastSuccess, toastMessages } from '../../utils/toast'

const auth = useAuthStore()
const usersStore = useUsersStore()

function handlePasswordUpdate() {
  const userId = auth.currentUser?.id
  if (!userId || !usersStore.updatePassword(userId)) {
    toastError(toastMessages.submitFailed)
    return
  }
  toastSuccess(toastMessages.passwordUpdated)
}
</script>

<style scoped>
.password-settings {
  display: grid;
  grid-template-columns: minmax(0, 620px) minmax(220px, 300px);
  gap: 1.5rem;
  align-items: start;
}
.settings-card,
.security-guidance {
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  background: white;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}
.card-header {
  display: flex;
  gap: 1rem;
  padding: 1.5rem;
  border-bottom: 1px solid #e5e7eb;
}
.header-icon {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.625rem;
  background: #eff6ff;
  color: #2563eb;
}
.header-icon svg {
  width: 1.375rem;
  height: 1.375rem;
}
.card-header h2 {
  margin-bottom: 0.25rem;
  color: #111827;
  font-size: 1.125rem;
}
.card-header p {
  color: #64748b;
  font-size: 0.8125rem;
}
.card-body {
  padding: 1.5rem;
}
.security-guidance {
  padding: 1.25rem;
}
.security-guidance h3 {
  margin-bottom: 0.75rem;
  color: #334155;
  font-size: 0.875rem;
}
.security-guidance ul {
  padding-left: 1.125rem;
  color: #64748b;
  font-size: 0.8125rem;
}
.security-guidance li + li {
  margin-top: 0.5rem;
}
@media (max-width: 900px) {
  .password-settings { grid-template-columns: 1fr; }
}
</style>
