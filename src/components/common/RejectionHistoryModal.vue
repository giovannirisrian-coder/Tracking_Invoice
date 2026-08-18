<template>
  <Teleport to="body">
    <div v-if="show" class="modal-overlay" @click.self="$emit('close')">
      <div class="modal-content">
        <div class="modal-header">
          <div>
            <p class="modal-kicker">{{ kicker }}</p>
            <h3>{{ title }}</h3>
          </div>
          <button class="close-btn" aria-label="Close" @click="$emit('close')">&times;</button>
        </div>

        <div class="modal-body">
          <div v-if="!entries.length" class="empty-state">
            No rejection history available.
          </div>

          <div v-else class="history-list">
            <article v-for="entry in entries" :key="entry.id" class="history-card">
              <div class="history-top">
                <span class="history-date">{{ entry.date }}</span>
                <span class="history-assigned">Assigned To: {{ entry.assignedTo }}</span>
              </div>

              <div class="history-grid">
                <div>
                  <label>Rejected By</label>
                  <p>{{ entry.rejectedBy }}</p>
                </div>
                <div>
                  <label>Correction</label>
                  <p>{{ entry.correction || '-' }}</p>
                </div>
                <div v-if="entry.rejectionReasonTags?.length">
                  <label>Rejection Reason</label>
                  <p>{{ entry.rejectionReasonTags.join(', ') }}</p>
                </div>
              </div>

              <div class="history-block">
                <label>Comment</label>
                <p>{{ entry.reason }}</p>
              </div>

              <div v-if="entry.correctionItems?.length" class="history-block">
                <label>Correction Items</label>
                <div class="item-list">
                  <div v-for="(item, index) in entry.correctionItems" :key="`${entry.id}-item-${index}`" class="item-card">
                    <div class="item-row">
                      <strong>{{ item.field || 'Unspecified Field' }}</strong>
                      <span v-if="item.attachment" class="item-attachment">{{ item.attachment }}</span>
                    </div>
                    <p>{{ item.comment || '-' }}</p>
                  </div>
                </div>
              </div>

              <div v-if="entry.attachments?.length" class="history-block">
                <label>Attachments</label>
                <div class="attachment-list">
                  <a
                    v-for="attachment in entry.attachments"
                    :key="attachment.id"
                    href="#"
                    class="attachment-link"
                    @click.prevent
                  >
                    {{ attachment.name }}
                  </a>
                </div>
              </div>
            </article>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-secondary" @click="$emit('close')">Close</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
defineProps({
  show: { type: Boolean, default: false },
  title: { type: String, default: 'Rejection History' },
  kicker: { type: String, default: 'Audit Trail' },
  entries: { type: Array, default: () => [] },
})

defineEmits(['close'])
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1100;
  padding: 1rem;
}
.modal-content {
  width: min(860px, 100%);
  max-height: 90vh;
  background: #fff;
  border-radius: 1rem;
  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.35);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.modal-header,
.modal-footer {
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
}
.modal-footer {
  border-top: 1px solid #e5e7eb;
  border-bottom: none;
  display: flex;
  justify-content: flex-end;
}
.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}
.modal-header h3 {
  margin: 0.2rem 0 0;
  font-size: 1.125rem;
}
.modal-kicker {
  margin: 0;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #64748b;
}
.close-btn {
  border: none;
  background: transparent;
  color: #64748b;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}
.modal-body {
  padding: 1.5rem;
  overflow: auto;
  background: linear-gradient(180deg, #f8fafc 0%, #fff 100%);
}
.empty-state {
  padding: 2rem;
  border: 1px dashed #cbd5e1;
  border-radius: 0.75rem;
  color: #64748b;
  text-align: center;
  background: #fff;
}
.history-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.history-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.875rem;
  padding: 1rem 1.125rem;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.04);
}
.history-top,
.history-grid,
.item-row,
.attachment-list {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.history-top {
  justify-content: space-between;
  margin-bottom: 0.875rem;
}
.history-date {
  font-size: 0.75rem;
  font-weight: 700;
  color: #b91c1c;
  background: #fee2e2;
  padding: 0.25rem 0.5rem;
  border-radius: 9999px;
}
.history-assigned {
  font-size: 0.8125rem;
  color: #475569;
  font-weight: 600;
}
.history-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  margin-bottom: 0.875rem;
}
.history-block + .history-block {
  margin-top: 0.875rem;
}
label {
  display: block;
  margin-bottom: 0.25rem;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
}
p {
  margin: 0;
  color: #0f172a;
  line-height: 1.5;
  font-size: 0.875rem;
}
.item-list {
  display: grid;
  gap: 0.75rem;
}
.item-card {
  border: 1px solid #dbeafe;
  background: #f8fbff;
  border-radius: 0.75rem;
  padding: 0.75rem 0.875rem;
}
.item-row {
  justify-content: space-between;
  margin-bottom: 0.4rem;
}
.item-attachment,
.attachment-link {
  color: #1d4ed8;
  font-size: 0.8125rem;
  font-weight: 600;
}
.attachment-link {
  text-decoration: none;
}
.attachment-link:hover {
  text-decoration: underline;
}
</style>
