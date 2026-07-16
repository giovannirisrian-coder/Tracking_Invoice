import { defineStore } from 'pinia'
import { ref } from 'vue'
import { mockUsers } from '../data/mockData'
import { USER_STATUS } from '../utils/workflow'

export const useUsersStore = defineStore('users', () => {
  const users = ref([...mockUsers])

  function getUserById(id) {
    return users.value.find((u) => u.id === id)
  }

  function getUserByEmail(email) {
    return users.value.find((u) => u.email === email)
  }

  function createUser(userData) {
    const now = new Date().toISOString()
    const viewDashboard = userData.viewDashboard !== false
    const user = {
      id: crypto.randomUUID(),
      name: userData.name,
      email: userData.email,
      role: userData.role,
      department: userData.role === 'Super Admin' ? '' : (userData.department || ''),
      employeeId: userData.employeeId || '',
      viewDashboard,
      exportDashboard: viewDashboard && !!userData.exportDashboard,
      lastLogin: null,
      createdAt: now,
      status: USER_STATUS.ACTIVE,
    }
    users.value.push(user)
    return user
  }

  function updateUser(id, userData) {
    const idx = users.value.findIndex((u) => u.id === id)
    if (idx === -1) return null
    const next = { ...users.value[idx], ...userData }
    if (next.role === 'Super Admin') {
      next.department = ''
    }
    if (next.viewDashboard === false) {
      next.exportDashboard = false
    }
    users.value[idx] = next
    return users.value[idx]
  }

  return { users, getUserById, getUserByEmail, createUser, updateUser }
})
