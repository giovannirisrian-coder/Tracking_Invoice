import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useUsersStore } from './users'
import { USER_STATUS, getActorRole, isReadOnlyUser } from '../utils/workflow'

const IP_LOOKUP_URL = 'https://api.ipify.org?format=json'

export const useAuthStore = defineStore('auth', () => {
  const currentUser = ref(null)

  const isAuthenticated = computed(() => !!currentUser.value)
  /** Permission tier: Super Admin | Admin | Viewer */
  const userRole = computed(() => currentUser.value?.role ?? null)
  /** Workflow actor (department) for Admin users, otherwise null */
  const actorRole = computed(() => getActorRole(currentUser.value))
  const isViewer = computed(() => isReadOnlyUser(currentUser.value))
  const isSuperAdmin = computed(() => currentUser.value?.role === 'Super Admin')
  const canViewDashboard = computed(() => currentUser.value?.viewDashboard !== false)
  const canExportDashboard = computed(() => !!currentUser.value?.exportDashboard)

  async function captureLastIpAddress(usersStore, userId) {
    try {
      const response = await fetch(IP_LOOKUP_URL)
      if (!response.ok) return
      const data = await response.json()
      if (typeof data.ip === 'string' && data.ip.trim()) {
        usersStore.updateUser(userId, { lastIpAddress: data.ip.trim() })
      }
    } catch {
      // Login must continue if the external IP lookup is unavailable.
    }
  }

  function completeLogin(usersStore, user) {
    const lastLogin = new Date().toISOString()
    usersStore.updateUser(user.id, { lastLogin, lastActivity: 'Login' })
    currentUser.value = { ...user, lastLogin, lastActivity: 'Login' }
    void captureLastIpAddress(usersStore, user.id)
    return { ok: true }
  }

  function login(email) {
    const usersStore = useUsersStore()
    const user = usersStore.getUserByEmail(email)
    if (!user) {
      return { ok: false, reason: 'not_found' }
    }
    if (user.status === USER_STATUS.INACTIVE) {
      return { ok: false, reason: 'inactive' }
    }
    return completeLogin(usersStore, user)
  }

  function loginAsRole(role) {
    const usersStore = useUsersStore()
    const user = usersStore.users.find((u) => u.role === role)
    if (!user) {
      return { ok: false, reason: 'not_found' }
    }
    if (user.status === USER_STATUS.INACTIVE) {
      return { ok: false, reason: 'inactive' }
    }
    return completeLogin(usersStore, user)
  }

  function loginAsUser(userId) {
    const usersStore = useUsersStore()
    const user = usersStore.getUserById(userId)
    if (!user) {
      return { ok: false, reason: 'not_found' }
    }
    if (user.status === USER_STATUS.INACTIVE) {
      return { ok: false, reason: 'inactive' }
    }
    return completeLogin(usersStore, user)
  }

  function logout() {
    currentUser.value = null
  }

  return {
    currentUser,
    isAuthenticated,
    userRole,
    actorRole,
    isViewer,
    isSuperAdmin,
    canViewDashboard,
    canExportDashboard,
    login,
    loginAsRole,
    loginAsUser,
    logout,
  }
})
