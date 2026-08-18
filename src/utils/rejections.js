import { DEPT_SALES, TREASURY2_CORRECTION } from './workflow'

export const MSCS_CORRECTION_FIELD_OPTIONS = [
  'Calculation',
  'Bill of Lading',
  'Analysis Result Loading',
  'Analysis Result Unloading',
  'LC',
  'Others',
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
  const items = normalizeCorrectionItems(entry?.correctionItems)
  if (!items.length) return entry?.comment || null

  const summary = items
    .slice(0, 2)
    .map((item) => `${item.field}: ${item.comment.trim()}`)
    .join(' | ')

  if (items.length > 2) {
    return `${summary} | +${items.length - 2} more item${items.length - 2 === 1 ? '' : 's'}`
  }

  return summary
}

export function getRoleHistoryLabel(role) {
  if (role === 'Treasury') return 'Treasury'
  if (role === DEPT_SALES) return DEPT_SALES
  return role
}
