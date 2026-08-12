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
        SO Entry Date is the lag from SAP sales-order entry until MSCS first submission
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
        Mean calendar-day dwell between departmental handoffs, starting from SO Entry Date → MSCS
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

    <!-- Invoice Trend: Value and Volume as separate charts -->
    <section class="charts-grid charts-grid-2">
      <div class="card chart-card trend-card">
        <h2 class="section-title">Invoice Trend per Month — Value</h2>
        <p class="section-subtitle">Invoice amount by month</p>
        <div v-if="metrics.invoiceTrend.length" class="trend-chart">
          <svg
            class="trend-svg"
            viewBox="0 0 600 220"
            preserveAspectRatio="none"
            role="img"
            aria-label="Invoice value trend by month"
          >
            <polygon class="trend-area value-area" :points="valueAreaPoints" />
            <polyline class="trend-line value-line" fill="none" :points="valueLinePoints" />
            <circle
              v-for="(pt, i) in valuePoints"
              :key="`a-${i}`"
              :cx="pt.x"
              :cy="pt.y"
              r="3.5"
              class="trend-dot value-dot"
            >
              <title>
                {{ formatPeriodLabel(metrics.invoiceTrend[i].period) }}:
                {{ formatCompactCurrency(metrics.invoiceTrend[i].value) }}
              </title>
            </circle>
          </svg>
          <div class="trend-labels">
            <span
              v-for="item in metrics.invoiceTrend"
              :key="item.period"
              class="trend-month"
              :title="`${formatPeriodLabel(item.period)}: ${formatCompactCurrency(item.value)}`"
            >
              {{ shortMonthLabel(item.period) }}
            </span>
          </div>
        </div>
        <p v-else class="empty-chart">No trend data for current filters</p>
      </div>

      <div class="card chart-card trend-card">
        <h2 class="section-title">Invoice Trend per Month — Volume</h2>
        <p class="section-subtitle">Invoice count by month</p>
        <div v-if="metrics.invoiceTrend.length" class="trend-chart">
          <svg
            class="trend-svg"
            viewBox="0 0 600 220"
            preserveAspectRatio="none"
            role="img"
            aria-label="Invoice volume trend by month"
          >
            <polygon class="trend-area volume-area" :points="volumeAreaPoints" />
            <polyline class="trend-line volume-line" fill="none" :points="volumeLinePoints" />
            <circle
              v-for="(pt, i) in volumePoints"
              :key="`v-${i}`"
              :cx="pt.x"
              :cy="pt.y"
              r="3.5"
              class="trend-dot volume-dot"
            >
              <title>
                {{ formatPeriodLabel(metrics.invoiceTrend[i].period) }}:
                {{ metrics.invoiceTrend[i].volume }} invoices
              </title>
            </circle>
          </svg>
          <div class="trend-labels">
            <span
              v-for="item in metrics.invoiceTrend"
              :key="item.period"
              class="trend-month"
              :title="`${formatPeriodLabel(item.period)}: ${item.volume} invoices`"
            >
              {{ shortMonthLabel(item.period) }}
            </span>
          </div>
        </div>
        <p v-else class="empty-chart">No trend data for current filters</p>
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
        <p class="section-subtitle">Itemized rejections from Treasury and other nodes</p>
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
    <section class="charts-grid">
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

    <!-- Customers / PIC -->
    <section class="charts-grid charts-grid-2">
      <div class="card chart-card">
        <h2 class="section-title">Top 10 Customers with Aging &gt; 30 days</h2>
        <div v-if="metrics.topAgingCustomers.length" class="bar-chart horizontal">
          <div
            v-for="item in metrics.topAgingCustomers"
            :key="item.customer"
            class="h-bar-row"
          >
            <span class="h-bar-label" :title="item.customer">{{ item.customer }}</span>
            <div class="h-bar-track">
              <div
                class="h-bar-fill red"
                :style="{ width: `${(item.value / metrics.maxAgingCustomer) * 100}%` }"
              ></div>
            </div>
            <span class="h-bar-value">{{ formatCompactCurrency(item.value) }}</span>
          </div>
        </div>
        <p v-else class="empty-chart">No customers with aging over 30 days</p>
      </div>

      <div class="card chart-card">
        <h2 class="section-title">Pending by PIC</h2>
        <div v-if="metrics.pendingByPic.length" class="bar-chart horizontal">
          <div
            v-for="item in metrics.pendingByPic"
            :key="item.pic"
            class="h-bar-row"
          >
            <span class="h-bar-label">{{ item.pic }}</span>
            <div class="h-bar-track">
              <div
                class="h-bar-fill purple"
                :style="{ width: `${(item.count / metrics.maxPendingPic) * 100}%` }"
              ></div>
            </div>
            <span class="h-bar-value">{{ item.count }}</span>
          </div>
        </div>
        <p v-else class="empty-chart">No pending invoices</p>
      </div>
    </section>

    <!-- Critical Invoice Watchlist -->
    <section class="card watchlist-card">
      <h2 class="section-title">Critical Invoice Watchlist</h2>
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Customer</th>
              <th>Invoice Amount</th>
              <th>Status</th>
              <th>Current PIC</th>
              <th>Stage Aging</th>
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
              <td colspan="7" class="empty-row">No critical invoices at this time</td>
            </tr>
          </tbody>
        </table>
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
  formatPeriodLabel,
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

const TREND_PAD_X = 24
const TREND_PAD_Y = 16
const TREND_W = 600
const TREND_H = 220

function trendCoords(values, max) {
  const n = values.length
  if (!n) return []
  const innerW = TREND_W - TREND_PAD_X * 2
  const innerH = TREND_H - TREND_PAD_Y * 2
  return values.map((v, i) => {
    const x = n === 1 ? TREND_W / 2 : TREND_PAD_X + (i / (n - 1)) * innerW
    const y = TREND_PAD_Y + innerH - (v / max) * innerH
    return { x, y }
  })
}

function linePoints(points) {
  return points.map((p) => `${p.x},${p.y}`).join(' ')
}

function areaPoints(points) {
  if (!points.length) return ''
  const bottom = TREND_H - TREND_PAD_Y
  const first = points[0]
  const last = points[points.length - 1]
  return `${first.x},${bottom} ${linePoints(points)} ${last.x},${bottom}`
}

const volumePoints = computed(() =>
  trendCoords(
    metrics.value.invoiceTrend.map((t) => t.volume),
    metrics.value.maxTrendVolume
  )
)

const valuePoints = computed(() =>
  trendCoords(
    metrics.value.invoiceTrend.map((t) => t.value),
    metrics.value.maxTrendValue
  )
)

const volumeLinePoints = computed(() => linePoints(volumePoints.value))
const valueLinePoints = computed(() => linePoints(valuePoints.value))
const volumeAreaPoints = computed(() => areaPoints(volumePoints.value))
const valueAreaPoints = computed(() => areaPoints(valuePoints.value))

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

function shortMonthLabel(periodKey) {
  const [year, month] = periodKey.split('-')
  const date = new Date(Number(year), Number(month) - 1)
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
}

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

const kpiCards = computed(() => {
  const k = metrics.value.kpis
  const oldest = k.oldestPending
  return [
    {
      key: 'totalValue',
      drillKey: 'totalValue',
      label: 'Total Invoice Value',
      value: formatCompactCurrency(k.totalInvoiceValue),
      sub: 'All transactions',
      variant: 'kpi-blue',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>',
    },
    {
      key: 'totalCount',
      drillKey: 'totalCount',
      label: 'Total Invoice Count',
      value: formatNumber(k.totalInvoiceCount),
      sub: `${metrics.value.activeCount} active`,
      variant: 'kpi-blue',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg>',
    },
    {
      key: 'pending',
      drillKey: 'pending',
      label: '% Pending Approval',
      value: `${k.pendingPercentage}%`,
      sub: `${formatNumber(k.pendingApproval)} On Approval`,
      variant: 'kpi-orange',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    },
    {
      key: 'completed',
      drillKey: 'completed',
      label: '% Completed',
      value: `${k.completedPercentage}%`,
      sub: `${formatNumber(k.completedCount)} Completed`,
      variant: 'kpi-emerald',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    },
    {
      key: 'rejected',
      drillKey: 'rejected',
      label: '% Rejected',
      value: `${k.rejectedPercentage}%`,
      sub: `${formatNumber(k.rejectedCount)} Rejected`,
      variant: 'kpi-red',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>',
    },
    {
      key: 'avgTime',
      drillKey: null,
      label: 'Average Processing Time',
      value: k.avgProcessingTime ? `${k.avgProcessingTime.toFixed(1)} days` : '—',
      sub: 'MSCS → Treasury II',
      variant: 'kpi-teal',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    },
    {
      key: 'oldestPending',
      drillKey: oldest ? 'oldestPending' : null,
      label: 'Oldest Pending (Days)',
      value: oldest ? `${oldest.days} days` : '—',
      sub: oldest ? oldest.customer : 'No pending invoices',
      variant: 'kpi-violet',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="10"/><path d="M4 4l2.5 2.5M20 4l-2.5 2.5"/></svg>',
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
  gap: 1.5rem;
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
  color: #374151;
  font-size: 0.8125rem;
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
  color: #64748b;
  font-size: 0.8125rem;
  font-weight: 500;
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
  font-size: 0.6875rem;
  font-weight: 600;
  color: #6b7280;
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
  font-size: 0.6875rem;
  font-weight: 600;
  color: #9ca3af;
  flex-shrink: 0;
}
.filter-select,
.filter-input {
  padding: 0.625rem 0.875rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  background: white;
  color: #374151;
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
  color: #6b7280;
  font-size: 0.8125rem;
  font-weight: 500;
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
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 1.25rem;
  width: 100%;
}
.kpi-card {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  padding: 1.35rem 1.25rem;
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
  font-size: 0.75rem;
  color: #6b7280;
  font-weight: 500;
  margin-bottom: 0.25rem;
  line-height: 1.3;
}
.kpi-value {
  font-size: 1.375rem;
  font-weight: 700;
  color: #111827;
  line-height: 1.2;
  word-break: break-word;
}
.kpi-sub {
  font-size: 0.6875rem;
  color: #9ca3af;
  margin-top: 0.25rem;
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
  padding: 1.5rem;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04);
}
.section-title {
  margin: 0 0 1.25rem;
  font-size: 1rem;
  font-weight: 700;
  color: #111827;
}
.section-subtitle {
  margin: -0.75rem 0 1.25rem;
  font-size: 0.8125rem;
  color: #6b7280;
  line-height: 1.4;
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
  width: 3.5rem;
  height: 3.5rem;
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

/* Handoff processing times */
.handoff-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}
.handoff-item {
  padding: 0.875rem 1rem;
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
  font-size: 0.75rem;
  font-weight: 600;
  color: #374151;
}
.handoff-value {
  font-size: 0.875rem;
  font-weight: 700;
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
  font-size: 0.625rem;
  color: #9ca3af;
}

/* Charts */
.charts-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}
.charts-grid-2 {
  grid-template-columns: 1fr 1fr;
}
.chart-card { min-height: 280px; }

.trend-chart {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.trend-svg {
  width: 100%;
  height: 180px;
  background: #f8fafc;
  border-radius: 0.5rem;
  border: 1px solid #eef2f7;
}
.trend-area {
  opacity: 0.18;
}
.volume-area { fill: #2563eb; }
.value-area { fill: #10b981; }
.trend-line {
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.volume-line { stroke: #2563eb; }
.value-line { stroke: #10b981; }
.trend-dot { stroke: #fff; stroke-width: 1.5; }
.volume-dot { fill: #2563eb; }
.value-dot { fill: #10b981; }
.trend-dot:hover {
  filter: brightness(1.1);
}
.trend-labels {
  display: flex;
  justify-content: space-between;
  gap: 0.25rem;
}
.trend-month {
  flex: 1;
  text-align: center;
  font-size: 0.625rem;
  color: #6b7280;
  font-weight: 500;
}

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
  font-size: 1.25rem;
  font-weight: 700;
  color: #111827;
  line-height: 1.1;
}
.donut-label {
  font-size: 0.625rem;
  color: #9ca3af;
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
  font-size: 0.8125rem;
  color: #374151;
  font-weight: 500;
}
.status-count {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #111827;
}
.status-pct {
  font-size: 0.75rem;
  color: #9ca3af;
  min-width: 2.25rem;
  text-align: right;
}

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
  cursor: default;
}
.bar-col:hover .bar-fill {
  filter: brightness(1.08);
}
.bar-col:hover .bar-track {
  background: #e5e7eb;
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
  font-size: 0.625rem;
  color: #6b7280;
  margin-top: 0.5rem;
  text-align: center;
  line-height: 1.2;
  font-weight: 600;
}
.bar-sub {
  font-size: 0.5625rem;
  color: #9ca3af;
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
  .kpi-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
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
