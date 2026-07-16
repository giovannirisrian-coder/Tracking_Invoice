<template>
  <main class="reset-page">
    <section class="reset-card">
      <div class="security-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          <rect x="8" y="10" width="8" height="6" rx="1"/>
          <path d="M10 10V8a2 2 0 014 0v2"/>
        </svg>
      </div>

      <template v-if="eligibleUser">
        <p class="eyebrow">Account security</p>
        <h1>Choose a new password</h1>
        <p class="description">
          Updating password for <strong>{{ eligibleUser.email }}</strong>
        </p>
        <PasswordForm @submit="handlePasswordUpdate" />
      </template>

      <template v-else>
        <p class="eyebrow">Invalid reset link</p>
        <h1>Unable to reset password</h1>
        <p class="description">
          This account does not exist or is currently inactive. Request a new link from the login page.
        </p>
        <router-link class="btn btn-primary return-link" to="/login">Return to Login</router-link>
      </template>
    </section>
  </main>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PasswordForm from '../components/common/PasswordForm.vue'
import { useUsersStore } from '../stores/users'
import { USER_STATUS } from '../utils/workflow'
import { toastError, toastSuccess, toastMessages } from '../utils/toast'

const route = useRoute()
const router = useRouter()
const usersStore = useUsersStore()

const eligibleUser = computed(() => {
  const user = usersStore.getUserById(String(route.query.account || ''))
  return user?.status === USER_STATUS.ACTIVE ? user : null
})

function handlePasswordUpdate() {
  if (!eligibleUser.value || !usersStore.updatePassword(eligibleUser.value.id)) {
    toastError(toastMessages.resetLinkInvalid)
    return
  }
  toastSuccess(toastMessages.passwordUpdated)
  router.push({ name: 'Login' })
}
</script>

<style scoped>
.reset-page {
  display: grid;
  min-height: 100vh;
  padding: 2rem 1rem;
  place-items: center;
  background:
    radial-gradient(circle at top right, rgba(59, 130, 246, 0.12), transparent 35%),
    #f8fafc;
}
.reset-card {
  width: min(460px, 100%);
  padding: 2.25rem;
  border: 1px solid #e2e8f0;
  border-radius: 1rem;
  background: white;
  box-shadow: 0 20px 50px rgba(15, 39, 68, 0.09);
}
.security-icon {
  display: grid;
  width: 3.5rem;
  height: 3.5rem;
  margin-bottom: 1.5rem;
  place-items: center;
  border-radius: 0.875rem;
  background: #eff6ff;
  color: #2563eb;
}
.security-icon svg {
  width: 1.75rem;
  height: 1.75rem;
}
.eyebrow {
  margin-bottom: 0.375rem;
  color: #2563eb;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
h1 {
  margin-bottom: 0.5rem;
  color: #111827;
  font-size: 1.625rem;
  letter-spacing: -0.025em;
}
.description {
  margin-bottom: 1.75rem;
  color: #64748b;
  font-size: 0.875rem;
}
.description strong {
  color: #334155;
  font-weight: 600;
}
.return-link {
  width: 100%;
  text-decoration: none;
}
@media (max-width: 480px) {
  .reset-card { padding: 1.5rem; }
}
</style>
