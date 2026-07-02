import { ref, computed, watch } from 'vue'

const PAGE_SIZE_OPTIONS = [5, 10, 15, 'all']

export function usePagination(items, { defaultPageSize = 10 } = {}) {
  const currentPage = ref(1)
  const pageSize = ref(defaultPageSize)

  const totalItems = computed(() => items.value.length)

  const effectivePageSize = computed(() => {
    if (pageSize.value === 'all') return Math.max(totalItems.value, 1)
    return pageSize.value
  })

  const totalPages = computed(() => {
    if (totalItems.value === 0) return 1
    return Math.ceil(totalItems.value / effectivePageSize.value)
  })

  const paginatedItems = computed(() => {
    const list = items.value
    if (pageSize.value === 'all') return list
    const start = (currentPage.value - 1) * effectivePageSize.value
    return list.slice(start, start + effectivePageSize.value)
  })

  const rangeStart = computed(() => {
    if (totalItems.value === 0) return 0
    return (currentPage.value - 1) * effectivePageSize.value + 1
  })

  const rangeEnd = computed(() => {
    if (totalItems.value === 0) return 0
    return Math.min(currentPage.value * effectivePageSize.value, totalItems.value)
  })

  const visiblePages = computed(() => {
    const total = totalPages.value
    const current = currentPage.value
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1)
    }

    const pages = new Set([1, total, current])
    if (current > 1) pages.add(current - 1)
    if (current < total) pages.add(current + 1)
    if (current > 2) pages.add(current - 2)
    if (current < total - 1) pages.add(current + 2)

    return [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  })

  function goToPage(page) {
    const target = Math.min(Math.max(1, page), totalPages.value)
    currentPage.value = target
  }

  function goToPrevious() {
    goToPage(currentPage.value - 1)
  }

  function goToNext() {
    goToPage(currentPage.value + 1)
  }

  function setPageSize(size) {
    pageSize.value = size === 'all' ? 'all' : Number(size)
    currentPage.value = 1
  }

  watch(
    () => items.value.map((item) => item.id ?? item).join(','),
    () => {
      currentPage.value = 1
    }
  )

  watch(totalPages, (total) => {
    if (currentPage.value > total) {
      currentPage.value = Math.max(1, total)
    }
  })

  return {
    currentPage,
    pageSize,
    totalItems,
    totalPages,
    paginatedItems,
    rangeStart,
    rangeEnd,
    visiblePages,
    pageSizeOptions: PAGE_SIZE_OPTIONS,
    goToPage,
    goToPrevious,
    goToNext,
    setPageSize,
  }
}
