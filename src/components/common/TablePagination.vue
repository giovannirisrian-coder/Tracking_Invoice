<template>
  <div v-if="totalItems > 0" class="table-pagination">
    <p class="pagination-count">
      Showing {{ rangeStart }}–{{ rangeEnd }} of {{ totalItems }} results
    </p>

    <div class="pagination-controls">
      <div class="page-size-selector">
        <label for="page-size-select">Rows per page</label>
        <select
          id="page-size-select"
          :value="pageSize"
          class="page-size-select"
          @change="onPageSizeChange"
        >
          <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">
            {{ opt === 'all' ? 'All' : opt }}
          </option>
        </select>
      </div>

      <div class="page-nav">
        <button
          class="nav-btn"
          :disabled="currentPage <= 1"
          title="Previous page"
          @click="$emit('previous')"
        >
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clip-rule="evenodd"/>
          </svg>
          Previous
        </button>

        <div class="page-numbers">
          <template v-for="(page, idx) in pageNumberItems" :key="`${page}-${idx}`">
            <span v-if="page === '...'" class="page-ellipsis">…</span>
            <button
              v-else
              class="page-btn"
              :class="{ active: page === currentPage }"
              :aria-current="page === currentPage ? 'page' : undefined"
              @click="$emit('go-to-page', page)"
            >
              {{ page }}
            </button>
          </template>
        </div>

        <button
          class="nav-btn"
          :disabled="currentPage >= totalPages"
          title="Next page"
          @click="$emit('next')"
        >
          Next
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clip-rule="evenodd"/>
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  currentPage: { type: Number, required: true },
  totalPages: { type: Number, required: true },
  totalItems: { type: Number, required: true },
  rangeStart: { type: Number, required: true },
  rangeEnd: { type: Number, required: true },
  pageSize: { type: [Number, String], required: true },
  visiblePages: { type: Array, required: true },
  pageSizeOptions: { type: Array, default: () => [5, 10, 15, 'all'] },
})

const emit = defineEmits(['previous', 'next', 'go-to-page', 'update:page-size'])

const pageNumberItems = computed(() => {
  const pages = props.visiblePages
  const items = []

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i]
    const prev = pages[i - 1]
    if (i > 0 && page - prev > 1) {
      items.push('...')
    }
    items.push(page)
  }

  return items
})

function onPageSizeChange(event) {
  const value = event.target.value
  const parsed = value === 'all' ? 'all' : Number(value)
  emit('update:page-size', parsed)
}
</script>

<style scoped>
.table-pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 1rem 1.5rem;
  padding: 0.875rem 1rem;
  border-top: 1px solid #e5e7eb;
  background: #fafafa;
  border-radius: 0 0 0.75rem 0.75rem;
}

.pagination-count {
  margin: 0;
  font-size: 0.8125rem;
  color: #6b7280;
  margin-right: auto;
}

.pagination-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
}

.page-size-selector {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.page-size-selector label {
  font-size: 0.8125rem;
  color: #6b7280;
  white-space: nowrap;
}

.page-size-select {
  padding: 0.375rem 1.75rem 0.375rem 0.625rem;
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  font-size: 0.8125rem;
  color: #374151;
  background: white url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%236b7280'%3E%3Cpath fill-rule='evenodd' d='M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z' clip-rule='evenodd'/%3E%3C/svg%3E") no-repeat right 0.4rem center / 1rem;
  appearance: none;
  cursor: pointer;
}

.page-size-select:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.page-nav {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.375rem 0.625rem;
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  background: white;
  color: #374151;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
}

.nav-btn svg {
  width: 1rem;
  height: 1rem;
}

.nav-btn:hover:not(:disabled) {
  background: #f9fafb;
  border-color: #9ca3af;
}

.nav-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.page-numbers {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.page-btn {
  min-width: 2rem;
  height: 2rem;
  padding: 0 0.375rem;
  border: 1px solid transparent;
  border-radius: 0.375rem;
  background: transparent;
  color: #4b5563;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
}

.page-btn:hover {
  background: #f3f4f6;
  color: #111827;
}

.page-btn.active {
  background: #2563eb;
  color: white;
  border-color: #2563eb;
}

.page-ellipsis {
  padding: 0 0.25rem;
  color: #9ca3af;
  font-size: 0.8125rem;
  user-select: none;
}

@media (max-width: 640px) {
  .table-pagination {
    justify-content: center;
  }

  .pagination-count {
    width: 100%;
    text-align: center;
    margin-right: 0;
  }

  .pagination-controls {
    justify-content: center;
  }
}
</style>
