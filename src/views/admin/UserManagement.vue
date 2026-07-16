<template>
  <div class="user-management">
    <div class="page-actions">
      <button class="btn btn-primary" @click="openCreate">+ Create User</button>
    </div>

    <SearchFilter
      v-model:search="search"
      v-model:role-filter="roleFilter"
      :role-options="roles"
    />

    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="filteredUsers.length === 0">
            <td colspan="5" class="empty-row">No users found</td>
          </tr>
          <tr v-for="user in paginatedUsers" :key="user.id">
            <td>{{ user.name }}</td>
            <td>{{ user.email }}</td>
            <td><span class="role-badge">{{ user.role }}</span></td>
            <td>
              <span class="user-status-badge" :class="user.status === 'Active' ? 'active' : 'inactive'">
                {{ user.status }}
              </span>
            </td>
            <td class="actions-cell">
              <button class="action-btn edit" title="Edit" @click="openEdit(user)">
                <svg viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"/></svg>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <TablePagination
        :current-page="currentPage"
        :total-pages="totalPages"
        :total-items="totalItems"
        :range-start="rangeStart"
        :range-end="rangeEnd"
        :page-size="pageSize"
        :visible-pages="visiblePages"
        :page-size-options="pageSizeOptions"
        @previous="goToPrevious"
        @next="goToNext"
        @go-to-page="goToPage"
        @update:page-size="setPageSize"
      />
    </div>

    <Teleport to="body">
      <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>{{ editingUser ? 'Edit User' : 'Create User' }}</h3>
            <button class="close-btn" @click="closeModal">&times;</button>
          </div>
          <form @submit.prevent="saveUser" class="modal-body">
            <div class="form-group">
              <label class="form-label">Name <span class="required">*</span></label>
              <input v-model="form.name" class="form-input" required />
            </div>
            <div class="form-group">
              <label class="form-label">Email <span class="required">*</span></label>
              <input v-model="form.email" type="email" class="form-input" required />
            </div>
            <div class="form-group">
              <label class="form-label">Role <span class="required">*</span></label>
              <select v-model="form.role" class="form-input" required>
                <option v-for="r in roles" :key="r" :value="r">{{ r }}</option>
              </select>
            </div>
            <div v-if="editingUser" class="form-group">
              <label class="form-label">Status <span class="required">*</span></label>
              <select v-model="form.status" class="form-input" required>
                <option v-for="s in userStatuses" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" @click="closeModal">Cancel</button>
              <button type="submit" class="btn btn-primary">{{ editingUser ? 'Update' : 'Create' }}</button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useUsersStore } from '../../stores/users'
import SearchFilter from '../../components/common/SearchFilter.vue'
import TablePagination from '../../components/common/TablePagination.vue'
import { usePagination } from '../../composables/usePagination'
import { ROLES, USER_STATUS } from '../../utils/workflow'
import { toastSuccess, toastError, toastMessages } from '../../utils/toast'

const usersStore = useUsersStore()
const roles = ROLES
const userStatuses = [USER_STATUS.ACTIVE, USER_STATUS.INACTIVE]

const search = ref('')
const roleFilter = ref('')
const showModal = ref(false)
const editingUser = ref(null)
const form = ref({ name: '', email: '', role: 'MSCS', status: USER_STATUS.ACTIVE })

const filteredUsers = computed(() => {
  let result = usersStore.users
  if (roleFilter.value) {
    result = result.filter((u) => u.role === roleFilter.value)
  }
  if (search.value) {
    const q = search.value.toLowerCase()
    result = result.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    )
  }
  return result
})

const {
  currentPage,
  pageSize,
  totalItems,
  totalPages,
  paginatedItems: paginatedUsers,
  rangeStart,
  rangeEnd,
  visiblePages,
  pageSizeOptions,
  goToPage,
  goToPrevious,
  goToNext,
  setPageSize,
} = usePagination(filteredUsers)

function openCreate() {
  editingUser.value = null
  form.value = { name: '', email: '', role: 'MSCS', status: USER_STATUS.ACTIVE }
  showModal.value = true
}

function openEdit(user) {
  editingUser.value = user
  form.value = { name: user.name, email: user.email, role: user.role, status: user.status }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingUser.value = null
}

function saveUser() {
  if (editingUser.value) {
    const previousStatus = editingUser.value.status
    const result = usersStore.updateUser(editingUser.value.id, {
      name: form.value.name,
      email: form.value.email,
      role: form.value.role,
      status: form.value.status,
    })
    if (!result) {
      toastError(toastMessages.submitFailed)
      return
    }
    if (previousStatus !== form.value.status) {
      toastSuccess(toastMessages.userStatusUpdated(form.value.status))
    } else {
      toastSuccess(toastMessages.userUpdated)
    }
  } else {
    const result = usersStore.createUser({
      name: form.value.name,
      email: form.value.email,
      role: form.value.role,
    })
    if (!result) {
      toastError(toastMessages.submitFailed)
      return
    }
    toastSuccess(toastMessages.userCreated)
  }
  closeModal()
}
</script>

<style scoped>
.page-actions {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 1rem;
}
.table-container {
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e5e7eb;
  overflow-x: auto;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}
.data-table th {
  background: #f9fafb;
  padding: 0.75rem 1rem;
  text-align: left;
  font-weight: 600;
  color: #374151;
  border-bottom: 1px solid #e5e7eb;
}
.data-table td {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #f3f4f6;
  color: #4b5563;
}
.data-table tbody tr:hover { background: #f9fafb; }
.empty-row { text-align: center; padding: 2rem !important; color: #9ca3af; }
.role-badge {
  display: inline-block;
  padding: 0.2rem 0.6rem;
  background: #eff6ff;
  color: #1e40af;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
}
.user-status-badge {
  display: inline-block;
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
}
.user-status-badge.active { background: #dcfce7; color: #166534; }
.user-status-badge.inactive { background: #f3f4f6; color: #6b7280; }
.actions-cell { display: flex; gap: 0.375rem; }
.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border: none;
  border-radius: 0.375rem;
  cursor: pointer;
}
.action-btn svg { width: 1rem; height: 1rem; }
.action-btn.edit { background: #f0fdf4; color: #16a34a; }
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}
.modal-content {
  background: white;
  border-radius: 0.75rem;
  width: 100%;
  max-width: 440px;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
}
.modal-header h3 { margin: 0; font-size: 1.125rem; }
.close-btn { background: none; border: none; font-size: 1.5rem; cursor: pointer; color: #6b7280; }
.modal-body { padding: 1.5rem; }
.modal-footer { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1rem; }
.form-group { margin-bottom: 1rem; }
.form-label { display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.375rem; }
.required { color: #ef4444; }
.form-input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.875rem;
}
.form-input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
</style>
