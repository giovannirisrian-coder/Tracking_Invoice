<template>
  <div class="notification-bell" ref="rootEl">
    <button
      type="button"
      class="bell-trigger"
      :aria-expanded="isOpen"
      aria-haspopup="true"
      aria-label="Warning notifications"
      @click="toggle"
    >
      <!-- Lucide Bell icon -->
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      <span v-if="alerts.length" class="bell-badge" aria-hidden="true">
        {{ alerts.length > 9 ? '9+' : alerts.length }}
      </span>
    </button>

    <div v-if="isOpen" class="bell-dropdown" role="menu">
      <div class="dropdown-header">
        <span class="dropdown-title">Warning Notifications</span>
        <span v-if="alerts.length" class="dropdown-count">{{ alerts.length }} active</span>
      </div>

      <ul v-if="alerts.length" class="alert-list">
        <li v-for="alert in alerts" :key="alert.id">
          <button
            type="button"
            class="alert-item"
            role="menuitem"
            @click="openMockEmail(alert)"
          >
            <span class="alert-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="currentColor">
                <path
                  fill-rule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 10-2 0 1 1 0 002 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                  clip-rule="evenodd"
                />
              </svg>
            </span>
            <span class="alert-body">
              <span class="alert-dept">{{ alert.department }}</span>
              <span class="alert-message">{{ alert.message }}</span>
              <span class="alert-meta">{{ alert.idleDays }}+ days idle · {{ alert.pendingCount }} pending</span>
            </span>
          </button>
        </li>
      </ul>

      <p v-else class="empty-state">No departmental inactivity alerts.</p>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useTransactionsStore } from '../../stores/transactions'
import { buildInactivityAlerts } from '../../utils/inactivityAlerts'

const router = useRouter()
const auth = useAuthStore()
const transactionsStore = useTransactionsStore()

const isOpen = ref(false)
const rootEl = ref(null)

/** Only show inactivity warnings for the signed-in user's department */
const alerts = computed(() => {
  const department = auth.currentUser?.department
  if (!department) return []
  return buildInactivityAlerts(transactionsStore.transactions).filter(
    (alert) => alert.department === department
  )
})

function toggle() {
  isOpen.value = !isOpen.value
}

function close() {
  isOpen.value = false
}

function onDocumentClick(event) {
  if (!rootEl.value?.contains(event.target)) close()
}

function onKeydown(event) {
  if (event.key === 'Escape') close()
}

function openMockEmail(alert) {
  const href = router.resolve({
    name: 'MockEmail',
    query: {
      type: 'inactivity',
      department: alert.department,
      idleDays: String(alert.idleDays),
      pending: String(alert.pendingCount),
    },
  }).href
  window.open(href, '_blank', 'noopener,noreferrer')
  close()
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped>
.notification-bell {
  position: relative;
  flex-shrink: 0;
}

.bell-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  border: 1px solid #e5e7eb;
  border-radius: 0.625rem;
  background: white;
  color: #374151;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s, box-shadow 0.15s;
}

.bell-trigger:hover {
  background: #f9fafb;
  border-color: #d1d5db;
  color: #111827;
}

.bell-trigger:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

.bell-badge {
  position: absolute;
  top: -0.5rem;
  right: -0.5rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.5rem;
  height: 1.5rem;
  padding: 0 0.4rem;
  border: 2px solid white;
  border-radius: 9999px;
  background: #b91c1c;
  color: white;
  font-size: 0.75rem;
  font-weight: 800;
  line-height: 1;
  text-align: center;
  box-shadow: 0 2px 6px rgba(185, 28, 28, 0.35);
}

.bell-dropdown {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  z-index: 60;
  width: min(22.5rem, calc(100vw - 2rem));
  overflow: hidden;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  background: white;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12);
}

.dropdown-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.875rem 1rem;
  border-bottom: 1px solid #f3f4f6;
  background: #fafafa;
}

.dropdown-title {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #111827;
}

.dropdown-count {
  padding: 0.15rem 0.5rem;
  border-radius: 9999px;
  background: #fee2e2;
  color: #991b1b;
  font-size: 0.6875rem;
  font-weight: 700;
}

.alert-list {
  margin: 0;
  padding: 0.375rem;
  list-style: none;
  max-height: 22rem;
  overflow-y: auto;
}

.alert-item {
  display: flex;
  gap: 0.75rem;
  width: 100%;
  padding: 0.75rem;
  border: none;
  border-radius: 0.5rem;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s;
}

.alert-item:hover {
  background: #fef2f2;
}

.alert-icon {
  display: grid;
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.375rem;
  background: #fee2e2;
  color: #dc2626;
}

.alert-icon svg {
  width: 1rem;
  height: 1rem;
}

.alert-body {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
}

.alert-dept {
  font-size: 0.75rem;
  font-weight: 700;
  color: #991b1b;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.alert-message {
  color: #374151;
  font-size: 0.8125rem;
  line-height: 1.4;
}

.alert-meta {
  color: #9ca3af;
  font-size: 0.6875rem;
}

.empty-state {
  margin: 0;
  padding: 1.5rem 1rem;
  color: #9ca3af;
  font-size: 0.8125rem;
  text-align: center;
}
</style>
