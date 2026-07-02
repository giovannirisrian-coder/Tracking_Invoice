<template>
  <div class="dashboard">
    <div class="welcome-card">
      <h2>Welcome, {{ auth.currentUser?.name }}</h2>
      <p>You are logged in as <strong>{{ auth.userRole }}</strong></p>
    </div>

    <div class="stats-grid">
      <div v-for="stat in stats" :key="stat.label" class="stat-card" :class="stat.color">
        <span class="stat-value">{{ stat.value }}</span>
        <span class="stat-label">{{ stat.label }}</span>
      </div>
    </div>

    <div class="quick-links">
      <h3>Quick Navigation</h3>
      <div class="links-grid">
        <router-link v-for="link in quickLinks" :key="link.path" :to="link.path" class="quick-link">
          <span class="link-icon" v-html="link.icon"></span>
          <span>{{ link.label }}</span>
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useTransactionsStore } from '../stores/transactions'
import { STATUSES } from '../utils/workflow'

const auth = useAuthStore()
const txStore = useTransactionsStore()

const stats = computed(() => {
  const all = txStore.transactions
  return [
    { label: 'Total Transactions', value: all.length, color: 'blue' },
    { label: 'On Approval', value: all.filter((t) => t.status === STATUSES.ON_APPROVAL).length, color: 'yellow' },
    { label: 'Need Review', value: all.filter((t) => t.status === STATUSES.NEED_REVIEW).length, color: 'red' },
    { label: 'Completed', value: all.filter((t) => t.status === STATUSES.COMPLETED).length, color: 'green' },
  ]
})

const quickLinks = computed(() => {
  const role = auth.userRole
  const links = []
  if (role === 'Admin') {
    links.push({ path: '/users', label: 'User Management', icon: '👥' })
  }
  if (role === 'MSAS') {
    links.push({ path: '/my-request', label: 'My Request', icon: '📋' })
  }
  if (['Sales', 'SSU', 'Tax', 'Banking'].includes(role)) {
    links.push({ path: '/my-approval', label: 'My Approval', icon: '✅' })
  }
  return links
})
</script>

<style scoped>
.welcome-card {
  background: white;
  border-radius: 0.75rem;
  padding: 1.5rem 2rem;
  border: 1px solid #e5e7eb;
  margin-bottom: 1.5rem;
}
.welcome-card h2 { margin: 0 0 0.5rem; font-size: 1.25rem; }
.welcome-card p { margin: 0; color: #6b7280; }
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}
.stat-card {
  background: white;
  border-radius: 0.75rem;
  padding: 1.25rem;
  border: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
}
.stat-value { font-size: 2rem; font-weight: 700; }
.stat-label { font-size: 0.8125rem; color: #6b7280; margin-top: 0.25rem; }
.stat-card.blue .stat-value { color: #2563eb; }
.stat-card.yellow .stat-value { color: #ca8a04; }
.stat-card.red .stat-value { color: #dc2626; }
.stat-card.green .stat-value { color: #16a34a; }
.quick-links {
  background: white;
  border-radius: 0.75rem;
  padding: 1.5rem;
  border: 1px solid #e5e7eb;
}
.quick-links h3 { margin: 0 0 1rem; font-size: 1rem; }
.links-grid { display: flex; flex-wrap: wrap; gap: 0.75rem; }
.quick-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.25rem;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  text-decoration: none;
  color: #374151;
  font-size: 0.875rem;
  font-weight: 500;
  transition: all 0.15s;
}
.quick-link:hover { background: #eff6ff; border-color: #93c5fd; color: #1e40af; }
.link-icon { font-size: 1.25rem; }
</style>
