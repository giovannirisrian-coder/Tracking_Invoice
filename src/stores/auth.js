import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useUsersStore } from './users'
import { USER_STATUS } from '../utils/workflow'

export const useAuthStore = defineStore('auth', () => {
  const currentUser = ref(null)

  const isAuthenticated = computed(() => !!currentUser.value)
  const userRole = computed(() => currentUser.value?.role ?? null)

  function login(email) {
    const usersStore = useUsersStore()
    const user = usersStore.getUserByEmail(email)
    if (!user) {
      return { ok: false, reason: 'not_found' }
    }
    if (user.status === USER_STATUS.INACTIVE) {
      return { ok: false, reason: 'inactive' }
    }
    currentUser.value = { ...user }
    return { ok: true }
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
    currentUser.value = { ...user }
    return { ok: true }
  }

  function logout() {
    currentUser.value = null
  }

  return { currentUser, isAuthenticated, userRole, login, loginAsRole, logout }
})
