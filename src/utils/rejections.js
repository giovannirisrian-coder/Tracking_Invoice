import { DEPT_SALES, TREASURY2_CORRECTION } from './workflow'

/** Standard rejection reason metadata tags for analytics and timeline display */
export const REJECTION_REASON_TAG = {
  COMMERCIAL_INVOICE: 'Commercial Invoice',
  SHIPPING_DOC: 'Shipping Doc',
}

export const MSCS_CORRECTION_FIELD_OPTIONS = [
  'Calculation',
  'Bill of Lading',
  'Analysis Result Loading',
  'Analysis Result Unloading',
  'LC',
  'Others',
]

const MSCS_FIELD_CHART_COLORS = {
  Calculation: '#f59e0b',
  'Bill of Lading': '#6366f1',
  'Analysis Result Loading': '#8b5cf6',
  'Analysis Result Unloading': '#a855f7',
  LC: '#10b981',
  Others: '#64748b',
}

/** Pie chart categories — MSCS itemized fields plus standard doc-type tags */
export const REJECTION_REASON_CHART_CATEGORIES = [
  {
    key: REJECTION_REASON_TAG.COMMERCIAL_INVOICE,
    label: REJECTION_REASON_TAG.COMMERCIAL_INVOICE,
    color: '#ef4444',
  },
  {
    key: REJECTION_REASON_TAG.SHIPPING_DOC,
    label: REJECTION_REASON_TAG.SHIPPING_DOC,
    color: '#3b82f6',
  },
  ...MSCS_CORRECTION_FIELD_OPTIONS.map((field) => ({
    key: field,
    label: field,
    color: MSCS_FIELD_CHART_COLORS[field] || '#94a3b8',
  })),
]

export function createEmptyCorrectionItem() {
  return {
    field: '',
    attachment: null,
    comment: '',
  }
}

export function normalizeCorrectionItems(items = []) {
  if (!Array.isArray(items)) return []
  return items.map((item) => ({
    field: item?.field || '',
    attachment: item?.attachment || null,
    comment: item?.comment || '',
  }))
}

export function isCorrectionItemComplete(item) {
  return !!item?.field && !!item?.comment?.trim()
}

export function hasRejectedHistory(transaction) {
  return (transaction?.approvalHistory || []).some((entry) => entry.action === 'Reject')
}

export function getAssignedToLabel(entry) {
  if (entry?.assignedTo) return entry.assignedTo
  if (entry?.pic) return entry.pic
  if (entry?.role === 'Tax') return 'SSU'
  if (entry?.role === 'Treasury' && entry?.correction === TREASURY2_CORRECTION.BOTH) return 'MSCS and SSU'
  if (entry?.role === 'Treasury' && entry?.correction === 'Commercial Invoice') return 'SSU'
  if (entry?.role === 'Treasury' && entry?.correction === 'Shipping Doc') return 'MSCS'
  return 'MSCS'
}

export function formatRejectedBy(entry) {
  if (!entry) return '-'
  const role = entry.subStage ? `${entry.role} (${entry.subStage})` : entry.role
  return entry.userName ? `${role} / ${entry.userName}` : role
}

export function getRejectionAttachments(entry) {
  const attachments = []
  const itemAttachments = normalizeCorrectionItems(entry?.correctionItems)
    .map((item) => item.attachment)
    .filter(Boolean)

  itemAttachments.forEach((file, index) => {
    attachments.push({
      id: `item-${index}-${file}`,
      name: file,
      source: 'Correction Item',
    })
  })

  return attachments
}

/**
 * Derive standardized rejection reason tags from a reject history entry.
 * Treasury Shipping Doc → MSCS uses itemized MSCS field names (one tag per item).
 * Treasury II "both" correction yields Shipping Doc + Commercial Invoice.
 */
export function deriveRejectionReasonTags(entry) {
  if (!entry || entry.action !== 'Reject') return []

  const { role, subStage, correction, correctionItems } = entry
  const items = normalizeCorrectionItems(correctionItems)

  if (role === 'Treasury' && subStage === 'Treasury II') {
    if (correction === TREASURY2_CORRECTION.SHIPPING_DOC) {
      return [REJECTION_REASON_TAG.SHIPPING_DOC]
    }
    if (correction === TREASURY2_CORRECTION.COMMERCIAL_INVOICE) {
      return [REJECTION_REASON_TAG.COMMERCIAL_INVOICE]
    }
    if (correction === TREASURY2_CORRECTION.BOTH) {
      return [REJECTION_REASON_TAG.SHIPPING_DOC, REJECTION_REASON_TAG.COMMERCIAL_INVOICE]
    }
    return []
  }

  if (role === 'Treasury') {
    if (correction === 'Shipping Doc') {
      const fields = items.map((item) => item.field).filter(Boolean)
      return fields.length ? fields : [REJECTION_REASON_TAG.SHIPPING_DOC]
    }
    if (correction === 'Commercial Invoice') {
      return [REJECTION_REASON_TAG.COMMERCIAL_INVOICE]
    }
  }

  if (role === 'Tax') return [REJECTION_REASON_TAG.COMMERCIAL_INVOICE]
  if (role === DEPT_SALES) return [REJECTION_REASON_TAG.COMMERCIAL_INVOICE]

  if (role === 'SSU') {
    if (subStage === 'SSU 0' || subStage === 'SSU II') {
      return [REJECTION_REASON_TAG.COMMERCIAL_INVOICE]
    }
  }

  return [REJECTION_REASON_TAG.COMMERCIAL_INVOICE]
}

export function getRejectionReasonTags(entry) {
  if (Array.isArray(entry?.rejectionReasonTags) && entry.rejectionReasonTags.length) {
    return entry.rejectionReasonTags
  }
  return deriveRejectionReasonTags(entry)
}

export function formatRejectionReasonTags(tags) {
  if (!tags?.length) return ''
  return tags.join(', ')
}

export function getRejectionReason(entry) {
  const items = normalizeCorrectionItems(entry?.correctionItems)
  if (items.length) {
    return items
      .map((item) => `${item.field}: ${item.comment.trim()}`)
      .join('; ')
  }
  return entry?.comment || '-'
}

export function getRejectionHistory(transaction) {
  return (transaction?.approvalHistory || [])
    .filter((entry) => entry.action === 'Reject')
    .map((entry, index) => ({
      ...entry,
      id: entry.id || `${transaction?.id || 'tx'}-reject-${index}`,
      assignedTo: getAssignedToLabel(entry),
      rejectedBy: formatRejectedBy(entry),
      rejectionReasonTags: getRejectionReasonTags(entry),
      reason: getRejectionReason(entry),
      attachments: getRejectionAttachments(entry),
    }))
    .reverse()
}

export function getLatestRejection(transaction) {
  const history = getRejectionHistory(transaction)
  return history.length ? history[0] : null
}

export function getTimelineRejectionSummary(entry) {
  const tags = getRejectionReasonTags(entry)
  const tagPrefix = tags.length
    ? `Rejection Reason: ${formatRejectionReasonTags(tags)}`
    : null

  const items = normalizeCorrectionItems(entry?.correctionItems)
  let detail = entry?.comment?.trim() || null

  if (items.length) {
    const summary = items
      .slice(0, 2)
      .map((item) => `${item.field}: ${item.comment.trim()}`)
      .join(' | ')

    detail = items.length > 2
      ? `${summary} | +${items.length - 2} more item${items.length - 2 === 1 ? '' : 's'}`
      : summary
  }

  if (tagPrefix && detail) return `${tagPrefix} — ${detail}`
  return tagPrefix || detail
}

export function getRoleHistoryLabel(role) {
  if (role === 'Treasury') return 'Treasury'
  if (role === DEPT_SALES) return DEPT_SALES
  return role
}
