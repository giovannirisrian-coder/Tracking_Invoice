<template>
  <div class="search-filter">
    <div class="search-box">
      <svg class="search-icon" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd"/>
      </svg>
      <input
        type="text"
        :value="search"
        @input="$emit('update:search', $event.target.value)"
        placeholder="Search..."
        class="search-input"
      />
    </div>
    <select
      v-if="statusOptions.length"
      :value="statusFilter"
      @change="$emit('update:statusFilter', $event.target.value)"
      class="filter-select"
    >
      <option value="">All Statuses</option>
      <option v-for="opt in statusOptions" :key="opt" :value="opt">{{ opt }}</option>
    </select>
    <select
      v-if="typeOptions.length"
      :value="typeFilter"
      @change="$emit('update:typeFilter', $event.target.value)"
      class="filter-select"
    >
      <option value="">All Types</option>
      <option v-for="opt in typeOptions" :key="opt" :value="opt">{{ opt }}</option>
    </select>
    <select
      v-if="roleOptions.length"
      :value="roleFilter"
      @change="$emit('update:roleFilter', $event.target.value)"
      class="filter-select"
    >
      <option value="">All Roles</option>
      <option v-for="opt in roleOptions" :key="opt" :value="opt">{{ opt }}</option>
    </select>
  </div>
</template>

<script setup>
defineProps({
  search: { type: String, default: '' },
  statusFilter: { type: String, default: '' },
  typeFilter: { type: String, default: '' },
  roleFilter: { type: String, default: '' },
  statusOptions: { type: Array, default: () => [] },
  typeOptions: { type: Array, default: () => [] },
  roleOptions: { type: Array, default: () => [] },
})
defineEmits(['update:search', 'update:statusFilter', 'update:typeFilter', 'update:roleFilter'])
</script>

<style scoped>
.search-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}
.search-box {
  position: relative;
  flex: 1;
  min-width: 200px;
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
  transition: border-color 0.15s;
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
  min-width: 140px;
  outline: none;
}
.filter-select:focus {
  border-color: #3b82f6;
}
</style>
