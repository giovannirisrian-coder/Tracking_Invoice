import { defineStore } from 'pinia'
import { ref } from 'vue'
import { mockUsers } from '../data/mockData'
import { USER_STATUS, normalizeDepartment } from '../utils/workflow'

const STORAGE_KEY = 'tracking-invoice-users'

function normalizeUser(user) {
  const department = user.role === 'Super Admin'
    ? ''
    : normalizeDepartment(user.department || '')
  return {
    ...user,
    department,
    createdBy: user.createdBy || 'System Administrator',
    updatedBy: user.updatedBy || '',
    updatedAt: user.updatedAt || null,
    lastActivity: user.lastActivity || (user.lastLogin ? 'Login' : ''),
    lastIpAddress: user.lastIpAddress || '',
  }
}

function loadUsers() {
  try {
    const savedUsers = JSON.parse(localStorage.getItem(STORAGE_KEY))
    const source = Array.isArray(savedUsers) ? savedUsers : mockUsers
    const normalized = source.map(normalizeUser)
    const needsMigration = source.some(
      (user, index) => user.department !== normalized[index].department
    )
    if (needsMigration) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized))
    }
    return normalized
  } catch {
    return mockUsers.map(normalizeUser)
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
      department: userData.role === 'Super Admin' ? '' : normalizeDepartment(userData.department || ''),
      employeeId: userData.employeeId || '',
      viewDashboard,
      exportDashboard: viewDashboard && !!userData.exportDashboard,
      lastLogin: null,
      lastActivity: 'Account Created',
      lastIpAddress: '',
      createdBy: userData.auditActor || 'System Administrator',
      createdAt: now,
      updatedBy: '',
      updatedAt: null,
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
    const { auditActor, ...changes } = userData
    const next = { ...previous, ...changes }
    if (auditActor) {
      next.updatedBy = auditActor
      next.updatedAt = new Date().toISOString()
      next.lastActivity = 'Account Details Updated'
    }
    if (next.role === 'Super Admin') {
      next.department = ''
    } else if (next.department) {
      next.department = normalizeDepartment(next.department)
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

  function recordActivityByUserName(userName, activity) {
    if (!userName || !activity) return null
    const user = users.value.find((item) => item.name === userName)
    if (!user) return null
    return updateUser(user.id, { lastActivity: activity })
  }

  return {
    users,
    getUserById,
    getUserByEmail,
    createUser,
    updateUser,
    updatePassword,
    recordActivityByUserName,
  }
})
