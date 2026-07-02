import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { mockUsers } from '../data/mockData'

export const useAuthStore = defineStore('auth', () => {
  const currentUser = ref(null)

  const isAuthenticated = computed(() => !!currentUser.value)
  const userRole = computed(() => currentUser.value?.role ?? null)

  function login(email) {
    const user = mockUsers.find((u) => u.email === email)
    if (user) {
      currentUser.value = { ...user }
      return true
    }
    return false
  }

  function loginAsRole(role) {
    const user = mockUsers.find((u) => u.role === role)
    if (user) {
      currentUser.value = { ...user }
      return true
    }
    return false
  }

  function logout() {
    currentUser.value = null
  }

  return { currentUser, isAuthenticated, userRole, login, loginAsRole, logout }
})
