<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-header">
        <div class="login-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/>
            <rect x="9" y="3" width="6" height="4" rx="1"/>
            <path d="M9 12h6M9 16h6"/>
          </svg>
        </div>
        <h1>Invoice Tracking System</h1>
        <p>Financial Workflow Pipeline Mockup</p>
      </div>

      <div class="role-grid">
        <button
          v-for="role in roles"
          :key="role"
          class="role-btn"
          :class="{ active: selectedRole === role }"
          @click="selectedRole = role"
        >
          {{ role }}
        </button>
      </div>

      <button class="btn btn-primary login-btn" :disabled="!selectedRole" @click="handleLogin">
        Sign In as {{ selectedRole || '...' }}
      </button>

      <p class="login-hint">Select a role to explore the mockup interface</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { ROLES } from '../utils/workflow'

const auth = useAuthStore()
const router = useRouter()
const selectedRole = ref('')
const roles = ROLES

function handleLogin() {
  if (auth.loginAsRole(selectedRole.value)) {
    router.push('/dashboard')
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1e3a5f 0%, #0f2744 50%, #1a365d 100%);
  padding: 1.5rem;
}
.login-card {
  background: white;
  border-radius: 1rem;
  padding: 2.5rem;
  width: 100%;
  max-width: 440px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.4);
}
.login-header {
  text-align: center;
  margin-bottom: 2rem;
}
.login-logo {
  display: inline-flex;
  padding: 1rem;
  background: #eff6ff;
  border-radius: 1rem;
  margin-bottom: 1rem;
}
.login-logo svg {
  width: 2.5rem;
  height: 2.5rem;
  color: #1e40af;
}
.login-header h1 {
  margin: 0 0 0.5rem;
  font-size: 1.5rem;
  color: #111827;
}
.login-header p {
  margin: 0;
  color: #6b7280;
  font-size: 0.875rem;
}
.role-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
  margin-bottom: 1.5rem;
}
.role-btn {
  padding: 0.625rem 0.5rem;
  border: 2px solid #e5e7eb;
  border-radius: 0.5rem;
  background: white;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  color: #374151;
}
.role-btn:hover { border-color: #93c5fd; background: #f0f9ff; }
.role-btn.active {
  border-color: #2563eb;
  background: #eff6ff;
  color: #1e40af;
  font-weight: 600;
}
.login-btn {
  width: 100%;
  padding: 0.75rem;
  font-size: 1rem;
}
.login-hint {
  text-align: center;
  margin-top: 1rem;
  font-size: 0.75rem;
  color: #9ca3af;
}
</style>
