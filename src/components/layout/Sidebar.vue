<template>
  <aside class="sidebar" :class="{ collapsed: isCollapsed }">
    <div class="sidebar-header">
      <div class="logo">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/>
          <rect x="9" y="3" width="6" height="4" rx="1"/>
          <path d="M9 12h6M9 16h6"/>
        </svg>
        <span v-if="!isCollapsed" class="logo-text">Invoice Tracker</span>
      </div>
      <button class="toggle-btn" @click="isCollapsed = !isCollapsed" aria-label="Toggle sidebar">
        <svg viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clip-rule="evenodd"/>
        </svg>
      </button>
    </div>

    <nav class="sidebar-nav">
      <router-link
        v-for="item in menuItems"
        :key="item.path"
        :to="item.path"
        class="nav-item"
        :title="item.label"
      >
        <span class="nav-icon" v-html="item.icon"></span>
        <span v-if="!isCollapsed" class="nav-label">{{ item.label }}</span>
      </router-link>
    </nav>

    <div class="sidebar-footer">
      <div v-if="!isCollapsed" class="user-info">
        <div class="user-avatar">{{ initials }}</div>
        <div class="user-details">
          <span class="user-name">{{ auth.currentUser?.name }}</span>
          <span class="user-role">{{ userRoleLabel }}</span>
        </div>
      </div>
      <button class="logout-btn" @click="handleLogout" :title="'Logout'">
        <svg viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clip-rule="evenodd"/>
        </svg>
        <span v-if="!isCollapsed">Logout</span>
      </button>
    </div>
  </aside>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { toastSuccess, toastMessages } from '../../utils/toast'

const auth = useAuthStore()
const router = useRouter()
const isCollapsed = ref(false)

const initials = computed(() => {
  const name = auth.currentUser?.name || ''
  return name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
})

const userRoleLabel = computed(() => {
  const user = auth.currentUser
  if (!user) return ''
  if (user.role === 'Admin' && user.department) {
    return `${user.role} · ${user.department}`
  }
  return user.role
})

const dashboardIcon = '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z"/></svg>'
const myRequestIcon = '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L10 2.586A2 2 0 008.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z" clip-rule="evenodd"/></svg>'
const myApprovalIcon = '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/></svg>'

const menuItems = computed(() => {
  const role = auth.userRole
  const actor = auth.actorRole
  const items = []

  if (auth.canViewDashboard) {
    items.push({
      path: '/dashboard',
      label: 'Dashboard',
      icon: dashboardIcon,
    })
  }

  if (role === 'Super Admin') {
    items.push({
      path: '/users',
      label: 'User Management',
      icon: '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"/></svg>',
    })
  }
  if (actor === 'MSCS') {
    items.push({
      path: '/create-new',
      label: 'Create New',
      icon: '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clip-rule="evenodd"/></svg>',
    })
    items.push({
      path: '/my-request',
      label: 'My Request',
      icon: myRequestIcon,
    })
  }
  if (['Sales', 'SSU', 'Tax', 'Banking'].includes(actor)) {
    items.push({
      path: '/my-approval',
      label: 'My Approval',
      icon: myApprovalIcon,
    })
  }
  // Viewer: one worklist menu by department (MSCS → My Request; others → My Approval)
  if (role === 'Viewer') {
    const department = auth.currentUser?.department
    if (department === 'MSCS') {
      items.push({
        path: '/my-request',
        label: 'My Request',
        icon: myRequestIcon,
      })
    } else {
      items.push({
        path: '/my-approval',
        label: 'My Approval',
        icon: myApprovalIcon,
      })
    }
  }

  items.push({
    path: '/change-password',
    label: 'Change Password',
    icon: '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5 8V6a5 5 0 0110 0v2a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2zm2-2a3 3 0 116 0v2H7V6zm3 5a1 1 0 00-1 1v2a1 1 0 102 0v-2a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>',
  })

  return items
})

function handleLogout() {
  auth.logout()
  toastSuccess(toastMessages.logoutSuccess)
  router.push('/login')
}
</script>

<style scoped>
.sidebar {
  width: 260px;
  min-height: 100vh;
  background: linear-gradient(180deg, #1e3a5f 0%, #0f2744 100%);
  color: white;
  display: flex;
  flex-direction: column;
  transition: width 0.2s;
  flex-shrink: 0;
}
.sidebar.collapsed { width: 68px; }
.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem 1rem;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}
.logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  overflow: hidden;
}
.logo svg { width: 1.75rem; height: 1.75rem; flex-shrink: 0; }
.logo-text {
  font-weight: 700;
  font-size: 1rem;
  white-space: nowrap;
}
.toggle-btn {
  background: rgba(255,255,255,0.1);
  border: none;
  color: white;
  padding: 0.375rem;
  border-radius: 0.375rem;
  cursor: pointer;
  display: flex;
}
.toggle-btn svg { width: 1rem; height: 1rem; }
.sidebar-nav {
  flex: 1;
  padding: 1rem 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.nav-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  color: rgba(255,255,255,0.75);
  text-decoration: none;
  transition: all 0.15s;
  white-space: nowrap;
}
.nav-item:hover {
  background: rgba(255,255,255,0.1);
  color: white;
}
.nav-item.router-link-active {
  background: rgba(255,255,255,0.15);
  color: white;
  font-weight: 600;
}
.nav-icon :deep(svg) { width: 1.25rem; height: 1.25rem; flex-shrink: 0; }
.nav-label { font-size: 0.875rem; }
.sidebar-footer {
  padding: 1rem;
  border-top: 1px solid rgba(255,255,255,0.1);
}
.user-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}
.user-avatar {
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  background: rgba(255,255,255,0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 700;
  flex-shrink: 0;
}
.user-details { display: flex; flex-direction: column; overflow: hidden; }
.user-name { font-size: 0.8125rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.user-role { font-size: 0.6875rem; color: rgba(255,255,255,0.6); }
.logout-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.5rem 0.75rem;
  background: rgba(255,255,255,0.08);
  border: none;
  color: rgba(255,255,255,0.8);
  border-radius: 0.375rem;
  cursor: pointer;
  font-size: 0.8125rem;
  transition: background 0.15s;
}
.logout-btn:hover { background: rgba(255,255,255,0.15); }
.logout-btn svg { width: 1rem; height: 1rem; }

@media (max-width: 768px) {
  .sidebar {
    position: fixed;
    z-index: 100;
    transform: translateX(0);
  }
  .sidebar.collapsed {
    transform: translateX(-100%);
    width: 260px;
  }
}
</style>
