<template>
  <div class="dashboard">
    <div v-if="auth.canExportDashboard" class="dashboard-toolbar">
      <button type="button" class="export-btn" title="Export Dashboard" @click="handleExportPlaceholder">
        <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd"/>
        </svg>
        Export
      </button>
    </div>

    <!-- Filter Bar -->
    <section class="filter-bar card">
      <div class="filter-group">
        <label class="filter-label">Period</label>
        <select v-model="filters.period" class="filter-select">
          <option value="">All Periods</option>
          <option v-for="p in filterOptions.periods" :key="p" :value="p">
            {{ formatPeriodLabel(p) }}
          </option>
        </select>
      </div>
      <div class="filter-group">
        <label class="filter-label">Transaction Type</label>
        <select v-model="filters.transactionType" class="filter-select">
          <option value="">All Transaction Type</option>
          <option v-for="d in filterOptions.transactionTypes" :key="d" :value="d">{{ d }}</option>
        </select>
      </div>
      <div class="filter-group">
        <label class="filter-label">Customer</label>
        <select v-model="filters.customer" class="filter-select">
          <option value="">All Customers</option>
          <option v-for="c in filterOptions.customers" :key="c" :value="c">{{ c }}</option>
        </select>
      </div>
      <div class="filter-group">
        <label class="filter-label">Status</label>
        <select v-model="filters.status" class="filter-select">
          <option value="">All Statuses</option>
          <option v-for="s in filterOptions.statuses" :key="s" :value="s">{{ s }}</option>
        </select>
      </div>
      <div class="filter-group">
        <label class="filter-label">Aging Bucket</label>
        <select v-model="filters.agingBucket" class="filter-select">
          <option value="">All Buckets</option>
          <option v-for="b in filterOptions.agingBuckets" :key="b.key" :value="b.key">
            {{ b.label }}
          </option>
        </select>
      </div>
      <div class="filter-group">
        <label class="filter-label">PIC</label>
        <select v-model="filters.pic" class="filter-select">
          <option value="">All PIC</option>
          <option v-for="p in filterOptions.pics" :key="p" :value="p">{{ p }}</option>
        </select>
      </div>
      <button v-if="hasActiveFilters" class="clear-filters-btn" @click="clearFilters">
        Clear filters
      </button>
    </section>

    <!-- KPI Cards -->
    <section class="kpi-grid">
      <div v-for="kpi in kpiCards" :key="kpi.key" class="kpi-card" :class="kpi.variant">
        <div class="kpi-icon" v-html="kpi.icon"></div>
        <div class="kpi-content">
          <span class="kpi-label">{{ kpi.label }}</span>
          <span class="kpi-value">{{ kpi.value }}</span>
          <span v-if="kpi.sub" class="kpi-sub">{{ kpi.sub }}</span>
        </div>
      </div>
    </section>

    <!-- Processing Pipeline -->
    <section class="card pipeline-card">
      <h2 class="section-title">Invoice Processing Pipeline</h2>
      <div class="pipeline">
        <template v-for="(stage, idx) in metrics.pipeline" :key="stage.key">
          <div class="pipeline-stage">
            <div class="stage-circle" :style="{ borderColor: stage.color, color: stage.color }">
              <span class="stage-count">{{ stage.count }}</span>
            </div>
            <span class="stage-label">{{ stage.label }}</span>
            <span class="stage-pct">{{ stage.percentage }}%</span>
          </div>
          <div v-if="idx < metrics.pipeline.length - 1" class="pipeline-arrow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 12h14M13 6l6 6-6 6"/>
            </svg>
          </div>
        </template>
      </div>
    </section>

    <!-- Charts Row -->
    <section class="charts-grid">
      <!-- Aging by Bucket -->
      <div class="card chart-card">
        <h2 class="section-title">Invoice Aging by Bucket</h2>
        <div class="bar-chart vertical">
          <div
            v-for="bucket in metrics.agingByBucket"
            :key="bucket.key"
            class="bar-col"
          >
            <span class="bar-value">{{ bucket.count }}</span>
            <div class="bar-track">
              <div
                class="bar-fill blue"
                :style="{ height: `${(bucket.value / metrics.maxAgingValue) * 100}%` }"
              ></div>
            </div>
            <span class="bar-label">{{ bucket.label }}</span>
          </div>
        </div>
      </div>

      <!-- Top Overdue Customers -->
      <div class="card chart-card">
        <h2 class="section-title">Top Overdue Customers</h2>
        <div v-if="metrics.topOverdueCustomers.length" class="bar-chart horizontal">
          <div
            v-for="item in metrics.topOverdueCustomers"
            :key="item.customer"
            class="h-bar-row"
          >
            <span class="h-bar-label" :title="item.customer">{{ item.customer }}</span>
            <div class="h-bar-track">
              <div
                class="h-bar-fill red"
                :style="{ width: `${(item.value / metrics.maxOverdueCustomer) * 100}%` }"
              ></div>
            </div>
            <span class="h-bar-value">{{ formatCompactCurrency(item.value) }}</span>
          </div>
        </div>
        <p v-else class="empty-chart">No overdue customers</p>
      </div>

      <!-- Bottleneck by Responsible Party -->
      <div class="card chart-card">
        <h2 class="section-title">Bottleneck by Responsible Party</h2>
        <div class="bar-chart horizontal">
          <div
            v-for="item in metrics.bottleneckCounts"
            :key="item.role"
            class="h-bar-row"
          >
            <span class="h-bar-label">{{ item.role }}</span>
            <div class="h-bar-track">
              <div
                class="h-bar-fill purple"
                :style="{ width: `${(item.count / metrics.maxBottleneck) * 100}%` }"
              ></div>
            </div>
            <span class="h-bar-value">{{ item.count }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Critical Invoice Watchlist -->
    <section class="card watchlist-card">
      <h2 class="section-title">Critical Invoice Watchlist</h2>
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Invoice No</th>
              <th>Customer</th>
              <th>Amount</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Current PIC</th>
              <th>Aging</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in metrics.watchlist" :key="row.id">
              <td>
                <router-link :to="`/transaction/${row.id}`" class="invoice-link">
                  {{ row.invoiceNumber }}
                </router-link>
              </td>
              <td>{{ row.customer }}</td>
              <td class="amount-cell">{{ formatCurrency(row.amount, row.currency) }}</td>
              <td>{{ formatDate(row.dueDate) }}</td>
              <td><StatusBadge :status="row.status" /></td>
              <td><span class="pic-badge">{{ row.pic }}</span></td>
              <td>
                <span class="aging-badge" :class="agingClass(row.agingDays)">
                  {{ row.agingDays > 0 ? `${row.agingDays} days` : 'On track' }}
                </span>
              </td>
              <td>
                <router-link :to="`/transaction/${row.id}`" class="action-btn" title="View detail">
                  <svg viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z"/>
                  </svg>
                </router-link>
              </td>
            </tr>
            <tr v-if="!metrics.watchlist.length">
              <td colspan="8" class="empty-row">No critical invoices at this time</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive } from 'vue'
import { useAuthStore } from '../../stores/auth'
import { useTransactionsStore } from '../../stores/transactions'
import {
  applyDashboardFilters,
  buildDashboardMetrics,
  DEFAULT_DASHBOARD_FILTERS,
  formatCompactCurrency,
  formatPeriodLabel,
  getDashboardFilterOptions,
} from '../../utils/dashboard'
import { formatCurrency, formatDate, formatNumber } from '../../utils/formatters'
import StatusBadge from '../../components/common/StatusBadge.vue'
import { toastSuccess } from '../../utils/toast'

const auth = useAuthStore()
const txStore = useTransactionsStore()

const filters = reactive({ ...DEFAULT_DASHBOARD_FILTERS })

const filterOptions = computed(() =>
  getDashboardFilterOptions(txStore.transactions)
)

const filteredTransactions = computed(() =>
  applyDashboardFilters(txStore.transactions, filters)
)

const hasActiveFilters = computed(() =>
  Object.values(filters).some((v) => v !== '')
)

const metrics = computed(() =>
  buildDashboardMetrics(filteredTransactions.value, auth.actorRole)
)

function clearFilters() {
  Object.assign(filters, DEFAULT_DASHBOARD_FILTERS)
}

function handleExportPlaceholder() {
  toastSuccess('Dashboard export will be available in a future release')
}

const kpiCards = computed(() => {
  const k = metrics.value.kpis
  return [
    {
      key: 'totalValue',
      label: 'Total Invoice Value',
      value: formatCompactCurrency(k.totalInvoiceValue),
      sub: 'All transactions',
      variant: 'kpi-blue',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>',
    },
    {
      key: 'totalCount',
      label: 'Total Invoice Count',
      value: formatNumber(k.totalInvoiceCount),
      sub: `${metrics.value.activeCount} active`,
      variant: 'kpi-blue',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg>',
    },
    {
      key: 'pending',
      label: 'Pending Approval',
      value: formatNumber(k.pendingApproval),
      sub: 'On Approval status',
      variant: 'kpi-orange',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    },
    {
      key: 'ready',
      label: 'Ready for Payment',
      value: formatNumber(k.readyForPayment),
      sub: 'Banking / BTF Approved',
      variant: 'kpi-green',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/></svg>',
    },
    {
      key: 'overdue',
      label: 'Overdue Invoices',
      value: formatCompactCurrency(k.overdueValue),
      sub: `${k.overdueCount} invoices`,
      variant: 'kpi-red',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    },
    {
      key: 'avgTime',
      label: 'Avg Processing Time',
      value: `${k.avgProcessingTime.toFixed(1)} days`,
      sub: 'End-to-end average',
      variant: 'kpi-teal',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    },
  ]
})

function agingClass(days) {
  if (days > 30) return 'aging-critical'
  if (days > 14) return 'aging-warning'
  if (days > 0) return 'aging-mild'
  return 'aging-ok'
}
</script>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.dashboard-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: -0.5rem;
}

.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 0.875rem;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  background: white;
  color: #374151;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.export-btn svg {
  width: 1rem;
  height: 1rem;
  color: #6b7280;
}

.export-btn:hover {
  background: #f9fafb;
  border-color: #d1d5db;
}

/* Filter Bar */
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 1rem;
  padding: 1rem 1.25rem;
}
.filter-group {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  min-width: 140px;
  flex: 1;
}
.filter-label {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.filter-select {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  background: white;
  color: #374151;
  outline: none;
  cursor: pointer;
  transition: border-color 0.15s;
}
.filter-select:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}
.clear-filters-btn {
  padding: 0.5rem 0.875rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  background: white;
  color: #6b7280;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s;
  align-self: flex-end;
}
.clear-filters-btn:hover {
  border-color: #9ca3af;
  color: #374151;
  background: #f9fafb;
}

/* KPI Grid */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 1rem;
}
.kpi-card {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  padding: 1.25rem;
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04);
}
.kpi-icon {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.625rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.kpi-icon :deep(svg) { width: 1.25rem; height: 1.25rem; }
.kpi-blue .kpi-icon { background: #eff6ff; color: #2563eb; }
.kpi-orange .kpi-icon { background: #fff7ed; color: #ea580c; }
.kpi-green .kpi-icon { background: #f0fdf4; color: #16a34a; }
.kpi-red .kpi-icon { background: #fef2f2; color: #dc2626; }
.kpi-teal .kpi-icon { background: #f0fdfa; color: #0d9488; }
.kpi-content { display: flex; flex-direction: column; min-width: 0; }
.kpi-label {
  font-size: 0.75rem;
  color: #6b7280;
  font-weight: 500;
  margin-bottom: 0.25rem;
}
.kpi-value {
  font-size: 1.375rem;
  font-weight: 700;
  color: #111827;
  line-height: 1.2;
}
.kpi-sub {
  font-size: 0.6875rem;
  color: #9ca3af;
  margin-top: 0.25rem;
}

/* Cards */
.card {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04);
}
.section-title {
  margin: 0 0 1.25rem;
  font-size: 1rem;
  font-weight: 700;
  color: #111827;
}

/* Pipeline */
.pipeline {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  overflow-x: auto;
  padding-bottom: 0.5rem;
  gap: 0.25rem;
}
.pipeline-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 5.5rem;
  flex-shrink: 0;
}
.stage-circle {
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 50%;
  border: 3px solid;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  margin-bottom: 0.5rem;
}
.stage-count {
  font-size: 1rem;
  font-weight: 700;
}
.stage-label {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #374151;
  text-align: center;
  line-height: 1.3;
}
.stage-pct {
  font-size: 0.625rem;
  color: #9ca3af;
  margin-top: 0.125rem;
}
.pipeline-arrow {
  display: flex;
  align-items: center;
  padding-top: 1rem;
  color: #d1d5db;
  flex-shrink: 0;
}
.pipeline-arrow svg { width: 1.25rem; height: 1.25rem; }

/* Charts */
.charts-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}
.chart-card { min-height: 280px; }

.bar-chart.vertical {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  height: 200px;
  gap: 0.5rem;
}
.bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  height: 100%;
}
.bar-value {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 0.25rem;
}
.bar-track {
  flex: 1;
  width: 100%;
  max-width: 3rem;
  display: flex;
  align-items: flex-end;
  background: #f3f4f6;
  border-radius: 0.375rem 0.375rem 0 0;
  overflow: hidden;
}
.bar-fill {
  width: 100%;
  border-radius: 0.375rem 0.375rem 0 0;
  min-height: 4px;
  transition: height 0.3s ease;
}
.bar-fill.blue { background: linear-gradient(180deg, #3b82f6, #2563eb); }
.bar-label {
  font-size: 0.625rem;
  color: #6b7280;
  margin-top: 0.5rem;
  text-align: center;
  line-height: 1.2;
}

.bar-chart.horizontal {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.h-bar-row {
  display: grid;
  grid-template-columns: 7rem 1fr 4.5rem;
  align-items: center;
  gap: 0.5rem;
}
.h-bar-label {
  font-size: 0.75rem;
  color: #374151;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.h-bar-track {
  height: 1.25rem;
  background: #f3f4f6;
  border-radius: 0.25rem;
  overflow: hidden;
}
.h-bar-fill {
  height: 100%;
  border-radius: 0.25rem;
  min-width: 2px;
  transition: width 0.3s ease;
}
.h-bar-fill.red { background: linear-gradient(90deg, #f87171, #dc2626); }
.h-bar-fill.purple { background: linear-gradient(90deg, #a78bfa, #7c3aed); }
.h-bar-value {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #374151;
  text-align: right;
}
.empty-chart {
  color: #9ca3af;
  font-size: 0.875rem;
  text-align: center;
  padding: 3rem 0;
}

/* Watchlist Table */
.table-wrapper { overflow-x: auto; }
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.data-table th {
  text-align: left;
  padding: 0.75rem 1rem;
  font-weight: 600;
  color: #6b7280;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.data-table td {
  padding: 0.875rem 1rem;
  border-bottom: 1px solid #f3f4f6;
  color: #374151;
  vertical-align: middle;
}
.data-table tbody tr:hover { background: #f9fafb; }
.invoice-link {
  color: #2563eb;
  font-weight: 600;
  text-decoration: none;
}
.invoice-link:hover { text-decoration: underline; }
.amount-cell { font-weight: 600; white-space: nowrap; }
.pic-badge {
  display: inline-block;
  padding: 0.2rem 0.6rem;
  background: #f3f4f6;
  border-radius: 0.375rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: #4b5563;
}
.aging-badge {
  display: inline-block;
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  font-size: 0.6875rem;
  font-weight: 600;
}
.aging-ok { background: #dcfce7; color: #166534; }
.aging-mild { background: #fef9c3; color: #854d0e; }
.aging-warning { background: #ffedd5; color: #c2410c; }
.aging-critical { background: #fee2e2; color: #991b1b; }
.action-btn {
  display: inline-flex;
  padding: 0.25rem;
  color: #9ca3af;
  border-radius: 0.25rem;
  transition: color 0.15s, background 0.15s;
}
.action-btn:hover { color: #374151; background: #f3f4f6; }
.action-btn svg { width: 1.125rem; height: 1.125rem; }
.empty-row {
  text-align: center;
  color: #9ca3af;
  padding: 2rem !important;
}

@media (max-width: 1400px) {
  .kpi-grid { grid-template-columns: repeat(3, 1fr); }
  .charts-grid { grid-template-columns: 1fr; }
}
@media (max-width: 768px) {
  .kpi-grid { grid-template-columns: repeat(2, 1fr); }
  .h-bar-row { grid-template-columns: 5rem 1fr 3.5rem; }
  .filter-group { min-width: calc(50% - 0.5rem); flex: unset; }
}
@media (max-width: 480px) {
  .kpi-grid { grid-template-columns: 1fr; }
}
</style>
