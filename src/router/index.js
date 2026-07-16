import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { canViewerAccessRoute, getDefaultRouteForUser } from '../utils/workflow'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/LoginView.vue'),
    meta: { guest: true },
  },
  {
    path: '/mock-email',
    name: 'MockEmail',
    component: () => import('../views/MockEmailView.vue'),
  },
  {
    path: '/reset-password',
    name: 'ResetPassword',
    component: () => import('../views/ResetPasswordView.vue'),
  },
  {
    path: '/',
    component: () => import('../components/layout/AppLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: () => {
          const auth = useAuthStore()
          return { name: getDefaultRouteForUser(auth.currentUser) }
        },
      },
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/shared/Dashboard.vue'),
      },
      {
        path: 'users',
        name: 'UserManagement',
        component: () => import('../views/admin/UserManagement.vue'),
        meta: { roles: ['Super Admin'] },
      },
      {
        path: 'change-password',
        name: 'ChangePassword',
        component: () => import('../views/shared/ChangePassword.vue'),
      },
      {
        path: 'create-new',
        name: 'CreateNew',
        component: () => import('../views/mscs/CreateNew.vue'),
        meta: { actorRoles: ['MSCS'] },
      },
      {
        path: 'my-request',
        name: 'MyRequest',
        component: () => import('../views/mscs/MyRequest.vue'),
        meta: { actorRoles: ['MSCS'], allowViewer: true },
      },
      {
        path: 'my-approval',
        name: 'MyApproval',
        component: () => import('../views/shared/MyApproval.vue'),
        meta: { actorRoles: ['Sales', 'SSU', 'Tax', 'Banking'], allowViewer: true },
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
    return { name: getDefaultRouteForUser(auth.currentUser) }
  }
  if (to.meta.roles && !to.meta.roles.includes(auth.userRole)) {
    return { name: getDefaultRouteForUser(auth.currentUser) }
  }
  if (to.meta.actorRoles) {
    const allowedByActor = to.meta.actorRoles.includes(auth.actorRole)
    const allowedAsViewer =
      to.meta.allowViewer && auth.isViewer && canViewerAccessRoute(auth.currentUser, to.name)
    if (!allowedByActor && !allowedAsViewer) {
      return { name: getDefaultRouteForUser(auth.currentUser) }
    }
  }
  if (to.name === 'TransactionEdit' && auth.isViewer) {
    return { name: 'TransactionDetail', params: { id: to.params.id } }
  }
})

export default router
