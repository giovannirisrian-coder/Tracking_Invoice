<template>
  <div class="approval-timeline">
    <div class="timeline-header">
      <svg class="timeline-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="8" y1="6" x2="21" y2="6"/>
        <line x1="8" y1="12" x2="21" y2="12"/>
        <line x1="8" y1="18" x2="21" y2="18"/>
        <line x1="3" y1="6" x2="3.01" y2="6"/>
        <line x1="3" y1="12" x2="3.01" y2="12"/>
        <line x1="3" y1="18" x2="3.01" y2="18"/>
      </svg>
      <span>Approval Timeline</span>
    </div>

    <div v-if="steps.length === 0" class="timeline-empty">
      No approval activity yet. Submit the request to begin the workflow.
    </div>

    <div v-else class="timeline-track">
      <div
        v-for="(step, idx) in steps"
        :key="idx"
        class="timeline-node"
        :class="[`node--${step.state}`, { 'node--last': idx === steps.length - 1 }]"
      >
        <div class="node-indicator">
          <div class="node-circle" :class="circleClass(step)">
            <svg v-if="step.state === 'completed' && step.status !== 'Need Review'" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
            </svg>
            <svg v-else-if="step.status === 'Need Review'" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
            </svg>
            <span v-else class="node-dot"></span>
          </div>
          <div v-if="idx < steps.length - 1" class="node-line"></div>
        </div>

        <div class="node-content">
          <div class="node-row">
            <span class="step-badge" :class="badgeClass(step)">{{ step.status }}</span>
            <span class="step-role">{{ step.roleLabel }}</span>
            <span v-if="step.userName" class="step-user">{{ step.userName }}</span>
            <span v-if="step.timestamp" class="step-time">
              <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd"/></svg>
              {{ step.timestamp }}
            </span>
          </div>
          <div v-if="step.comment" class="step-comment">
            <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clip-rule="evenodd"/></svg>
            <span>{{ step.comment }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { buildApprovalTimeline } from '../../utils/timeline'

const props = defineProps({
  transaction: { type: Object, required: true },
})

const steps = computed(() => buildApprovalTimeline(props.transaction))

function badgeClass(step) {
  const map = {
    Submitted: 'badge-submitted',
    Resubmitted: 'badge-submitted',
    Approved: 'badge-approved',
    Recommended: 'badge-approved',
    Pending: 'badge-pending',
    'Need Review': 'badge-review',
    Completed: 'badge-completed',
  }
  return map[step.status] || 'badge-pending'
}

function circleClass(step) {
  if (step.status === 'Submitted' || step.status === 'Resubmitted') return 'circle-submitted'
  if (step.status === 'Need Review') return 'circle-review'
  if (step.state === 'current') return 'circle-pending'
  if (step.status === 'Completed') return 'circle-completed'
  return 'circle-approved'
}
</script>

<style scoped>
.approval-timeline {
  padding: 1.25rem 1.5rem;
  background: #fafbfc;
  border-top: 1px solid #e5e7eb;
}

.timeline-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6b7280;
}

.timeline-header-icon {
  width: 1rem;
  height: 1rem;
  color: #3b82f6;
}

.timeline-empty {
  font-size: 0.8125rem;
  color: #9ca3af;
  font-style: italic;
  padding: 0.5rem 0 0.5rem 2.5rem;
}

.timeline-track {
  display: flex;
  flex-direction: column;
}

.timeline-node {
  display: flex;
  gap: 1rem;
  min-height: 3.5rem;
}

.node-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  width: 2rem;
}

.node-circle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 50%;
  flex-shrink: 0;
  z-index: 1;
}

.node-circle svg {
  width: 0.875rem;
  height: 0.875rem;
  color: white;
}

.node-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: white;
}

.circle-submitted { background: #0d9488; }
.circle-approved { background: #2563eb; }
.circle-completed { background: #059669; }
.circle-pending { background: #f59e0b; border: 2px solid #fef3c7; }
.circle-review { background: #dc2626; }

.node-line {
  flex: 1;
  width: 2px;
  min-height: 1.5rem;
  background: #e5e7eb;
  margin: 0.25rem 0;
}

.node-content {
  flex: 1;
  padding-bottom: 1.25rem;
}

.node--last .node-content {
  padding-bottom: 0;
}

.node-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.625rem;
}

.step-badge {
  display: inline-block;
  padding: 0.2rem 0.625rem;
  border-radius: 0.25rem;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.badge-submitted { background: #ccfbf1; color: #0f766e; }
.badge-approved { background: #dbeafe; color: #1d4ed8; }
.badge-pending { background: #fef3c7; color: #b45309; }
.badge-review { background: #fee2e2; color: #b91c1c; }
.badge-completed { background: #dcfce7; color: #166534; }

.step-role {
  font-size: 0.875rem;
  font-weight: 600;
  color: #111827;
}

.step-user {
  font-size: 0.8125rem;
  color: #6b7280;
}

.step-user::before {
  content: '·';
  margin-right: 0.375rem;
  color: #d1d5db;
}

.step-time {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  margin-left: auto;
  font-size: 0.75rem;
  color: #9ca3af;
}

.step-time svg {
  width: 0.875rem;
  height: 0.875rem;
}

.step-comment {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin-top: 0.5rem;
  padding: 0.625rem 0.875rem;
  background: #f3f4f6;
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  color: #6b7280;
  line-height: 1.5;
  max-width: 36rem;
}

.step-comment svg {
  flex-shrink: 0;
  width: 1rem;
  height: 1rem;
  margin-top: 0.125rem;
  color: #9ca3af;
}
</style>
