import { defineStore } from 'pinia'
import { ref } from 'vue'
import { mockUsers } from '../data/mockData'
import { USER_STATUS } from '../utils/workflow'

const STORAGE_KEY = 'tracking-invoice-users'

function loadUsers() {
  try {
    const savedUsers = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(savedUsers) ? savedUsers : [...mockUsers]
  } catch {
    return [...mockUsers]
  }
}

export const useUsersStore = defineStore('users', () => {
  const users = ref(loadUsers())

  function persistUsers() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users.value))
  }

  function getUserById(id) {
    return users.value.find((u) => u.id === id)
  }

  function getUserByEmail(email) {
    const normalizedEmail = String(email).trim().toLowerCase()
    return users.value.find((u) => u.email.toLowerCase() === normalizedEmail)
  }

  function applyStatusTimestamps(user, status, now = new Date().toISOString()) {
    if (status === USER_STATUS.ACTIVE) {
      user.activeAt = now
      user.inactiveAt = null
    } else if (status === USER_STATUS.INACTIVE) {
      user.inactiveAt = now
      user.activeAt = null
    }
    return user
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
      activeAt: now,
      inactiveAt: null,
    }
    users.value.push(user)
    persistUsers()
    return user
  }

  function updateUser(id, userData) {
    const idx = users.value.findIndex((u) => u.id === id)
    if (idx === -1) return null
    const previous = users.value[idx]
    const next = { ...previous, ...userData }
    if (next.role === 'Super Admin') {
      next.department = ''
    }
    if (next.viewDashboard === false) {
      next.exportDashboard = false
    }
    if (userData.status !== undefined && userData.status !== previous.status) {
      applyStatusTimestamps(next, userData.status)
    }
    users.value[idx] = next
    persistUsers()
    return users.value[idx]
  }

  function updatePassword(id) {
    return updateUser(id, { passwordUpdatedAt: new Date().toISOString() })
  }

  return { users, getUserById, getUserByEmail, createUser, updateUser, updatePassword }
})
