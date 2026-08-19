<template>
  <div class="dashboard">
    <div v-if="auth.canExportDashboard" class="dashboard-toolbar">
      <div class="export-actions">
        <button
          type="button"
          class="export-btn excel"
          :disabled="!filteredTransactions.length"
          title="Export current dashboard view to Excel"
          @click="handleExportExcel"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M3 3a1 1 0 011-1h4a1 1 0 011 1v2h2V3a1 1 0 011-1h4a1 1 0 011 1v14a1 1 0 01-1 1h-4a1 1 0 01-1-1v-2H9v2a1 1 0 01-1 1H4a1 1 0 01-1-1V3zm6 10V7h2v6H9zm-4 2h2V5H5v10zm10 0h-2V5h2v10z"/>
          </svg>
          <span>Export to Excel</span>
        </button>
        <button
          type="button"
          class="export-btn pdf"
          :disabled="!filteredTransactions.length"
          title="Export current dashboard view to PDF"
          @click="handleExportPdf"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fill-rule="evenodd" d="M4 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V8.414A2 2 0 0013.414 7L9 2.586A2 2 0 007.586 2H4zm4 6a1 1 0 011-1h.01a1 1 0 110 2H9a1 1 0 01-1-1zm-2 3a1 1 0 100 2h6a1 1 0 100-2H6zm0 3a1 1 0 100 2h4a1 1 0 100-2H6z" clip-rule="evenodd"/>
          </svg>
          <span>Export to PDF</span>
        </button>
      </div>
      <span class="export-summary">
        {{ filteredTransactions.length }} invoice{{ filteredTransactions.length === 1 ? '' : 's' }}
      </span>
    </div>

    <!-- Filter Bar -->
    <section class="filter-bar card">
      <div class="filter-group date-range-group">
        <label class="filter-label">Date Range</label>
        <div class="date-range">
          <div class="date-field">
            <span class="date-prefix">From</span>
            <input v-model="filters.dateFrom" type="date" class="filter-input" />
          </div>
          <div class="date-field">
            <span class="date-prefix">To</span>
            <input v-model="filters.dateTo" type="date" class="filter-input" />
          </div>
        </div>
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
      <div
        v-for="kpi in kpiCards"
        :key="kpi.key"
        class="kpi-card"
        :class="[kpi.variant, { 'kpi-clickable': kpi.drillKey }]"
        :role="kpi.drillKey ? 'button' : undefined"
        :tabindex="kpi.drillKey ? 0 : undefined"
        :title="kpi.drillKey ? `View ${kpi.label} transactions` : undefined"
        @click="kpi.drillKey && openDrillDown(kpi.drillKey)"
        @keydown.enter.prevent="kpi.drillKey && openDrillDown(kpi.drillKey)"
        @keydown.space.prevent="kpi.drillKey && openDrillDown(kpi.drillKey)"
      >
        <div class="kpi-icon" v-html="kpi.icon"></div>
        <div class="kpi-content">
          <span class="kpi-label">{{ kpi.label }}</span>
          <span class="kpi-value">{{ kpi.value }}</span>
          <span v-if="kpi.sub" class="kpi-sub" :title="kpi.sub">{{ kpi.sub }}</span>
        </div>
      </div>
    </section>

    <!-- Processing Pipeline -->
    <section class="card pipeline-card">
      <h2 class="section-title">Invoice Processing Pipeline</h2>
      <p class="section-subtitle">
        Current invoices by departmental node, starting at MSCS
      </p>
      <div class="pipeline">
        <template v-for="(stage, idx) in metrics.pipeline" :key="stage.key">
          <div
            class="pipeline-stage pipeline-stage-clickable"
            role="button"
            tabindex="0"
            :title="`View ${stage.label} transactions`"
            @click="openDrillDown(`pipeline:${stage.key}`)"
            @keydown.enter.prevent="openDrillDown(`pipeline:${stage.key}`)"
            @keydown.space.prevent="openDrillDown(`pipeline:${stage.key}`)"
          >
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

    <!-- Avg Processing Time per Activity -->
    <section class="card activity-card">
      <h2 class="section-title">Average Processing Time per Activity</h2>
      <p class="section-subtitle">
        Mean calendar-day dwell between departmental handoffs, starting from MSCS
      </p>
      <div class="handoff-grid">
        <div
          v-for="item in metrics.processingByActivity"
          :key="item.key"
          class="handoff-item"
        >
          <div class="handoff-header">
            <span class="handoff-label">{{ item.label }}</span>
            <span class="handoff-value">{{ item.avgLabel }}</span>
          </div>
          <div class="handoff-track">
            <div
              class="handoff-fill"
              :style="{ width: `${item.avgDays != null ? (item.avgDays / metrics.maxHandoffDays) * 100 : 0}%` }"
            ></div>
          </div>
          <span class="handoff-meta">
            {{ item.requestCount }} request{{ item.requestCount === 1 ? '' : 's' }}
          </span>
        </div>
      </div>
    </section>

    <!-- Status + Rejection Reason -->
    <section class="charts-grid charts-grid-2">
      <div class="card chart-card">
        <h2 class="section-title">Invoice by Status</h2>
        <div class="status-chart">
          <div class="donut" :style="{ background: donutGradient }">
            <div class="donut-hole">
              <span class="donut-total">{{ metrics.kpis.totalInvoiceCount }}</span>
              <span class="donut-label">Total</span>
            </div>
          </div>
          <ul class="status-legend">
            <li v-for="item in metrics.statusDistribution" :key="item.status">
              <span class="status-swatch" :style="{ background: item.color }"></span>
              <span class="status-name">{{ item.status }}</span>
              <span class="status-count">{{ item.count }}</span>
              <span class="status-pct">{{ item.percentage }}%</span>
            </li>
          </ul>
        </div>
      </div>

      <div class="card chart-card">
        <h2 class="section-title">Rejection Reason</h2>
        <p class="section-subtitle">Tag occurrences from currently rejected invoices</p>
        <div v-if="metrics.rejectionTotal" class="status-chart">
          <div class="donut" :style="{ background: rejectionGradient }">
            <div class="donut-hole">
              <span class="donut-total">{{ metrics.rejectionTotal }}</span>
              <span class="donut-label">Items</span>
            </div>
          </div>
          <ul class="status-legend">
            <li
              v-for="item in metrics.rejectionReasons"
              :key="item.key"
              :title="`${item.label}: ${item.count} (${item.percentage}%)`"
            >
              <span class="status-swatch" :style="{ background: item.color }"></span>
              <span class="status-name">{{ item.label }}</span>
              <span class="status-count">{{ item.count }}</span>
              <span class="status-pct">{{ item.percentage }}%</span>
            </li>
          </ul>
        </div>
        <p v-else class="empty-chart">No rejection items for current filters</p>
      </div>
    </section>

    <!-- Lead Time Charts -->
    <section class="charts-grid lead-time-grid">
      <div
        v-for="chart in leadTimeCharts"
        :key="chart.key"
        class="card chart-card"
      >
        <h2 class="section-title">{{ chart.title }}</h2>
        <p class="section-subtitle">{{ chart.subtitle }}</p>
        <div class="bar-chart vertical">
          <div
            v-for="bucket in chart.buckets"
            :key="bucket.key"
            class="bar-col"
            :title="`${bucket.label} days: ${bucket.count} invoices · ${formatCompactCurrency(bucket.value)}`"
          >
            <span class="bar-value">{{ bucket.count }}</span>
            <div class="bar-track">
              <div
                class="bar-fill"
                :style="{
                  height: `${(bucket.count / chart.max) * 100}%`,
                  background: `linear-gradient(180deg, ${bucket.color}, ${bucket.color}cc)`,
                }"
              ></div>
            </div>
            <span class="bar-label">{{ bucket.label }}</span>
            <span class="bar-sub">days</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Distribution Analytics -->
    <section class="charts-grid charts-grid-2">
      <div class="card chart-card distribution-chart-card">
        <h2 class="section-title">Avg Processing Time (SO Entry Date to Treasury)</h2>
        <p class="section-subtitle">
          Distribution of average calendar days from SO Entry Date to Completed (Archive), grouped by segment
        </p>
        <div class="distribution-legend">
          <span
            v-for="seg in metrics.soDistribution.buckets[0]?.segments || []"
            :key="seg.key"
            class="dist-legend-item"
          >
            <span class="dist-legend-swatch" :style="{ background: seg.color }"></span>
            {{ seg.label }}
          </span>
        </div>
        <div class="bar-chart vertical grouped-bar-chart">
          <div
            v-for="bucket in metrics.soDistribution.buckets"
            :key="bucket.key"
            class="grouped-bar-col"
          >
            <div class="grouped-bars">
              <div
                v-for="seg in bucket.segments"
                :key="seg.key"
                class="grouped-bar-item"
                :title="`${bucket.label} days · ${seg.label}: ${seg.count} invoices`"
              >
                <span class="bar-value">{{ seg.count }}</span>
                <div class="bar-track">
                  <div
                    class="bar-fill"
                    :style="{
                      height: `${(seg.count / metrics.soDistribution.maxCount) * 100}%`,
                      background: seg.color,
                    }"
                  ></div>
                </div>
              </div>
            </div>
            <span class="bar-label">{{ bucket.label }}</span>
            <span class="bar-sub">days</span>
          </div>
        </div>
      </div>

      <div class="card chart-card distribution-chart-card">
        <h2 class="section-title">Avg Processing Time (BL Date to Treasury)</h2>
        <p class="section-subtitle">
          Distribution of average calendar days from B/L Date to Completed (Archive), grouped by segment
        </p>
        <div class="distribution-legend">
          <span
            v-for="seg in metrics.blDistribution.buckets[0]?.segments || []"
            :key="seg.key"
            class="dist-legend-item"
          >
            <span class="dist-legend-swatch" :style="{ background: seg.color }"></span>
            {{ seg.label }}
          </span>
        </div>
        <div class="bar-chart vertical grouped-bar-chart">
          <div
            v-for="bucket in metrics.blDistribution.buckets"
            :key="bucket.key"
            class="grouped-bar-col"
          >
            <div class="grouped-bars">
              <div
                v-for="seg in bucket.segments"
                :key="seg.key"
                class="grouped-bar-item"
                :title="`${bucket.label} days · ${seg.label}: ${seg.count} invoices`"
              >
                <span class="bar-value">{{ seg.count }}</span>
                <div class="bar-track">
                  <div
                    class="bar-fill"
                    :style="{
                      height: `${(seg.count / metrics.blDistribution.maxCount) * 100}%`,
                      background: seg.color,
                    }"
                  ></div>
                </div>
              </div>
            </div>
            <span class="bar-label">{{ bucket.label }}</span>
            <span class="bar-sub">days</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Processing Time: BL Date to Invoice Entry Date -->
    <section class="card chart-card bl-invoice-chart-card">
      <h2 class="section-title">Processing Time (BL Date to Invoice Entry Date)</h2>
      <p class="section-subtitle">
        Average calendar days from B/L Date to Invoice Entry Date — Actual vs. Target
      </p>
      <div class="bl-invoice-chart">
        <div
          v-for="cat in metrics.blToInvoiceEntryChart"
          :key="cat.key"
          class="bl-cat-group"
        >
          <div class="bl-bars-wrapper">
            <div class="bl-bar-pair">
              <div class="bl-bar-col">
                <span class="bl-bar-value" :style="{ color: cat.barColor }">{{ cat.actual }}</span>
                <div class="bl-bar-track">
                  <div
                    class="bl-bar-fill"
                    :style="{
                      height: `${Math.min((cat.actual / Math.max(cat.target, cat.actual, 1)) * 100, 100)}%`,
                      background: cat.barColor,
                    }"
                  ></div>
                </div>
                <span class="bl-bar-tag">Actual</span>
              </div>
              <div class="bl-bar-col">
                <span class="bl-bar-value target-value">{{ cat.target }}</span>
                <div class="bl-bar-track">
                  <div
                    class="bl-bar-fill"
                    :style="{
                      height: `${Math.min((cat.target / Math.max(cat.target, cat.actual, 1)) * 100, 100)}%`,
                      background: '#94a3b8',
                    }"
                  ></div>
                </div>
                <span class="bl-bar-tag">Target</span>
              </div>
            </div>
          </div>
          <span class="bl-cat-label">{{ cat.label }}</span>
          <span class="bl-achievement" :style="{ color: cat.barColor }">{{ cat.achievementPct }}%</span>
          <span class="bl-cat-count">{{ cat.count }} invoice{{ cat.count === 1 ? '' : 's' }}</span>
        </div>
      </div>
    </section>

    <!-- Top 3 Customers with Longest Pending Invoice -->
    <section class="card top-customer-card">
      <h2 class="section-title">Top 3 Customers with Longest Pending Invoice</h2>
      <p class="section-subtitle">
        Average processing time from BL Date to Completed, grouped by segment
      </p>
      <div class="segment-tables">
        <div
          v-for="seg in metrics.topCustomerPending"
          :key="seg.key"
          class="segment-table-block"
        >
          <h3 class="segment-heading" :style="{ color: seg.color }">{{ seg.label }}</h3>
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Average Time</th>
                  <th>Longest Stage Aging</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in seg.rows" :key="row.customer">
                  <td>{{ row.customer }}</td>
                  <td>{{ row.avgTime }} cal days</td>
                  <td>
                    <span class="aging-badge" :class="agingClass(row.longestStageAging)">
                      {{ row.longestStageAging }} cal days
                    </span>
                  </td>
                </tr>
                <tr v-if="!seg.rows.length">
                  <td colspan="3" class="empty-row">No pending invoices in this segment</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <!-- Top 3 Customers with Longest Pending Invoice — Transaction Detail -->
    <section class="card watchlist-card watchlist-fill">
      <h2 class="section-title">Top 3 Customers with Longest Pending Invoice — Transactions</h2>
      <p class="section-subtitle">
        Detailed transaction view for the top 3 customers per segment
      </p>
      <div class="segment-tables">
        <div
          v-for="seg in metrics.topCustomerTransactions"
          :key="seg.key"
          class="segment-table-block"
        >
          <h3 class="segment-heading" :style="{ color: seg.color }">{{ seg.label }}</h3>
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Invoice Amount</th>
                  <th>Status</th>
                  <th>Current PIC</th>
                  <th>Avg Processing Time (BL → Invoice Entry)</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in seg.rows" :key="row.id">
                  <td>
                    <router-link :to="`/transaction/${row.id}`" class="invoice-link">
                      {{ row.invoiceNumber }}
                    </router-link>
                  </td>
                  <td>{{ row.customer }}</td>
                  <td class="amount-cell">{{ formatCurrency(row.amount, row.currency) }}</td>
                  <td><StatusBadge :status="row.status" /></td>
                  <td><span class="pic-badge">{{ row.pic }}</span></td>
                  <td>{{ row.blToInvoiceEntry != null ? `${row.blToInvoiceEntry} cal days` : '—' }}</td>
                </tr>
                <tr v-if="!seg.rows.length">
                  <td colspan="6" class="empty-row">No pending invoices in this segment</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <DashboardDrillDownModal
      :show="drillDown.open"
      :title="drillDown.title"
      :rows="drillDown.rows"
      @close="closeDrillDown"
    />
  </div>
</template>

<script setup>
import { computed, reactive } from 'vue'
import { useAuthStore } from '../../stores/auth'
import { useTransactionsStore } from '../../stores/transactions'
import {
  applyDashboardFilters,
  buildDashboardExportRows,
  buildDashboardMetrics,
  buildDrillDownRows,
  DASHBOARD_EXPORT_HEADERS,
  DEFAULT_DASHBOARD_FILTERS,
  DRILL_DOWN_TITLES,
  formatCompactCurrency,
  formatCompactUsd,
  getDashboardFilterOptions,
  getDrillDownTransactions,
} from '../../utils/dashboard'
import { exportToExcel, exportToPdf } from '../../utils/exportFile'
import { formatCurrency, formatNumber } from '../../utils/formatters'
import StatusBadge from '../../components/common/StatusBadge.vue'
import DashboardDrillDownModal from '../../components/common/DashboardDrillDownModal.vue'
import { toastSuccess, toastError } from '../../utils/toast'

const auth = useAuthStore()
const txStore = useTransactionsStore()

const filters = reactive({ ...DEFAULT_DASHBOARD_FILTERS })

const drillDown = reactive({
  open: false,
  key: '',
  title: '',
  rows: [],
})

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

function conicFromItems(items) {
  const total = items.reduce((s, i) => s + i.count, 0)
  if (!total) return 'conic-gradient(#e5e7eb 0% 100%)'
  let cursor = 0
  const stops = items.map((item) => {
    const start = cursor
    cursor += (item.count / total) * 100
    return `${item.color} ${start}% ${cursor}%`
  })
  return `conic-gradient(${stops.join(', ')})`
}

const donutGradient = computed(() => conicFromItems(metrics.value.statusDistribution))
const rejectionGradient = computed(() => conicFromItems(metrics.value.rejectionReasons))

const leadTimeCharts = computed(() => [
  {
    key: 'docs',
    title: 'Total Invoice & Shipment Docs Lead Time',
    subtitle: 'Not completed: today − SO Entry Date · Completed: Treasury (AWB) − SO Entry Date',
    buckets: metrics.value.docsLeadTime,
    max: metrics.value.maxDocsLeadTime,
  },
  {
    key: 'stage',
    title: 'Stage Lead Time',
    subtitle: 'Not completed: today − MSCS start · Completed: Treasury (AWB) − MSCS start',
    buckets: metrics.value.stageLeadTime,
    max: metrics.value.maxStageLeadTime,
  },
  {
    key: 'bl',
    title: 'BL-to-Treasury Lead Time',
    subtitle: 'Treasury completion date − B/L Date (calendar days)',
    buckets: metrics.value.blToTreasuryLeadTime,
    max: metrics.value.maxBlLeadTime,
  },
])

function clearFilters() {
  Object.assign(filters, { ...DEFAULT_DASHBOARD_FILTERS })
}

function handleExportExcel() {
  const rows = buildDashboardExportRows(filteredTransactions.value)
  exportToExcel(DASHBOARD_EXPORT_HEADERS, rows, 'dashboard-export')
  toastSuccess('Dashboard data exported to Excel')
}

function handleExportPdf() {
  const rows = buildDashboardExportRows(filteredTransactions.value)
  const opened = exportToPdf(
    'Dashboard — Invoice Summary',
    DASHBOARD_EXPORT_HEADERS,
    rows,
    'dashboard-export'
  )
  if (opened) {
    toastSuccess('PDF export opened — use Print to save')
  } else {
    toastError('Allow pop-ups to export the dashboard to PDF')
  }
}

function openDrillDown(drillKey) {
  const txs = getDrillDownTransactions(filteredTransactions.value, drillKey)
  drillDown.key = drillKey
  drillDown.title = DRILL_DOWN_TITLES[drillKey] || 'Transactions'
  drillDown.rows = buildDrillDownRows(txs, auth.actorRole)
  drillDown.open = true
}

function closeDrillDown() {
  drillDown.open = false
  drillDown.key = ''
  drillDown.title = ''
  drillDown.rows = []
}

function fmtAvgDays(val) {
  return val != null ? `${val.toFixed(1)} days` : '—'
}

const kpiCards = computed(() => {
  const k = metrics.value.kpis
  const oldest = k.oldestPending
  const dollarIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>'
  const clockIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>'
  const clipIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg>'
  const alarmIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="10"/><path d="M4 4l2.5 2.5M20 4l-2.5 2.5"/></svg>'
  const shipIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 21l.4-2.2A2 2 0 014.4 17h15.2a2 2 0 012 1.8L22 21"/><path d="M5 17V7a2 2 0 012-2h10a2 2 0 012 2v10"/><path d="M9 5V3M15 5V3"/></svg>'
  return [
    {
      key: 'totalValueExport',
      drillKey: 'totalValue',
      label: 'Total Invoice Value Export',
      value: formatCompactUsd(k.totalInvoiceValueExport),
      sub: 'All Export transactions (USD)',
      variant: 'kpi-blue',
      icon: dollarIcon,
    },
    {
      key: 'totalValueDomestic',
      drillKey: 'totalValue',
      label: 'Total Invoice Value Domestic',
      value: formatCompactCurrency(k.totalInvoiceValueDomestic),
      sub: 'All Domestic transactions (IDR)',
      variant: 'kpi-blue',
      icon: dollarIcon,
    },
    {
      key: 'totalCount',
      drillKey: 'totalCount',
      label: 'Total Invoice Count',
      value: formatNumber(k.totalInvoiceCount),
      sub: `${metrics.value.activeCount} active`,
      variant: 'kpi-blue',
      icon: clipIcon,
    },
    {
      key: 'oldestPending',
      drillKey: oldest ? 'oldestPending' : null,
      label: 'Oldest Pending (Days)',
      value: oldest ? `${oldest.days} days` : '—',
      sub: oldest ? oldest.customer : 'No pending invoices',
      variant: 'kpi-violet',
      icon: alarmIcon,
    },
    {
      key: 'avgSoExportFob',
      drillKey: null,
      label: 'Avg Processing (SO to Treasury) - Export FOB',
      value: fmtAvgDays(k.avgSoToTreasury.exportFob),
      sub: 'SO Entry → Completed [Export + FOB]',
      variant: 'kpi-teal',
      icon: clockIcon,
    },
    {
      key: 'avgSoDomFob',
      drillKey: null,
      label: 'Avg Processing (SO to Treasury) - Domestic FOB',
      value: fmtAvgDays(k.avgSoToTreasury.domesticFob),
      sub: 'SO Entry → Completed [Domestic + FOB]',
      variant: 'kpi-teal',
      icon: clockIcon,
    },
    {
      key: 'avgSoDomCif',
      drillKey: null,
      label: 'Avg Processing (SO to Treasury) - Domestic CIF',
      value: fmtAvgDays(k.avgSoToTreasury.domesticCif),
      sub: 'SO Entry → Completed [Domestic + CIF]',
      variant: 'kpi-teal',
      icon: clockIcon,
    },
    {
      key: 'avgBlExportFob',
      drillKey: null,
      label: 'Avg Processing (BL to Treasury) - Export FOB',
      value: fmtAvgDays(k.avgBlToTreasury.exportFob),
      sub: 'B/L Date → Completed [Export + FOB]',
      variant: 'kpi-emerald',
      icon: shipIcon,
    },
    {
      key: 'avgBlDomFob',
      drillKey: null,
      label: 'Avg Processing (BL to Treasury) - Domestic FOB',
      value: fmtAvgDays(k.avgBlToTreasury.domesticFob),
      sub: 'B/L Date → Completed [Domestic + FOB]',
      variant: 'kpi-emerald',
      icon: shipIcon,
    },
    {
      key: 'avgBlDomCif',
      drillKey: null,
      label: 'Avg Processing (BL to Treasury) - Domestic CIF',
      value: fmtAvgDays(k.avgBlToTreasury.domesticCif),
      sub: 'B/L Date → Completed [Domestic + CIF]',
      variant: 'kpi-emerald',
      icon: shipIcon,
    },
  ]
})

function agingClass(days) {
  if (days > 10) return 'aging-critical'
  if (days > 5) return 'aging-warning'
  if (days > 2) return 'aging-mild'
  return 'aging-ok'
}
</script>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
  color: #1a1a1a;
}

.dashboard-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: -0.5rem;
}

.export-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
}

.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5625rem 0.875rem;
  border: 1px solid #dbe2ea;
  border-radius: 0.5rem;
  background: #ffffff;
  color: #1a1a1a;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
  transition: background 0.15s, border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}

.export-btn svg {
  width: 1rem;
  height: 1rem;
}

.export-btn.excel svg { color: #15803d; }
.export-btn.pdf svg { color: #dc2626; }

.export-btn:hover:not(:disabled) {
  background: #f8fafc;
  border-color: #cbd5e1;
  box-shadow: 0 2px 5px rgb(15 23 42 / 0.08);
  transform: translateY(-1px);
}

.export-btn:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

.export-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.export-summary {
  color: #1a1a1a;
  font-size: 0.9375rem;
  font-weight: 600;
}

/* Filter Bar */
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 1.25rem 1.5rem;
  padding: 1.35rem 1.5rem;
}
.filter-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1 1 160px;
  min-width: 150px;
}
.date-range-group {
  flex: 1.75 1 300px;
  min-width: 280px;
}
.filter-label {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #1a1a1a;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.date-range {
  display: flex;
  gap: 0.75rem;
}
.date-field {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
  min-width: 0;
}
.date-prefix {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #1a1a1a;
  flex-shrink: 0;
}
.filter-select,
.filter-input {
  padding: 0.625rem 0.875rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 1rem;
  background: white;
  color: #1a1a1a;
  outline: none;
  cursor: pointer;
  transition: border-color 0.15s;
  width: 100%;
  box-sizing: border-box;
  min-height: 2.5rem;
}
.filter-select:focus,
.filter-input:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}
.clear-filters-btn {
  padding: 0.625rem 1rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  background: white;
  color: #1a1a1a;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s;
  align-self: flex-end;
  min-height: 2.5rem;
  flex: 0 0 auto;
}
.clear-filters-btn:hover {
  border-color: #9ca3af;
  color: #374151;
  background: #f9fafb;
}

/* KPI Grid — stretch evenly across full width */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 1.25rem;
  width: 100%;
}
.kpi-card {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  padding: 1.5rem 1.35rem;
  display: flex;
  gap: 0.875rem;
  align-items: flex-start;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04);
  transition: box-shadow 0.15s, border-color 0.15s, transform 0.15s;
  min-width: 0;
}
.kpi-clickable {
  cursor: pointer;
}
.kpi-clickable:hover {
  border-color: #cbd5e1;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
  transform: translateY(-1px);
}
.kpi-clickable:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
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
.kpi-emerald .kpi-icon { background: #ecfdf5; color: #059669; }
.kpi-red .kpi-icon { background: #fef2f2; color: #dc2626; }
.kpi-teal .kpi-icon { background: #f0fdfa; color: #0d9488; }
.kpi-violet .kpi-icon { background: #f5f3ff; color: #7c3aed; }
.kpi-content { display: flex; flex-direction: column; min-width: 0; }
.kpi-label {
  font-size: 0.875rem;
  color: #1a1a1a;
  font-weight: 700;
  margin-bottom: 0.375rem;
  line-height: 1.3;
}
.kpi-value {
  font-size: 1.75rem;
  font-weight: 800;
  color: #000000;
  line-height: 1.2;
  word-break: break-word;
}
.kpi-sub {
  font-size: 0.8125rem;
  color: #1a1a1a;
  margin-top: 0.35rem;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Cards */
.card {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  padding: 1.75rem;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04);
}
.section-title {
  margin: 0 0 1.35rem;
  font-size: 1.3125rem;
  font-weight: 800;
  color: #000000;
}
.section-subtitle {
  margin: -0.75rem 0 1.35rem;
  font-size: 1rem;
  color: #1a1a1a;
  line-height: 1.45;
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
  min-width: 5.75rem;
  flex: 1;
}
.pipeline-stage-clickable {
  cursor: pointer;
  padding: 0.5rem 0.375rem;
  border-radius: 0.75rem;
  transition: background 0.15s, box-shadow 0.15s, transform 0.15s;
}
.pipeline-stage-clickable:hover {
  background: #f8fafc;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
  transform: translateY(-1px);
}
.pipeline-stage-clickable:hover .stage-circle {
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12);
}
.pipeline-stage-clickable:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}
.stage-circle {
  width: 4rem;
  height: 4rem;
  border-radius: 50%;
  border: 3px solid;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  margin-bottom: 0.5rem;
  transition: box-shadow 0.15s;
}
.stage-count {
  font-size: 1.125rem;
  font-weight: 800;
  color: #000000;
}
.stage-label {
  font-size: 0.875rem;
  font-weight: 700;
  color: #1a1a1a;
  text-align: center;
  line-height: 1.3;
}
.stage-pct {
  font-size: 0.8125rem;
  color: #1a1a1a;
  font-weight: 600;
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

/* Handoff processing times */
.handoff-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}
.handoff-item {
  padding: 1.125rem 1.15rem;
  background: #f8fafc;
  border: 1px solid #eef2f7;
  border-radius: 0.625rem;
}
.handoff-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}
.handoff-label {
  font-size: 0.9375rem;
  font-weight: 700;
  color: #1a1a1a;
}
.handoff-value {
  font-size: 1.0625rem;
  font-weight: 800;
  color: #0f766e;
  white-space: nowrap;
}
.handoff-track {
  height: 0.5rem;
  background: #e5e7eb;
  border-radius: 9999px;
  overflow: hidden;
}
.handoff-fill {
  height: 100%;
  border-radius: 9999px;
  background: linear-gradient(90deg, #5eead4, #0d9488);
  min-width: 2px;
  transition: width 0.3s ease;
}
.handoff-meta {
  display: block;
  margin-top: 0.375rem;
  font-size: 0.8125rem;
  color: #1a1a1a;
  font-weight: 600;
}

/* Charts */
.charts-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.25rem;
}
.charts-grid-2 {
  grid-template-columns: 1fr 1fr;
}
.chart-card { min-height: 300px; }
.lead-time-grid .chart-card { min-height: 360px; }
.watchlist-fill { min-height: 22rem; }

.status-chart {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  min-height: 200px;
}
.donut {
  width: 9rem;
  height: 9rem;
  border-radius: 50%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.donut-hole {
  width: 5.5rem;
  height: 5.5rem;
  border-radius: 50%;
  background: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.donut-total {
  font-size: 1.5rem;
  font-weight: 800;
  color: #000000;
  line-height: 1.1;
}
.donut-label {
  font-size: 0.8125rem;
  color: #1a1a1a;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.status-legend {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  flex: 1;
  min-width: 0;
}
.status-legend li {
  display: grid;
  grid-template-columns: 0.75rem 1fr auto auto;
  align-items: center;
  gap: 0.5rem;
  border-radius: 0.375rem;
  padding: 0.125rem 0.25rem;
  transition: background 0.15s;
}
.status-legend li:hover {
  background: #f8fafc;
}
.status-swatch {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 0.2rem;
}
.status-name {
  font-size: 0.9375rem;
  color: #1a1a1a;
  font-weight: 600;
}
.status-count {
  font-size: 0.9375rem;
  font-weight: 800;
  color: #000000;
}
.status-pct {
  font-size: 0.875rem;
  color: #1a1a1a;
  font-weight: 600;
  min-width: 2.5rem;
  text-align: right;
}

.bar-chart.vertical {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  height: 240px;
  gap: 0.5rem;
}
.bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  height: 100%;
  cursor: default;
}
.bar-col:hover .bar-fill {
  filter: brightness(1.08);
}
.bar-col:hover .bar-track {
  background: #e5e7eb;
}
.bar-value {
  font-size: 0.875rem;
  font-weight: 800;
  color: #000000;
  margin-bottom: 0.25rem;
}
.bar-track {
  flex: 1;
  width: 100%;
  max-width: 3.5rem;
  display: flex;
  align-items: flex-end;
  background: #f3f4f6;
  border-radius: 0.375rem 0.375rem 0 0;
  overflow: hidden;
  transition: background 0.15s;
}
.bar-fill {
  width: 100%;
  border-radius: 0.375rem 0.375rem 0 0;
  min-height: 4px;
  transition: height 0.3s ease, filter 0.15s;
}
.bar-label {
  font-size: 0.8125rem;
  color: #1a1a1a;
  margin-top: 0.5rem;
  text-align: center;
  line-height: 1.2;
  font-weight: 700;
}
.bar-sub {
  font-size: 0.75rem;
  color: #1a1a1a;
  font-weight: 600;
  margin-top: 0.125rem;
}

/* BL-to-Invoice Entry Chart */
.bl-invoice-chart-card { min-height: 400px; }
.bl-invoice-chart {
  display: flex;
  justify-content: space-around;
  align-items: flex-end;
  gap: 2rem;
  padding-top: 1rem;
}
.bl-cat-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  max-width: 200px;
}
.bl-bars-wrapper {
  width: 100%;
  height: 220px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.bl-bar-pair {
  display: flex;
  gap: 0.75rem;
  align-items: flex-end;
  height: 100%;
}
.bl-bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
}
.bl-bar-col .bl-bar-value {
  font-size: 1.125rem;
  font-weight: 800;
  color: #000000;
  margin-bottom: 0.25rem;
}
.bl-bar-col .bl-bar-value.target-value {
  color: #64748b;
}
.bl-bar-col .bl-bar-track {
  flex: 1;
  width: 3rem;
  display: flex;
  align-items: flex-end;
  background: #f3f4f6;
  border-radius: 0.375rem 0.375rem 0 0;
  overflow: hidden;
}
.bl-bar-col .bl-bar-fill {
  width: 100%;
  border-radius: 0.375rem 0.375rem 0 0;
  min-height: 4px;
  transition: height 0.3s ease;
}
.bl-bar-tag {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #1a1a1a;
  margin-top: 0.375rem;
}
.bl-cat-label {
  font-size: 1rem;
  font-weight: 800;
  color: #000000;
  margin-top: 0.75rem;
  text-align: center;
}
.bl-achievement {
  font-size: 1.125rem;
  font-weight: 800;
  margin-top: 0.25rem;
}
.bl-cat-count {
  font-size: 0.8125rem;
  font-weight: 600;
  color: #1a1a1a;
  margin-top: 0.125rem;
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
  font-size: 0.875rem;
  color: #1a1a1a;
  font-weight: 600;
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
  font-size: 0.875rem;
  font-weight: 800;
  color: #000000;
  text-align: right;
}
.empty-chart {
  color: #1a1a1a;
  font-size: 1rem;
  font-weight: 600;
  text-align: center;
  padding: 3rem 0;
}

/* Watchlist Table */
.table-wrapper { overflow-x: auto; }
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 1rem;
}
.data-table th {
  text-align: left;
  padding: 1rem 1.125rem;
  font-weight: 800;
  color: #000000;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  font-size: 0.875rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.data-table td {
  padding: 1rem 1.125rem;
  border-bottom: 1px solid #f3f4f6;
  color: #1a1a1a;
  vertical-align: middle;
}
.data-table tbody tr:hover { background: #f9fafb; }
.invoice-link {
  color: #1d4ed8;
  font-weight: 700;
  text-decoration: none;
}
.invoice-link:hover { text-decoration: underline; }
.amount-cell { font-weight: 600; white-space: nowrap; }
.pic-badge {
  display: inline-block;
  padding: 0.3rem 0.7rem;
  background: #f3f4f6;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: #1a1a1a;
}
.aging-badge {
  display: inline-block;
  padding: 0.3rem 0.7rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 700;
}
.aging-ok { background: #dcfce7; color: #166534; }
.aging-mild { background: #fef9c3; color: #854d0e; }
.aging-warning { background: #ffedd5; color: #c2410c; }
.aging-critical { background: #fee2e2; color: #991b1b; }
.action-btn {
  display: inline-flex;
  padding: 0.25rem;
  color: #1a1a1a;
  border-radius: 0.25rem;
  transition: color 0.15s, background 0.15s;
}
.action-btn:hover { color: #374151; background: #f3f4f6; }
.action-btn svg { width: 1.125rem; height: 1.125rem; }
.empty-row {
  text-align: center;
  color: #1a1a1a;
  font-weight: 600;
  padding: 2rem !important;
}

/* Distribution / Grouped Bar Charts */
.distribution-chart-card { min-height: 420px; }
.distribution-legend {
  display: flex;
  gap: 1.25rem;
  margin-bottom: 1rem;
}
.dist-legend-item {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.9375rem;
  font-weight: 700;
  color: #000000;
}
.dist-legend-swatch {
  width: 0.875rem;
  height: 0.875rem;
  border-radius: 0.2rem;
  flex-shrink: 0;
}
.grouped-bar-chart {
  height: 260px;
}
.grouped-bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  height: 100%;
}
.grouped-bars {
  display: flex;
  gap: 0.25rem;
  align-items: flex-end;
  flex: 1;
  width: 100%;
  justify-content: center;
}
.grouped-bar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 0 1 1.5rem;
  height: 100%;
}
.grouped-bar-item .bar-value {
  font-size: 0.75rem;
  font-weight: 800;
  color: #000000;
  margin-bottom: 0.125rem;
}
.grouped-bar-item .bar-track {
  flex: 1;
  width: 100%;
  max-width: 1.5rem;
}

/* Segment Tables */
.segment-tables {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}
.segment-table-block {
  min-width: 0;
}
.segment-heading {
  font-size: 1.0625rem;
  font-weight: 800;
  margin: 0 0 0.75rem;
}
.top-customer-card { min-height: 280px; }

.watchlist-card :deep(.status-badge) {
  font-size: 0.8125rem;
  font-weight: 700;
}

@media (max-width: 1400px) {
  .kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .charts-grid { grid-template-columns: 1fr; }
  .charts-grid-2 { grid-template-columns: 1fr; }
  .handoff-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 768px) {
  .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .filter-bar {
    gap: 1rem;
    padding: 1.15rem 1.25rem;
  }
  .filter-group {
    flex: 1 1 calc(50% - 0.5rem);
    min-width: calc(50% - 0.5rem);
  }
  .date-range-group {
    flex: 1 1 100%;
    min-width: 100%;
  }
  .h-bar-row { grid-template-columns: 5rem 1fr 3.5rem; }
  .handoff-grid { grid-template-columns: 1fr; }
  .status-chart { flex-direction: column; }
}
@media (max-width: 480px) {
  .kpi-grid { grid-template-columns: 1fr; }
  .filter-group {
    flex: 1 1 100%;
    min-width: 100%;
  }
}
</style>
