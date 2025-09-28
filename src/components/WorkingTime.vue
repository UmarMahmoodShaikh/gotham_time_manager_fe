<script setup lang="ts">
import { ref } from 'vue'

interface WorkingTime { id?: number; start: string; end: string }

const props = defineProps<{ userId: number | null, workingTimeId?: number | null }>()

import { apiUrl } from '@/api/config'
const apiBase = apiUrl('')
const start = ref<string>('')
const end = ref<string>('')
const message = ref<string>('')
const error = ref<string | null>(null)

// Helper to convert datetime-local value to DD-MM-YYYY if backend expects that
function formatDateForApi(value: string) {
  // If value looks like '2025-09-28T19:30', convert to '28-09-2025'
  if (!value) return value
  const [date] = value.split('T')
  if (!date) return value
  const [y, m, d] = date.split('-')
  if (y && m && d) return `${d}-${m}-${y}`
  return value
}

async function createWorkingTime() {
  if (!props.userId) return
  error.value = null
  try {
    // Phoenix expects POST /workingtimes with user_id in payload
    const res = await fetch(`${apiBase}/workingtimes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ working_time: { user_id: props.userId, start: formatDateForApi(start.value), end: formatDateForApi(end.value) } }),
    })
    if (!res.ok) throw new Error(await res.text())
    message.value = 'Working time created.'
  } catch (e: any) {
    error.value = e.message
  }
}

async function updateWorkingTime() {
  if (!props.workingTimeId) return
  error.value = null
  try {
    const res = await fetch(`${apiBase}/workingtimes/${props.workingTimeId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ working_time: { start: formatDateForApi(start.value), end: formatDateForApi(end.value) } }),
    })
    if (!res.ok) throw new Error(await res.text())
    message.value = 'Working time updated.'
  } catch (e: any) {
    error.value = e.message
  }
}

async function deleteWorkingTime() {
  if (!props.workingTimeId) return
  error.value = null
  try {
    const res = await fetch(`${apiBase}/workingtimes/${props.workingTimeId}`, { method: 'DELETE' })
    if (!res.ok) throw new Error(await res.text())
    message.value = 'Working time deleted.'
  } catch (e: any) {
    error.value = e.message
  }
}
</script>

<template>
  <div class="card">
    <h2>Working Time Editor</h2>
    <div class="row">
      <label>Start</label>
      <input type="datetime-local" v-model="start" />
    </div>
    <div class="row">
      <label>End</label>
      <input type="datetime-local" v-model="end" />
    </div>
    <div class="actions">
      <button @click="createWorkingTime" :disabled="!props.userId">Create</button>
      <button @click="updateWorkingTime" :disabled="!props.workingTimeId">Update</button>
      <button @click="deleteWorkingTime" class="danger" :disabled="!props.workingTimeId">Delete</button>
    </div>
    <p v-if="message" class="ok">{{ message }}</p>
    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.card { border: 1px solid var(--color-border); padding: 1rem; border-radius: 8px; background: var(--color-background-soft); }
.row { display:flex; gap:.5rem; align-items:center; margin-bottom:.5rem }
label { width: 90px; color: var(--color-text); opacity: .85; }
input { flex: 1; padding: .4rem .6rem; border: 1px solid var(--color-border); border-radius: 6px; background: var(--color-background); color: var(--color-text); }
.actions { display: flex; gap: .5rem; }
button { padding: .4rem .8rem; border-radius: 6px; border: 1px solid var(--color-border); background: transparent; color: var(--color-text); cursor: pointer; }
button:hover { border-color: var(--color-border-hover); }
button.danger { border-color: #ef4444; color: #ef4444; }
.ok { color: #10b981 }
.error { color: #ef4444 }
</style>
