<template>
  <div class="user-management">
    <div class="page-actions">
      <div class="export-actions">
        <button
          type="button"
          class="icon-action-btn"
          title="Export to Excel"
          @click="handleExportExcel"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M3 3a1 1 0 011-1h4a1 1 0 011 1v2h2V3a1 1 0 011-1h4a1 1 0 011 1v14a1 1 0 01-1 1h-4a1 1 0 01-1-1v-2H9v2a1 1 0 01-1 1H4a1 1 0 01-1-1V3zm6 10V7h2v6H9zm-4 2h2V5H5v10zm10 0h-2V5h2v10z"/>
          </svg>
          <span>Excel</span>
        </button>
        <button
          type="button"
          class="icon-action-btn"
          title="Export to PDF"
          @click="handleExportPdf"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fill-rule="evenodd" d="M4 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V8.414A2 2 0 0013.414 7L9 2.586A2 2 0 007.586 2H4zm4 6a1 1 0 011-1h.01a1 1 0 110 2H9a1 1 0 01-1-1zm-2 3a1 1 0 100 2h6a1 1 0 100-2H6zm0 3a1 1 0 100 2h4a1 1 0 100-2H6z" clip-rule="evenodd"/>
          </svg>
          <span>PDF</span>
        </button>
      </div>
      <button class="btn btn-primary" @click="openCreate">+ Create User</button>
    </div>

    <div class="filter-bar">
      <div class="search-box">
        <svg class="search-icon" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd"/>
        </svg>
        <input
          v-model="search"
          type="text"
          placeholder="Search name, email, employee ID..."
          class="search-input"
        />
      </div>
      <select v-model="statusFilter" class="filter-select">
        <option value="">All Statuses</option>
        <option v-for="s in userStatuses" :key="s" :value="s">{{ s }}</option>
      </select>
      <select v-model="roleFilter" class="filter-select">
        <option value="">All Roles</option>
        <option v-for="r in roles" :key="r" :value="r">{{ r }}</option>
      </select>
      <div class="date-filter">
        <label class="date-label">Last Login</label>
        <input v-model="lastLoginFrom" type="date" class="filter-select date-input" />
        <span class="date-sep">–</span>
        <input v-model="lastLoginTo" type="date" class="filter-select date-input" />
      </div>
      <div class="date-filter">
        <label class="date-label">Created At</label>
        <input v-model="createdAtFrom" type="date" class="filter-select date-input" />
        <span class="date-sep">–</span>
        <input v-model="createdAtTo" type="date" class="filter-select date-input" />
      </div>
      <button v-if="hasActiveFilters" type="button" class="clear-filters-btn" @click="clearFilters">
        Clear filters
      </button>
    </div>

    <div class="table-container">
      <div class="table-scroll-content">
        <table class="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Department</th>
            <th>Employee ID</th>
            <th>Status</th>
            <th>Active At</th>
            <th>Inactive At</th>
            <th>View Dashboard</th>
            <th>Export Dashboard</th>
            <th>Last Login</th>
            <th>Last Activity</th>
            <th>Last IP Address</th>
            <th>Created By</th>
            <th>Created At</th>
            <th>Updated By</th>
            <th>Updated At</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="filteredUsers.length === 0">
            <td colspan="18" class="empty-row">No users found</td>
          </tr>
          <tr v-for="user in paginatedUsers" :key="user.id">
            <td>{{ user.name }}</td>
            <td>{{ user.email }}</td>
            <td><span class="role-badge">{{ user.role }}</span></td>
            <td>{{ user.role === 'Super Admin' ? '—' : (user.department || '—') }}</td>
            <td>{{ user.employeeId || '—' }}</td>
            <td>
              <span class="user-status-badge" :class="user.status === 'Active' ? 'active' : 'inactive'">
                {{ user.status }}
              </span>
            </td>
            <td class="datetime-cell">{{ formatDateTime(user.activeAt) }}</td>
            <td class="datetime-cell">{{ formatDateTime(user.inactiveAt) }}</td>
            <td>
              <span class="flag-badge" :class="user.viewDashboard !== false ? 'yes' : 'no'">
                {{ user.viewDashboard !== false ? 'Yes' : 'No' }}
              </span>
            </td>
            <td>
              <span class="flag-badge" :class="user.exportDashboard ? 'yes' : 'no'">
                {{ user.exportDashboard ? 'Yes' : 'No' }}
              </span>
            </td>
            <td class="datetime-cell">{{ formatDateTime(user.lastLogin) }}</td>
            <td class="activity-cell">{{ user.lastActivity || '—' }}</td>
            <td class="ip-address-cell">{{ user.lastIpAddress || '—' }}</td>
            <td>{{ user.createdBy || '—' }}</td>
            <td class="datetime-cell">{{ formatDateTime(user.createdAt) }}</td>
            <td>{{ user.updatedBy || '—' }}</td>
            <td class="datetime-cell">{{ formatDateTime(user.updatedAt) }}</td>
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
            <div class="form-row" :class="{ 'form-row--single': form.role === 'Super Admin' }">
              <div class="form-group">
                <label class="form-label">Role <span class="required">*</span></label>
                <select v-model="form.role" class="form-input" required @change="onRoleChange">
                  <option v-for="r in roles" :key="r" :value="r">{{ r }}</option>
                </select>
              </div>
              <div v-if="form.role !== 'Super Admin'" class="form-group">
                <label class="form-label">Department <span class="required">*</span></label>
                <select v-model="form.department" class="form-input" required>
                  <option v-for="d in departments" :key="d" :value="d">{{ d }}</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Employee ID</label>
              <input v-model="form.employeeId" class="form-input" />
            </div>
            <div v-if="editingUser" class="form-group">
              <label class="form-label">Status <span class="required">*</span></label>
              <select v-model="form.status" class="form-input" required>
                <option v-for="s in userStatuses" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div class="checkbox-group">
              <label class="checkbox-label">
                <input v-model="form.viewDashboard" type="checkbox" @change="onViewDashboardChange" />
                <span>View Dashboard</span>
              </label>
              <label class="checkbox-label" :class="{ disabled: !form.viewDashboard }">
                <input
                  v-model="form.exportDashboard"
                  type="checkbox"
                  :disabled="!form.viewDashboard"
                />
                <span>Export Dashboard</span>
              </label>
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
import { useAuthStore } from '../../stores/auth'
import TablePagination from '../../components/common/TablePagination.vue'
import { usePagination } from '../../composables/usePagination'
import { ROLES, DEPARTMENTS, USER_STATUS } from '../../utils/workflow'
import { formatDateTime } from '../../utils/formatters'
import { exportToExcel, exportToPdf } from '../../utils/exportFile'
import { toastSuccess, toastError, toastMessages } from '../../utils/toast'

const usersStore = useUsersStore()
const authStore = useAuthStore()
const roles = ROLES
const departments = DEPARTMENTS
const userStatuses = [USER_STATUS.ACTIVE, USER_STATUS.INACTIVE]

const search = ref('')
const statusFilter = ref('')
const roleFilter = ref('')
const lastLoginFrom = ref('')
const lastLoginTo = ref('')
const createdAtFrom = ref('')
const createdAtTo = ref('')
const showModal = ref(false)
const editingUser = ref(null)

const emptyForm = () => ({
  name: '',
  email: '',
  role: 'Admin',
  department: 'MSCS',
  employeeId: '',
  viewDashboard: true,
  exportDashboard: false,
  status: USER_STATUS.ACTIVE,
})

const form = ref(emptyForm())

/** Local calendar date (YYYY-MM-DD) — avoids UTC shift from toISOString() */
function toLocalDateKey(dateStr) {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return null
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function dateInRange(dateStr, from, to) {
  if (!from && !to) return true
  if (!dateStr) return false
  const day = toLocalDateKey(dateStr)
  if (!day) return false
  if (from && day < from) return false
  if (to && day > to) return false
  return true
}

function onRoleChange() {
  if (form.value.role === 'Super Admin') {
    form.value.department = ''
  } else if (!form.value.department) {
    form.value.department = 'MSCS'
  }
}

function onViewDashboardChange() {
  if (!form.value.viewDashboard) {
    form.value.exportDashboard = false
  }
}

function formatYesNo(value) {
  return value ? 'Yes' : 'No'
}

const filteredUsers = computed(() => {
  let result = usersStore.users
  if (statusFilter.value) {
    result = result.filter((u) => u.status === statusFilter.value)
  }
  if (roleFilter.value) {
    result = result.filter((u) => u.role === roleFilter.value)
  }
  if (lastLoginFrom.value || lastLoginTo.value) {
    result = result.filter((u) => dateInRange(u.lastLogin, lastLoginFrom.value, lastLoginTo.value))
  }
  if (createdAtFrom.value || createdAtTo.value) {
    result = result.filter((u) => dateInRange(u.createdAt, createdAtFrom.value, createdAtTo.value))
  }
  if (search.value) {
    const q = search.value.toLowerCase()
    result = result.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.employeeId || '').toLowerCase().includes(q)
    )
  }
  return result
})

const hasActiveFilters = computed(() =>
  !!(
    search.value ||
    statusFilter.value ||
    roleFilter.value ||
    lastLoginFrom.value ||
    lastLoginTo.value ||
    createdAtFrom.value ||
    createdAtTo.value
  )
)

function clearFilters() {
  search.value = ''
  statusFilter.value = ''
  roleFilter.value = ''
  lastLoginFrom.value = ''
  lastLoginTo.value = ''
  createdAtFrom.value = ''
  createdAtTo.value = ''
}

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

const exportHeaders = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'role', label: 'Role' },
  {
    key: 'department',
    label: 'Department',
    value: (u) => (u.role === 'Super Admin' ? '' : (u.department || '')),
  },
  { key: 'employeeId', label: 'Employee ID' },
  { key: 'status', label: 'Status' },
  { key: 'activeAt', label: 'Active At', value: (u) => formatDateTime(u.activeAt) },
  { key: 'inactiveAt', label: 'Inactive At', value: (u) => formatDateTime(u.inactiveAt) },
  {
    key: 'viewDashboard',
    label: 'View Dashboard',
    value: (u) => formatYesNo(u.viewDashboard !== false),
  },
  {
    key: 'exportDashboard',
    label: 'Export Dashboard',
    value: (u) => formatYesNo(!!u.exportDashboard && u.viewDashboard !== false),
  },
  { key: 'lastLogin', label: 'Last Login', value: (u) => formatDateTime(u.lastLogin) },
  { key: 'lastActivity', label: 'Last Activity', value: (u) => u.lastActivity || '—' },
  { key: 'lastIpAddress', label: 'Last IP Address', value: (u) => u.lastIpAddress || '—' },
  { key: 'createdBy', label: 'Created By', value: (u) => u.createdBy || '—' },
  { key: 'createdAt', label: 'Created At', value: (u) => formatDateTime(u.createdAt) },
  { key: 'updatedBy', label: 'Updated By', value: (u) => u.updatedBy || '—' },
  { key: 'updatedAt', label: 'Updated At', value: (u) => formatDateTime(u.updatedAt) },
]

function handleExportExcel() {
  exportToExcel(exportHeaders, filteredUsers.value, 'users-export')
  toastSuccess('User list exported to Excel')
}

function handleExportPdf() {
  const ok = exportToPdf('User Management', exportHeaders, filteredUsers.value, 'users-export')
  if (ok) {
    toastSuccess('PDF export opened — use Print to save')
  } else {
    toastError('Unable to open PDF export. Allow pop-ups and try again.')
  }
}

function openCreate() {
  editingUser.value = null
  form.value = emptyForm()
  showModal.value = true
}

function openEdit(user) {
  editingUser.value = user
  const viewDashboard = user.viewDashboard !== false
  form.value = {
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.role === 'Super Admin' ? '' : (user.department || 'MSCS'),
    employeeId: user.employeeId || '',
    viewDashboard,
    exportDashboard: viewDashboard && !!user.exportDashboard,
    status: user.status,
  }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingUser.value = null
}

function saveUser() {
  const viewDashboard = !!form.value.viewDashboard
  const exportDashboard = viewDashboard && !!form.value.exportDashboard
  const auditActor = authStore.currentUser?.name || 'System Administrator'
  const payload = {
    name: form.value.name,
    email: form.value.email,
    role: form.value.role,
    department: form.value.role === 'Super Admin' ? '' : form.value.department,
    employeeId: form.value.employeeId,
    viewDashboard,
    exportDashboard,
    auditActor,
  }

  if (editingUser.value) {
    const previousStatus = editingUser.value.status
    const result = usersStore.updateUser(editingUser.value.id, {
      ...payload,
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
    const result = usersStore.createUser(payload)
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
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}
.export-actions {
  display: flex;
  gap: 0.5rem;
}
.icon-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  background: white;
  color: #374151;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}
.icon-action-btn svg {
  width: 1rem;
  height: 1rem;
  color: #6b7280;
}
.icon-action-btn:hover {
  background: #f9fafb;
  border-color: #d1d5db;
}
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
  align-items: flex-end;
}
.search-box {
  position: relative;
  flex: 1;
  min-width: 220px;
}
.search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  width: 1rem;
  height: 1rem;
  color: #9ca3af;
}
.search-input {
  width: 100%;
  padding: 0.5rem 0.75rem 0.5rem 2.25rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  outline: none;
}
.search-input:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}
.filter-select {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  background: white;
  min-width: 130px;
  outline: none;
}
.filter-select:focus {
  border-color: #3b82f6;
}
.date-filter {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  flex-wrap: wrap;
}
.date-label {
  font-size: 0.75rem;
  font-weight: 500;
  color: #6b7280;
  white-space: nowrap;
}
.date-input {
  min-width: 0;
  width: 9.5rem;
}
.date-sep {
  color: #9ca3af;
  font-size: 0.875rem;
}
.clear-filters-btn {
  padding: 0.5rem 0.75rem;
  border: none;
  background: transparent;
  color: #3b82f6;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
}
.clear-filters-btn:hover {
  text-decoration: underline;
}
.table-container {
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e5e7eb;
  overflow-x: auto;
}
.table-scroll-content {
  width: max-content;
  min-width: 100%;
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
  white-space: nowrap;
}
.data-table td {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #f3f4f6;
  color: #4b5563;
}
.datetime-cell {
  white-space: nowrap;
  font-size: 0.8125rem;
}
.activity-cell {
  min-width: 9rem;
}
.ip-address-cell {
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.8125rem;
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
  white-space: nowrap;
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
.flag-badge {
  display: inline-block;
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
}
.flag-badge.yes { background: #dcfce7; color: #166534; }
.flag-badge.no { background: #f3f4f6; color: #6b7280; }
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
  max-width: 520px;
  max-height: 90vh;
  overflow-y: auto;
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
.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}
.form-row--single {
  grid-template-columns: 1fr;
}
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
.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  margin-bottom: 0.5rem;
  padding: 0.75rem 1rem;
  background: #f9fafb;
  border-radius: 0.5rem;
  border: 1px solid #e5e7eb;
}
.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: #374151;
  cursor: pointer;
}
.checkbox-label.disabled {
  color: #9ca3af;
  cursor: not-allowed;
}
.checkbox-label input {
  width: 1rem;
  height: 1rem;
  accent-color: #2563eb;
}
.checkbox-label input:disabled {
  cursor: not-allowed;
}
@media (max-width: 640px) {
  .form-row { grid-template-columns: 1fr; }
}
</style>
