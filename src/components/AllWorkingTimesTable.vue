<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { apiUrl } from '@/api/config'

interface Row { id: number; user_id?: number; start: string; end: string }

const apiBase = apiUrl('')
const rows = ref<Row[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

// Pagination (20 per page to mirror Users table)
const pageSize = 20
const page = ref(1)
const totalPages = computed(() => Math.max(1, Math.ceil(rows.value.length / pageSize)))
const firstIndex = computed(() => (page.value - 1) * pageSize)
const lastIndex = computed(() => Math.min(rows.value.length, firstIndex.value + pageSize))
const pagedRows = computed(() => rows.value.slice(firstIndex.value, lastIndex.value))

function toFirst(){ page.value = 1 }
function toPrev(){ if (page.value > 1) page.value-- }
function toNext(){ if (page.value < totalPages.value) page.value++ }
function toLast(){ page.value = totalPages.value }

async function loadAll() {
  loading.value = true
  error.value = null
  try {
    const res = await fetch(`${apiBase}/workingtimes`, { headers: { 'Accept': 'application/json' } })
    if (!res.ok) throw new Error(await res.text())
    const json = await res.json()
    const data = json?.data ?? json
    rows.value = Array.isArray(data) ? data : []
    if (page.value > totalPages.value) page.value = totalPages.value
  } catch (e: any) {
    error.value = e?.message || 'Load failed'
  } finally {
    loading.value = false
  }
}

onMounted(loadAll)
</script>

<template>
  <div class="card">
    <div class="header">
      <h2>All Working Times</h2>
      <div class="actions">
        <button @click="loadAll" :disabled="loading">{{ loading ? 'Loading…' : 'Refresh' }}</button>
      </div>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <div v-if="rows.length" class="table-wrap">
      <table class="table" aria-label="Working times table">
        <thead>
          <tr>
            <th>ID</th>
            <th>User</th>
            <th>Start</th>
            <th>End</th>
            <th>Duration (h)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="wt in pagedRows" :key="wt.id">
            <td>{{ wt.id }}</td>
            <td>{{ wt.user_id ?? '-' }}</td>
            <td>{{ wt.start ? new Date(wt.start).toLocaleString() : '-' }}</td>
            <td>{{ wt.end ? new Date(wt.end).toLocaleString() : '-' }}</td>
            <td>{{ (wt.start && wt.end) ? ((new Date(wt.end).getTime()-new Date(wt.start).getTime())/3600000).toFixed(2) : '-' }}</td>
          </tr>
        </tbody>
      </table>
      <div class="pager" role="navigation" aria-label="Working times pagination">
        <div class="pager-left" aria-live="polite">{{ rows.length ? firstIndex+1 : 0 }}–{{ lastIndex }} of {{ rows.length }}</div>
        <div class="pager-controls">
          <button @click="toFirst" :disabled="page===1" aria-label="First page">«</button>
          <button @click="toPrev" :disabled="page===1" aria-label="Previous page">‹</button>
          <span class="page-indicator" aria-live="polite">Page {{ page }} / {{ totalPages }}</span>
          <button @click="toNext" :disabled="page===totalPages" aria-label="Next page">›</button>
          <button @click="toLast" :disabled="page===totalPages" aria-label="Last page">»</button>
        </div>
      </div>
    </div>
    <p v-else-if="!loading">No working times.</p>
  </div>
</template>

<style scoped>
.card { border: 1px solid var(--color-border); padding: 1rem; border-radius: 8px; background: var(--color-background-soft); }
.header { display:flex; align-items:center; justify-content: space-between; margin-bottom: .5rem; }
.actions button { padding: .35rem .6rem; border: 1px solid var(--color-border); background: transparent; color: var(--color-text); border-radius: 6px; cursor: pointer; }
.actions button:hover { border-color: var(--color-border-hover); }
.table-wrap { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
.table { width: 100%; border-collapse: collapse; table-layout: auto; }
.table th, .table td { border: 1px solid var(--color-border); padding: .45rem .5rem; text-align: left; white-space: nowrap; }
.error { color: #ef4444; margin:.25rem 0; }
.pager { display:flex; align-items:center; justify-content: space-between; gap:.75rem; margin-top:.5rem; }
.pager-controls { display:flex; align-items:center; gap:.25rem; }
.pager button { padding:.3rem .5rem; border:1px solid var(--color-border); background: transparent; color: var(--color-text); border-radius:6px; }
.pager button:disabled { opacity:.5; cursor:not-allowed; }
.page-indicator { padding: 0 .25rem; }
</style>
