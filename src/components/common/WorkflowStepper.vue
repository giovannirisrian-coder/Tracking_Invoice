<template>
  <div class="workflow-stepper" role="list" aria-label="Approval workflow progress">
    <div class="stepper-track">
      <div
        v-for="(step, idx) in steps"
        :key="step.id"
        class="stepper-item"
        :class="[`step--${step.state}`, { 'step--last': idx === steps.length - 1 }]"
        role="listitem"
        :aria-current="step.state === 'active' ? 'step' : undefined"
      >
        <div class="step-node">
          <div class="step-circle" :class="`circle--${step.state}`">
            <svg v-if="step.state === 'completed'" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
            </svg>
            <component v-else :is="iconComponent(step.icon)" />
          </div>
          <span class="step-label">{{ step.label }}</span>
        </div>
        <div
          v-if="idx < steps.length - 1"
          class="step-connector"
          :class="connectorClass(idx)"
          aria-hidden="true"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, h } from 'vue'
import { buildWorkflowStepper } from '../../utils/timeline'

const props = defineProps({
  transaction: { type: Object, required: true },
})

const steps = computed(() => buildWorkflowStepper(props.transaction))

function connectorClass(idx) {
  const next = steps.value[idx + 1]
  if (next?.state === 'upcoming') return 'connector--upcoming'
  return 'connector--done'
}

const ICONS = {
  document: () => h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
    h('path', { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' }),
    h('polyline', { points: '14 2 14 8 20 8' }),
    h('line', { x1: '16', y1: '13', x2: '8', y2: '13' }),
    h('line', { x1: '16', y1: '17', x2: '8', y2: '17' }),
  ]),
  shield: () => h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
    h('path', { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' }),
  ]),
  users: () => h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
    h('path', { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' }),
    h('circle', { cx: '9', cy: '7', r: '4' }),
    h('path', { d: 'M22 21v-2a4 4 0 0 0-3-3.87' }),
    h('path', { d: 'M16 3.13a4 4 0 0 1 0 7.75' }),
  ]),
  cog: () => h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
    h('circle', { cx: '12', cy: '12', r: '3' }),
    h('path', { d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z' }),
  ]),
  calculator: () => h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
    h('rect', { x: '4', y: '2', width: '16', height: '20', rx: '2' }),
    h('line', { x1: '8', y1: '6', x2: '16', y2: '6' }),
    h('line', { x1: '8', y1: '10', x2: '8', y2: '10.01' }),
    h('line', { x1: '12', y1: '10', x2: '12', y2: '10.01' }),
    h('line', { x1: '16', y1: '10', x2: '16', y2: '10.01' }),
    h('line', { x1: '8', y1: '14', x2: '8', y2: '14.01' }),
    h('line', { x1: '12', y1: '14', x2: '12', y2: '14.01' }),
    h('line', { x1: '16', y1: '14', x2: '16', y2: '14.01' }),
    h('line', { x1: '8', y1: '18', x2: '8', y2: '18.01' }),
    h('line', { x1: '12', y1: '18', x2: '12', y2: '18.01' }),
    h('line', { x1: '16', y1: '18', x2: '16', y2: '18.01' }),
  ]),
  'shield-check': () => h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
    h('path', { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' }),
    h('path', { d: 'm9 12 2 2 4-4' }),
  ]),
  treasury: () => h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
    h('line', { x1: '3', y1: '22', x2: '21', y2: '22' }),
    h('line', { x1: '6', y1: '18', x2: '6', y2: '11' }),
    h('line', { x1: '10', y1: '18', x2: '10', y2: '11' }),
    h('line', { x1: '14', y1: '18', x2: '14', y2: '11' }),
    h('line', { x1: '18', y1: '18', x2: '18', y2: '11' }),
    h('polygon', { points: '12 2 20 7 4 7' }),
  ]),
  archive: () => h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
    h('polyline', { points: '21 8 21 21 3 21 3 8' }),
    h('rect', { x: '1', y: '3', width: '22', height: '5' }),
    h('line', { x1: '10', y1: '12', x2: '14', y2: '12' }),
  ]),
}

function iconComponent(name) {
  return ICONS[name] || ICONS.document
}
</script>

<style scoped>
.workflow-stepper {
  margin-top: 1rem;
  padding: 1rem 1.25rem;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  overflow-x: auto;
}

.stepper-track {
  display: flex;
  align-items: flex-start;
  min-width: min-content;
}

.stepper-item {
  display: flex;
  align-items: flex-start;
  flex: 1;
  min-width: 0;
}

.stepper-item.step--last {
  flex: 0 0 auto;
}

.step-node {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  width: 5.5rem;
  flex-shrink: 0;
}

.step-circle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  flex-shrink: 0;
  transition: background-color 0.2s, border-color 0.2s, color 0.2s;
}

.step-circle svg {
  width: 1.125rem;
  height: 1.125rem;
}

.circle--completed {
  background: #059669;
  color: white;
}

.circle--active {
  background: #4f46e5;
  color: white;
  box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.15);
}

.circle--upcoming {
  background: #f3f4f6;
  color: #9ca3af;
  border: 2px solid #e5e7eb;
}

.step-label {
  font-size: 0.6875rem;
  font-weight: 600;
  text-align: center;
  line-height: 1.3;
  color: #6b7280;
  max-width: 5.5rem;
  word-wrap: break-word;
}

.step--completed .step-label {
  color: #059669;
}

.step--active .step-label {
  color: #4f46e5;
}

.step--upcoming .step-label {
  color: #9ca3af;
}

.step-connector {
  flex: 1;
  height: 2px;
  margin-top: 1.125rem;
  min-width: 1.5rem;
  border-radius: 1px;
}

.connector--done {
  background: #059669;
}

.connector--upcoming {
  background: #e5e7eb;
}

@media (max-width: 640px) {
  .step-node {
    width: 4.5rem;
  }

  .step-label {
    font-size: 0.625rem;
    max-width: 4.5rem;
  }
}
</style>
