<template>
  <div class="app-layout">
    <Sidebar />
    <main class="main-content">
      <header class="page-header">
        <h1 class="page-title">{{ pageTitle }}</h1>
        <div class="header-right">
          <NotificationBell />
          <div v-if="$slots.actions" class="header-actions">
            <slot name="actions" />
          </div>
        </div>
      </header>
      <div class="page-body">
        <router-view />
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from './Sidebar.vue'
import NotificationBell from '../common/NotificationBell.vue'

const route = useRoute()

const pageTitle = computed(() => {
  const titles = {
    Dashboard: 'Dashboard',
    UserManagement: 'Super Admin: User Management',
    MyRequest: 'My Request',
    MyApproval: 'My Approval',
    ChangePassword: 'Account Security',
    TransactionDetail: 'Transaction Detail',
    TransactionEdit: 'Transaction Form',
  }
  return titles[route.name] || 'Invoice Tracker'
})
</script>

<style scoped>
.app-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: #f8fafc;
}
.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.5rem 2rem;
  background: white;
  border-bottom: 1px solid #e5e7eb;
  flex-shrink: 0;
}
.page-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: #111827;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
}
.page-body {
  flex: 1;
  padding: 1.5rem 2rem;
  overflow: auto;
  overscroll-behavior: contain;
}
@media (max-width: 768px) {
  .page-header { padding: 1rem; }
  .page-body { padding: 1rem; }
  .page-title { font-size: 1.25rem; }
}
</style>
