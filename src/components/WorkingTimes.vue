<script setup lang="ts">
import { ref, watch, computed } from 'vue'

interface WorkingTime { id: number; start: string; end: string }

const props = defineProps<{ userId: number | null }>()

import { apiUrl } from '@/api/config'
const apiBase = apiUrl('')
const workingTimes = ref<WorkingTime[]>([])
const start = ref<string>('')
const end = ref<string>('')
const loading = ref(false)
const error = ref<string | null>(null)

// Pagination (20 per page, consistent across tables)
const pageSize = 20
const page = ref(1)
const totalPages = computed(() => Math.max(1, Math.ceil(workingTimes.value.length / pageSize)))
const firstIndex = computed(() => (page.value - 1) * pageSize)
const lastIndex = computed(() => Math.min(workingTimes.value.length, firstIndex.value + pageSize))
const pagedRows = computed(() => workingTimes.value.slice(firstIndex.value, lastIndex.value))
function toFirst(){ page.value = 1 }
function toPrev(){ if (page.value > 1) page.value-- }
function toNext(){ if (page.value < totalPages.value) page.value++ }
function toLast(){ page.value = totalPages.value }

function formatDateForApi(value: string) {
  if (!value) return value
  const [date] = value.split('T')
  if (!date) return value
  const [y, m, d] = date.split('-')
  if (y && m && d) return `${d}-${m}-${y}`
  return value
}

async function getWorkingTimes() {
  if (!props.userId) return
  error.value = null
  loading.value = true
  try {
    const params = new URLSearchParams()
    if (start.value) params.set('start', formatDateForApi(start.value))
    if (end.value) params.set('end', formatDateForApi(end.value))
    // Phoenix routes expose /workingtimes (plural). Filter by user_id via query params.
    if (props.userId) params.set('user_id', String(props.userId))
    const url = `${apiBase}/workingtimes?${params.toString()}`
    const res = await fetch(url)
    if (!res.ok) throw new Error(await res.text())
    const data = await res.json()
    workingTimes.value = data.data || data
    if (page.value > totalPages.value) page.value = totalPages.value
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

watch(() => props.userId, () => getWorkingTimes(), { immediate: true })
</script>

<template>
  <div class="card">
    <h2>Working Times</h2>
    <div class="filters">
      <label>Start <input type="datetime-local" v-model="start"></label>
      <label>End <input type="datetime-local" v-model="end"></label>
      <button @click="getWorkingTimes" :disabled="loading || !props.userId">Refresh</button>
    </div>
    <p v-if="error" class="error">{{ error }}</p>
    <div v-if="workingTimes.length" class="table-wrap">
      <table class="table">
        <thead>
          <tr><th>ID</th><th>Start</th><th>End</th><th>Duration (h)</th></tr>
        </thead>
        <tbody>
          <tr v-for="wt in pagedRows" :key="wt.id">
            <td>{{ wt.id }}</td>
            <td>{{ new Date(wt.start).toLocaleString() }}</td>
            <td>{{ new Date(wt.end).toLocaleString() }}</td>
            <td>{{ ((new Date(wt.end).getTime()-new Date(wt.start).getTime())/3600000).toFixed(2) }}</td>
          </tr>
        </tbody>
      </table>
      <div class="pager" role="navigation" aria-label="Working times pagination">
        <div class="pager-left" aria-live="polite">{{ workingTimes.length ? firstIndex+1 : 0 }}–{{ lastIndex }} of {{ workingTimes.length }}</div>
        <div class="pager-controls">
          <button @click="toFirst" :disabled="page===1" aria-label="First page">«</button>
          <button @click="toPrev" :disabled="page===1" aria-label="Previous page">‹</button>
          <span class="page-indicator" aria-live="polite">Page {{ page }} / {{ totalPages }}</span>
          <button @click="toNext" :disabled="page===totalPages" aria-label="Next page">›</button>
          <button @click="toLast" :disabled="page===totalPages" aria-label="Last page">»</button>
        </div>
      </div>
    </div>
    <p v-else>No working times.</p>
  </div>
</template>

<style scoped>
.card { border: 1px solid var(--color-border); padding: 1rem; border-radius: 8px; background: var(--color-background-soft); }
.filters { display:flex; gap:.5rem; align-items:center; margin-bottom:.5rem }
.filters input { background: var(--color-background); color: var(--color-text); border: 1px solid var(--color-border); border-radius: 6px; padding: .3rem .5rem; }
.table-wrap { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
.table { width: 100%; border-collapse: collapse; table-layout: auto; }
.table th, .table td { border: 1px solid var(--color-border); padding: .4rem; text-align:left; white-space: nowrap; }
.error { color: #ef4444 }
.pager { display:flex; align-items:center; justify-content: space-between; gap:.75rem; margin-top:.5rem; }
.pager-controls { display:flex; align-items:center; gap:.25rem; }
.pager button { padding:.3rem .5rem; border:1px solid var(--color-border); background: transparent; color: var(--color-text); border-radius:6px; }
.pager button:disabled { opacity:.5; cursor:not-allowed; }
.page-indicator { padding: 0 .25rem; }
</style>
