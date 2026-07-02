import { defineStore } from 'pinia'
import { ref } from 'vue'
import { mockUsers } from '../data/mockData'

export const useUsersStore = defineStore('users', () => {
  const users = ref([...mockUsers])

  function getUserById(id) {
    return users.value.find((u) => u.id === id)
  }

  function createUser(userData) {
    const user = {
      id: crypto.randomUUID(),
      name: userData.name,
      email: userData.email,
      role: userData.role,
    }
    users.value.push(user)
    return user
  }

  function updateUser(id, userData) {
    const idx = users.value.findIndex((u) => u.id === id)
    if (idx === -1) return null
    users.value[idx] = { ...users.value[idx], ...userData }
    return users.value[idx]
  }

  function deleteUser(id) {
    const idx = users.value.findIndex((u) => u.id === id)
    if (idx === -1) return false
    users.value.splice(idx, 1)
    return true
  }

  return { users, getUserById, createUser, updateUser, deleteUser }
})
