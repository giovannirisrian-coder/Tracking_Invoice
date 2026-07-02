import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/LoginView.vue'),
    meta: { guest: true },
  },
  {
    path: '/',
    component: () => import('../components/layout/AppLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: '/dashboard' },
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/DashboardView.vue'),
      },
      {
        path: 'users',
        name: 'UserManagement',
        component: () => import('../views/admin/UserManagement.vue'),
        meta: { roles: ['Admin'] },
      },
      {
        path: 'my-request',
        name: 'MyRequest',
        component: () => import('../views/msas/MyRequest.vue'),
        meta: { roles: ['MSAS'] },
      },
      {
        path: 'my-approval',
        name: 'MyApproval',
        component: () => import('../views/shared/MyApproval.vue'),
        meta: { roles: ['Sales', 'SSU', 'Tax', 'Banking'] },
      },
      {
        path: 'transaction/:id',
        name: 'TransactionDetail',
        component: () => import('../views/shared/TransactionDetail.vue'),
      },
      {
        path: 'transaction/:id/edit',
        name: 'TransactionEdit',
        component: () => import('../views/shared/TransactionForm.vue'),
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'Login' }
  }
  if (to.meta.guest && auth.isAuthenticated) {
    return { name: 'Dashboard' }
  }
  if (to.meta.roles && !to.meta.roles.includes(auth.userRole)) {
    return { name: 'Dashboard' }
  }
})

export default router
