<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { apiUrl } from '@/api/config'

interface UserRow { id: number; username: string; email: string }

const apiBase = apiUrl('')
const rows = ref<UserRow[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

// Pagination state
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
    const res = await fetch(`${apiBase}/users`, { headers: { 'Accept': 'application/json' } })
    if (!res.ok) throw new Error(await res.text())
    const json = await res.json()
    const data = json?.data ?? json
    rows.value = Array.isArray(data) ? data : []
    // Clamp current page if needed after data load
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
      <h2>All Users</h2>
      <div class="actions">
        <button @click="loadAll" :disabled="loading">{{ loading ? 'Loading…' : 'Refresh' }}</button>
      </div>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <div v-if="rows.length" class="table-wrap">
      <table class="table" aria-label="Users table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Username</th>
            <th>Email</th>
            <th class="sr-only">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in pagedRows" :key="u.id" class="clickable" :title="'Open user #' + u.id">
            <td data-label="ID">{{ u.id }}</td>
            <td data-label="Username">{{ u.username }}</td>
            <td data-label="Email">{{ u.email }}</td>
            <td data-label="Actions">
              <router-link class="pill" :to="{ name: 'user-detail', params: { id: u.id } }">Open</router-link>
            </td>
          </tr>
        </tbody>
      </table>
      <div class="pager" role="navigation" aria-label="Users pagination">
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
    <p v-else-if="!loading">No users found.</p>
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
.table td[data-label] { white-space: nowrap; }
.pill { padding:.25rem .5rem; border:1px solid var(--color-border); border-radius:999px; text-decoration:none; color: var(--color-text); }
.clickable { cursor: default; }
.clickable:hover { background: color-mix(in oklab, var(--color-accent) 6%, transparent); }
.error { color: #ef4444; margin:.25rem 0; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.pager { display:flex; align-items:center; justify-content: space-between; gap:.75rem; margin-top:.5rem; }
.pager-controls { display:flex; align-items:center; gap:.25rem; }
.pager button { padding:.3rem .5rem; border:1px solid var(--color-border); background: transparent; color: var(--color-text); border-radius:6px; }
.pager button:disabled { opacity:.5; cursor:not-allowed; }
.page-indicator { padding: 0 .25rem; }
@media (max-width: 640px) {
  .table th:nth-child(3), .table td:nth-child(3) { display:none; } /* hide email on very small screens */
}
</style>
