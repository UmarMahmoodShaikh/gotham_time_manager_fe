<script setup lang="ts">
import { ref, onMounted } from 'vue'

const props = defineProps<{ userId: number | null }>()

import { apiUrl } from '@/api/config'
const apiBase = apiUrl('')
const startDateTime = ref<string | null>(null)
const clockIn = ref<boolean>(false)
const error = ref<string | null>(null)
const lastClock = ref<any>(null)

async function refresh() {
  if (!props.userId) return
  error.value = null
  try {
    const res = await fetch(`${apiBase}/clocks/${props.userId}`)
    if (!res.ok) throw new Error(await res.text())
    const data = await res.json()
    lastClock.value = data.data || data
    clockIn.value = Boolean(lastClock.value?.status)
    startDateTime.value = lastClock.value?.time || null
  } catch (e: any) {
    error.value = e.message
  }
}

async function clock() {
  if (!props.userId) return
  error.value = null
  try {
    const res = await fetch(`${apiBase}/clocks/${props.userId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    if (!res.ok) throw new Error(await res.text())
    await refresh()
  } catch (e: any) {
    error.value = e.message
  }
}

onMounted(refresh)
</script>

<template>
  <div class="card">
    <h2>Clock Manager</h2>
    <div class="row">
      <div>Status: <strong :class="{ on: clockIn, off: !clockIn }">{{ clockIn ? 'Clocked In' : 'Clocked Out' }}</strong></div>
      <div>Start: <span>{{ startDateTime ? new Date(startDateTime).toLocaleString() : '-' }}</span></div>
    </div>
    <div class="actions">
      <button @click="clock" :disabled="!props.userId">{{ clockIn ? 'Clock Out' : 'Clock In' }}</button>
      <button @click="refresh" :disabled="!props.userId">Refresh</button>
    </div>
    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.card { border: 1px solid var(--color-border); padding: 1rem; border-radius: 8px; background: var(--color-background-soft); }
.row { display:flex; gap:1rem; align-items:center; margin-bottom:.5rem; }
.actions { display:flex; gap:.5rem; }
.on { color:#10b981 }
.off { color:#ef4444 }
.error { color:#ef4444 }
button { padding: .4rem .8rem; border-radius: 6px; border: 1px solid var(--color-border); background: transparent; color: var(--color-text); cursor: pointer; }
button:hover { border-color: var(--color-border-hover); }
</style>
