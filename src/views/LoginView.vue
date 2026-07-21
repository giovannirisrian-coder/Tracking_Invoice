<template>
  <div class="login-page">
    <!-- Left: Brand / Visual Panel -->
    <aside class="brand-panel">
      <div class="brand-pattern" aria-hidden="true">
        <div class="pattern-grid"></div>
        <div class="pattern-glow"></div>
      </div>
      <div class="brand-inner">
        <div class="brand-content">
          <div class="brand-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/>
              <rect x="9" y="3" width="6" height="4" rx="1"/>
              <path d="M9 12h6M9 16h4"/>
            </svg>
          </div>
          <h1 class="brand-title">Invoice Tracking System</h1>
          <p class="brand-tagline">
            Streamline your financial workflow pipeline with end-to-end invoice visibility,
            role-based approvals, and enterprise-grade compliance.
          </p>
          <ul class="brand-features">
            <li>
              <span class="feature-dot"></span>
              Domestic &amp; export transaction routing
            </li>
            <li>
              <span class="feature-dot"></span>
              Multi-stage approval workflows
            </li>
            <li>
              <span class="feature-dot"></span>
              Real-time status tracking across departments
            </li>
          </ul>
        </div>
        <p class="brand-footer">&copy; {{ currentYear }} Enterprise Financial Solutions</p>
      </div>
    </aside>

    <!-- Right: Authentication Panel -->
    <main class="auth-panel">
      <div class="auth-container">
        <header class="auth-header">
          <div class="company-logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3" width="18" height="18" rx="3"/>
              <path d="M8 12h8M8 8h8M8 16h5"/>
            </svg>
          </div>
          <h2>Welcome Back</h2>
          <p>Sign in to access your workflow workspace</p>
        </header>

        <form class="auth-form" @submit.prevent="handleLogin">
          <div class="form-group">
            <label for="email">Email Address</label>
            <div class="input-wrapper" :class="{ focused: emailFocused }">
              <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              <input
                id="email"
                v-model="email"
                type="email"
                placeholder="name@company.com"
                autocomplete="email"
                @focus="emailFocused = true"
                @blur="emailFocused = false"
              />
            </div>
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <div class="input-wrapper" :class="{ focused: passwordFocused }">
              <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0110 0v4"/>
              </svg>
              <input
                id="password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="Enter your password"
                autocomplete="current-password"
                @focus="passwordFocused = true"
                @blur="passwordFocused = false"
              />
              <button
                type="button"
                class="toggle-password"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                @click="showPassword = !showPassword"
              >
                <svg v-if="!showPassword" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
                <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/>
                  <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/>
                  <line x1="1" y1="1" x2="23" y2="23"/>
                </svg>
              </button>
            </div>
          </div>

          <div class="forgot-password-row">
            <button type="button" class="forgot-password-link" @click="openForgotPassword">
              Forgot password?
            </button>
          </div>

          <button type="submit" class="btn btn-primary sign-in-btn" :disabled="!canSubmit">
            Sign In
          </button>
        </form>

        <div class="divider">
          <span>or quick login as role</span>
        </div>

        <div class="role-section">
          <p class="role-label">Select a role to explore the mockup interface</p>
          <div class="role-grid">
            <button
              v-for="persona in loginPersonas"
              :key="persona.id"
              type="button"
              class="role-card"
              :class="{ active: selectedPersona === persona.id }"
              @click="selectPersona(persona)"
            >
              <span class="role-icon" :class="`role-icon--${persona.iconKey}`">
                <svg v-if="persona.iconKey === 'super-admin'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                </svg>
                <svg v-else-if="persona.iconKey === 'mscs'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
                </svg>
                <svg v-else-if="persona.iconKey === 'marketing-sales'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
                </svg>
                <svg v-else-if="persona.iconKey === 'ssu'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
                </svg>
                <svg v-else-if="persona.iconKey === 'tax'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/>
                </svg>
                <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/>
                </svg>
              </span>
              <span class="role-name">{{ persona.label }}</span>
              <span class="role-desc">{{ persona.description }}</span>
            </button>
          </div>
        </div>

        <p v-if="loginError" class="login-error" role="alert">{{ loginError }}</p>
      </div>
    </main>

    <Teleport to="body">
      <div
        v-if="showForgotPassword"
        class="modal-overlay"
        role="presentation"
        @click.self="closeForgotPassword"
      >
        <section
          class="forgot-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-password-title"
          @keydown.esc="closeForgotPassword"
        >
          <button
            type="button"
            class="modal-close"
            aria-label="Close forgot password dialog"
            @click="closeForgotPassword"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
          <div class="modal-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <path d="M9.5 9a2.5 2.5 0 115 0c0 1.7-2.5 2-2.5 3.5M12 17h.01"/>
            </svg>
          </div>
          <h2 id="forgot-password-title">Forgot your password?</h2>
          <p>Enter your registered email address to receive a simulated password reset notification.</p>
          <form @submit.prevent="handleForgotPassword">
            <div class="modal-form-group">
              <label for="reset-email">Email Address</label>
              <div class="modal-input">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <path d="M22 6l-10 7L2 6"/>
                </svg>
                <input
                  id="reset-email"
                  v-model="resetEmail"
                  type="email"
                  autocomplete="email"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" @click="closeForgotPassword">Cancel</button>
              <button type="submit" class="btn btn-primary" :disabled="!resetEmail.trim()">Submit</button>
            </div>
          </form>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useUsersStore } from '../stores/users'
import { getDefaultRouteForUser, USER_STATUS } from '../utils/workflow'
import { toastSuccess, toastError, toastMessages } from '../utils/toast'

const auth = useAuthStore()
const usersStore = useUsersStore()
const router = useRouter()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const emailFocused = ref(false)
const passwordFocused = ref(false)
const selectedPersona = ref('')
const loginError = ref('')
const showForgotPassword = ref(false)
const resetEmail = ref('')

const currentYear = new Date().getFullYear()

const loginPersonas = [
  { id: 'super-admin', label: 'Super Admin', description: 'User management', iconKey: 'super-admin', match: (u) => u.role === 'Super Admin' && u.status === 'Active' },
  { id: 'mscs', label: 'MSCS', description: 'Request & submission', iconKey: 'mscs', match: (u) => u.department === 'MSCS' && u.role !== 'Super Admin' && u.status === 'Active' },
  { id: 'marketing-sales', label: 'Marketing & Sales', description: 'Export approvals', iconKey: 'marketing-sales', match: (u) => (u.department === 'Marketing & Sales' || u.department === 'Sales') && u.status === 'Active' },
  { id: 'ssu', label: 'SSU', description: 'Document verification', iconKey: 'ssu', match: (u) => u.department === 'SSU' && u.status === 'Active' },
  { id: 'tax', label: 'Tax', description: 'Tax compliance review', iconKey: 'tax', match: (u) => u.department === 'Tax' && u.status === 'Active' },
  { id: 'treasury', label: 'Treasury', description: 'Payment processing', iconKey: 'treasury', match: (u) => (u.department === 'Treasury' || u.department === 'Banking') && u.status === 'Active' },
]

const canSubmit = computed(() => email.value.trim().length > 0 && password.value.length > 0)

function selectPersona(persona) {
  selectedPersona.value = persona.id
  loginError.value = ''
  const user = usersStore.users.find(persona.match)
  if (user) {
    email.value = user.email
    password.value = '••••••••'
  }
}

function handleLogin() {
  loginError.value = ''
  const result = auth.login(email.value.trim())
  if (result.ok) {
    toastSuccess(toastMessages.loginSuccess(auth.currentUser.name))
    router.push({ name: getDefaultRouteForUser(auth.currentUser) })
    return
  }
  if (result.reason === 'inactive') {
    loginError.value = toastMessages.loginInactive
    toastError(toastMessages.loginInactive)
    return
  }
  loginError.value = toastMessages.loginInvalid
  toastError(toastMessages.loginInvalid)
}

function openForgotPassword() {
  resetEmail.value = email.value.trim()
  showForgotPassword.value = true
}

function closeForgotPassword() {
  showForgotPassword.value = false
}

function handleForgotPassword() {
  const user = usersStore.getUserByEmail(resetEmail.value)
  if (!user) {
    toastError(toastMessages.resetEmailUnknown)
    return
  }
  if (user.status === USER_STATUS.INACTIVE) {
    toastError(toastMessages.resetEmailInactive)
    return
  }

  const emailPreviewUrl = router.resolve({
    name: 'MockEmail',
    query: { account: user.id },
  }).href
  window.open(emailPreviewUrl, '_blank', 'noopener,noreferrer')
  closeForgotPassword()
  toastSuccess(toastMessages.resetEmailSent)
}
</script>

<style scoped>
.login-page {
  display: flex;
  min-height: 100vh;
}

/* ── Brand Panel ── */
.brand-panel {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3rem;
  background: linear-gradient(145deg, #0c1929 0%, #132f4c 40%, #1a3a5c 70%, #0f2744 100%);
  color: #f1f5f9;
  overflow: hidden;
}

.brand-pattern {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.pattern-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: linear-gradient(to bottom right, black 30%, transparent 80%);
}

.pattern-glow {
  position: absolute;
  top: -20%;
  right: -10%;
  width: 60%;
  height: 60%;
  background: radial-gradient(ellipse, rgba(37, 99, 235, 0.15) 0%, transparent 70%);
}

.brand-panel::before {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 40%;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.3), transparent);
  pointer-events: none;
}

.brand-inner {
  position: relative;
  z-index: 1;
  max-width: 480px;
  width: 100%;
}

.brand-content {
  max-width: 480px;
}

.brand-icon {
  display: inline-flex;
  padding: 0.875rem;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 0.875rem;
  margin-bottom: 2rem;
  backdrop-filter: blur(8px);
}

.brand-icon svg {
  width: 2rem;
  height: 2rem;
  color: #93c5fd;
}

.brand-title {
  font-size: 2.25rem;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.025em;
  margin-bottom: 1rem;
}

.brand-tagline {
  font-size: 1.0625rem;
  line-height: 1.7;
  color: #94a3b8;
  margin-bottom: 2.5rem;
}

.brand-features {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.brand-features li {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.9375rem;
  color: #cbd5e1;
}

.feature-dot {
  flex-shrink: 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #3b82f6;
  box-shadow: 0 0 8px rgba(59, 130, 246, 0.6);
}

.brand-footer {
  margin-top: 2.5rem;
  font-size: 0.75rem;
  color: #64748b;
}

/* ── Auth Panel ── */
.auth-panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  background: #f8fafc;
  overflow-y: auto;
}

.auth-container {
  width: 100%;
  max-width: 460px;
}

.auth-header {
  text-align: center;
  margin-bottom: 2rem;
}

.company-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  margin: 0 auto 1.25rem;
  background: white;
  border: 1.5px solid #e5e7eb;
  border-radius: 0.875rem;
  color: #2563eb;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.company-logo svg {
  width: 1.75rem;
  height: 1.75rem;
}

.auth-header h2 {
  font-size: 1.75rem;
  font-weight: 700;
  color: #111827;
  letter-spacing: -0.025em;
  margin-bottom: 0.5rem;
}

.auth-header p {
  font-size: 0.9375rem;
  color: #6b7280;
}

/* ── Form ── */
.auth-form {
  margin-bottom: 1.75rem;
}

.form-group {
  margin-bottom: 1.25rem;
}

.form-group label {
  display: block;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 0.5rem;
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  background: white;
  border: 1.5px solid #e5e7eb;
  border-radius: 0.625rem;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.input-wrapper.focused {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.input-icon {
  flex-shrink: 0;
  width: 1.125rem;
  height: 1.125rem;
  margin-left: 0.875rem;
  color: #9ca3af;
  transition: color 0.2s;
}

.input-wrapper.focused .input-icon {
  color: #2563eb;
}

.input-wrapper input {
  flex: 1;
  padding: 0.75rem 0.875rem;
  border: none;
  background: transparent;
  font-size: 0.9375rem;
  color: #111827;
  outline: none;
}

.input-wrapper input::placeholder {
  color: #9ca3af;
}

.toggle-password {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem 0.75rem;
  border: none;
  background: none;
  cursor: pointer;
  color: #9ca3af;
  transition: color 0.15s;
}

.toggle-password:hover {
  color: #6b7280;
}

.toggle-password svg {
  width: 1.125rem;
  height: 1.125rem;
}

.sign-in-btn {
  width: 100%;
  padding: 0.8125rem;
  font-size: 0.9375rem;
  border-radius: 0.625rem;
  margin-top: 0.25rem;
}

.forgot-password-row {
  display: flex;
  justify-content: flex-end;
  margin-top: -0.625rem;
  margin-bottom: 1rem;
}

.forgot-password-link {
  padding: 0;
  border: 0;
  background: transparent;
  color: #2563eb;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
}

.forgot-password-link:hover {
  color: #1d4ed8;
  text-decoration: underline;
}

/* ── Forgot Password Modal ── */
.modal-overlay {
  position: fixed;
  z-index: 1000;
  inset: 0;
  display: grid;
  padding: 1rem;
  place-items: center;
  background: rgba(15, 23, 42, 0.58);
  backdrop-filter: blur(3px);
}

.forgot-modal {
  position: relative;
  width: min(440px, 100%);
  padding: 2rem;
  border: 1px solid #e2e8f0;
  border-radius: 1rem;
  background: white;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.24);
}

.modal-close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  display: flex;
  padding: 0.375rem;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
}

.modal-close:hover {
  background: #f1f5f9;
  color: #475569;
}

.modal-close svg {
  width: 1.125rem;
  height: 1.125rem;
}

.modal-icon {
  display: grid;
  width: 3rem;
  height: 3rem;
  margin-bottom: 1.25rem;
  place-items: center;
  border-radius: 0.75rem;
  background: #eff6ff;
  color: #2563eb;
}

.modal-icon svg {
  width: 1.5rem;
  height: 1.5rem;
}

.forgot-modal h2 {
  margin-bottom: 0.5rem;
  color: #111827;
  font-size: 1.375rem;
  letter-spacing: -0.02em;
}

.forgot-modal > p {
  margin-bottom: 1.5rem;
  color: #64748b;
  font-size: 0.875rem;
}

.modal-form-group label {
  display: block;
  margin-bottom: 0.5rem;
  color: #374151;
  font-size: 0.8125rem;
  font-weight: 600;
}

.modal-input {
  display: flex;
  align-items: center;
  border: 1.5px solid #e2e8f0;
  border-radius: 0.625rem;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.modal-input:focus-within {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.modal-input svg {
  width: 1.125rem;
  height: 1.125rem;
  margin-left: 0.875rem;
  color: #94a3b8;
}

.modal-input input {
  min-width: 0;
  flex: 1;
  padding: 0.75rem;
  border: 0;
  outline: 0;
  color: #111827;
  font-size: 0.9375rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

/* ── Divider ── */
.divider {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.25rem;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #e5e7eb;
}

.divider span {
  font-size: 0.75rem;
  font-weight: 500;
  color: #9ca3af;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  white-space: nowrap;
}

/* ── Role Cards ── */
.role-section {
  margin-bottom: 1rem;
}

.role-label {
  text-align: center;
  font-size: 0.8125rem;
  color: #6b7280;
  margin-bottom: 1rem;
}

.role-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.625rem;
}

.role-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.375rem;
  padding: 0.875rem 0.5rem;
  border: 1.5px solid #e5e7eb;
  border-radius: 0.75rem;
  background: white;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
  font-family: inherit;
}

.role-card:hover {
  border-color: #93c5fd;
  background: #f8fafc;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.role-card.active {
  border-color: #2563eb;
  background: #eff6ff;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.role-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.5rem;
  background: #f1f5f9;
  color: #64748b;
  transition: all 0.2s;
}

.role-icon svg {
  width: 1.125rem;
  height: 1.125rem;
}

.role-card.active .role-icon {
  background: #2563eb;
  color: white;
}

.role-icon--super-admin { color: #7c3aed; }
.role-icon--mscs { color: #0891b2; }
.role-icon--marketing-sales { color: #059669; }
.role-icon--ssu { color: #d97706; }
.role-icon--tax { color: #dc2626; }
.role-icon--treasury { color: #2563eb; }

.role-card.active .role-icon--super-admin,
.role-card.active .role-icon--mscs,
.role-card.active .role-icon--marketing-sales,
.role-card.active .role-icon--ssu,
.role-card.active .role-icon--tax,
.role-card.active .role-icon--treasury {
  color: white;
}

.role-name {
  font-size: 0.8125rem;
  font-weight: 600;
  color: #111827;
}

.role-desc {
  font-size: 0.625rem;
  color: #9ca3af;
  line-height: 1.3;
}

.login-error {
  margin-top: 1rem;
  padding: 0.75rem 1rem;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  color: #b91c1c;
  text-align: center;
}

/* ── Responsive ── */
@media (max-width: 1024px) {
  .login-page {
    flex-direction: column;
  }

  .brand-panel {
    flex: none;
    min-height: 280px;
    padding: 2.5rem 2rem;
  }

  .brand-title {
    font-size: 1.75rem;
  }

  .brand-tagline {
    font-size: 0.9375rem;
    margin-bottom: 1.5rem;
  }

  .brand-features {
    display: none;
  }

  .auth-panel {
    flex: 1;
    padding: 2rem 1.5rem 3rem;
  }
}

@media (max-width: 480px) {
  .role-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .auth-header h2 {
    font-size: 1.5rem;
  }
}
</style>
