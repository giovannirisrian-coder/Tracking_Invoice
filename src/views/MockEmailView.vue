<template>
  <main class="email-preview-page">
    <section class="email-shell">
      <header class="mail-toolbar">
        <div class="mail-brand">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="5" width="18" height="14" rx="2"/>
            <path d="M3 7l9 6 9-6"/>
          </svg>
          <div>
            <strong>Email Notification</strong>
            <span>Mock inbox preview</span>
          </div>
        </div>
        <span class="simulation-badge">Simulation</span>
      </header>

      <!-- Department inactivity alert (SLA mock) -->
      <article v-if="isInactivityEmail" class="email-card">
        <div class="email-meta">
          <div class="sender-avatar alert-avatar">IT</div>
          <div>
            <h1>Department Inactivity Alert — {{ department }}</h1>
            <p>From: Monitoring Invoice Alerts &lt;alerts@company.com&gt;</p>
            <p>To: Operations Distribution List</p>
          </div>
        </div>
        <div class="email-body">
          <div class="alert-banner">
            <strong>Priority Alert</strong>
            <span>{{ department }} · Aging 2+ days</span>
          </div>
          <p>Hello Team,</p>
          <p>
            This is an automated notification. There has been
            <strong>no activity in the {{ department }} department for over 48 hours</strong>
            regarding pending invoice requests.
          </p>
          <dl class="detail-grid">
            <div>
              <dt>Department</dt>
              <dd>{{ department }}</dd>
            </div>
            <div>
              <dt>Aging Status</dt>
              <dd class="aging-value">{{ agingLabel }}</dd>
            </div>
            <div>
              <dt>Pending Items</dt>
              <dd>{{ pendingCount }} request(s)</dd>
            </div>
            <div>
              <dt>SLA Threshold</dt>
              <dd>48 hours</dd>
            </div>
          </dl>
          <p>Please follow up with the responsible PIC to resolve the pending items.</p>
          <a class="cta-link" :href="pendingHref">
            View Pending Transactions
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 12h14M13 6l6 6-6 6"/>
            </svg>
          </a>
          <p class="security-note">
            This is a mock notification for demonstration purposes. No email was sent.
          </p>
        </div>
      </article>

      <!-- Password reset mock (existing flow) -->
      <article v-else-if="user" class="email-card">
        <div class="email-meta">
          <div class="sender-avatar">IT</div>
          <div>
            <h1>Reset your Monitoring Invoice password</h1>
            <p>From: Monitoring Invoice Security &lt;no-reply@company.com&gt;</p>
            <p>To: {{ user.email }}</p>
          </div>
        </div>
        <div class="email-body">
          <p>Hello {{ user.name }},</p>
          <p>
            We received a request to reset the password for your Monitoring Invoice account.
            Use the secure link below to choose a new password.
          </p>
          <router-link
            class="cta-link"
            :to="{ name: 'ResetPassword', query: { account: user.id } }"
          >
            Change Password
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 12h14M13 6l6 6-6 6"/>
            </svg>
          </router-link>
          <p class="security-note">
            This is a mock notification for demonstration purposes. No email was sent.
          </p>
        </div>
      </article>

      <article v-else class="email-card invalid-email">
        <h1>Email preview unavailable</h1>
        <p>The account attached to this mock notification could not be found.</p>
        <router-link to="/login">Return to login</router-link>
      </article>
    </section>
  </main>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUsersStore } from '../stores/users'
import { WORKFLOW_DEPARTMENTS } from '../utils/workflow'
import { getPendingWorklistPath } from '../utils/inactivityAlerts'

const route = useRoute()
const router = useRouter()
const usersStore = useUsersStore()

const isInactivityEmail = computed(() => route.query.type === 'inactivity')

const department = computed(() => {
  const raw = String(route.query.department || '')
  return WORKFLOW_DEPARTMENTS.includes(raw) ? raw : 'Unknown'
})

const idleDays = computed(() => {
  const n = Number(route.query.idleDays)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 2
})

const pendingCount = computed(() => {
  const n = Number(route.query.pending)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1
})

const agingLabel = computed(() => `${idleDays.value}+ days (2+ day SLA breached)`)

const pendingHref = computed(() => {
  const path = getPendingWorklistPath(department.value)
  return router.resolve(path).href
})

const user = computed(() => usersStore.getUserById(String(route.query.account || '')))
</script>

<style scoped>
.email-preview-page {
  min-height: 100vh;
  padding: 2.5rem 1rem;
  background: #eef2f7;
}
.email-shell {
  width: min(760px, 100%);
  margin: 0 auto;
}
.mail-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  border: 1px solid #dbe3ee;
  border-bottom: 0;
  border-radius: 0.875rem 0.875rem 0 0;
  background: #0f2744;
  color: white;
}
.mail-brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.mail-brand svg {
  width: 1.5rem;
  height: 1.5rem;
  color: #93c5fd;
}
.mail-brand div {
  display: flex;
  flex-direction: column;
}
.mail-brand span {
  color: #94a3b8;
  font-size: 0.75rem;
}
.simulation-badge {
  padding: 0.25rem 0.625rem;
  border: 1px solid rgba(147, 197, 253, 0.3);
  border-radius: 999px;
  background: rgba(59, 130, 246, 0.15);
  color: #bfdbfe;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.email-card {
  overflow: hidden;
  border: 1px solid #dbe3ee;
  border-radius: 0 0 0.875rem 0.875rem;
  background: white;
  box-shadow: 0 16px 40px rgba(15, 39, 68, 0.08);
}
.email-meta {
  display: flex;
  gap: 1rem;
  padding: 1.5rem;
  border-bottom: 1px solid #e5e7eb;
}
.sender-avatar {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
  background: #dbeafe;
  color: #1d4ed8;
  font-size: 0.75rem;
  font-weight: 800;
}
.sender-avatar.alert-avatar {
  background: #fee2e2;
  color: #b91c1c;
}
.email-meta h1 {
  margin-bottom: 0.375rem;
  color: #111827;
  font-size: 1.125rem;
}
.email-meta p {
  color: #64748b;
  font-size: 0.75rem;
}
.email-body {
  padding: 2rem 1.5rem 2.5rem;
  color: #374151;
}
.email-body p {
  margin-bottom: 1rem;
}
.alert-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
  padding: 0.75rem 1rem;
  border: 1px solid #fecaca;
  border-radius: 0.5rem;
  background: #fef2f2;
  color: #991b1b;
  font-size: 0.8125rem;
}
.alert-banner strong {
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin: 0 0 1.25rem;
  padding: 1rem;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  background: #f8fafc;
}
.detail-grid dt {
  color: #94a3b8;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.detail-grid dd {
  margin: 0.15rem 0 0;
  color: #111827;
  font-size: 0.875rem;
  font-weight: 600;
}
.aging-value {
  color: #b91c1c !important;
}
.cta-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0.5rem 0 1.5rem;
  padding: 0.75rem 1.25rem;
  border-radius: 0.5rem;
  background: #2563eb;
  color: white;
  font-size: 0.875rem;
  font-weight: 700;
  text-decoration: none;
}
.cta-link:hover {
  background: #1d4ed8;
}
.cta-link svg {
  width: 1rem;
  height: 1rem;
}
.email-body .security-note {
  margin: 0;
  padding: 0.875rem;
  border: 1px solid #dbeafe;
  border-radius: 0.5rem;
  background: #eff6ff;
  color: #475569;
  font-size: 0.75rem;
}
.invalid-email {
  padding: 3rem 2rem;
  text-align: center;
}
.invalid-email p {
  margin: 0.5rem 0 1.25rem;
  color: #64748b;
}
.invalid-email a {
  color: #2563eb;
  font-weight: 600;
}
@media (max-width: 520px) {
  .email-preview-page { padding: 1rem 0.75rem; }
  .simulation-badge { display: none; }
  .email-meta { padding: 1.25rem; }
  .email-body { padding: 1.5rem 1.25rem 2rem; }
  .detail-grid { grid-template-columns: 1fr; }
}
</style>
