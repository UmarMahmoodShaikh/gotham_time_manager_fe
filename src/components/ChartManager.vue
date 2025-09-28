<script setup lang="ts">
import { ref, watchEffect, computed } from 'vue'
import { Bar, Line, Pie } from 'vue-chartjs'
import { Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, PointElement, LineElement, ArcElement } from 'chart.js'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, PointElement, LineElement, ArcElement)

const props = defineProps<{ userId: number | null }>()

import { apiUrl } from '@/api/config'
const apiBase = apiUrl('')
const workingTimes = ref<{id:number; start:string; end:string}[]>([])
const error = ref<string | null>(null)
const loading = ref(false)

async function fetchWorkingTimes() {
  if (!props.userId) return
  error.value = null
  loading.value = true
  try {
    // Phoenix exposes /workingtimes (plural) and supports filtering by user_id
    const params = new URLSearchParams()
    if (props.userId) params.set('user_id', String(props.userId))
    const url = `${apiBase}/workingtimes?${params.toString()}`
    const res = await fetch(url)
    if (!res.ok) throw new Error(await res.text())
    const data = await res.json()
    workingTimes.value = data.data || data
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

watchEffect(() => { fetchWorkingTimes() })

function hoursBetween(start: string, end: string) {
  return (new Date(end).getTime() - new Date(start).getTime()) / 3600000
}

const byDay = computed(() => {
  const map: Record<string, number> = {}
  for (const w of workingTimes.value) {
    const day = new Date(w.start).toLocaleDateString()
    map[day] = (map[day] || 0) + hoursBetween(w.start, w.end)
  }
  const labels = Object.keys(map)
  const values = labels.map(l => Number(map[l].toFixed(2)))
  return { labels, values }
})

const byHour = computed(() => {
  const buckets = new Array(24).fill(0)
  for (const w of workingTimes.value) {
    const s = new Date(w.start)
    const e = new Date(w.end)
    let cur = new Date(s)
    while (cur < e) {
      buckets[cur.getHours()] += Math.min(1, (e.getTime() - cur.getTime()) / 3600000)
      cur = new Date(cur.getTime() + 3600000)
    }
  }
  return { labels: buckets.map((_, i) => `${i}:00`), values: buckets.map(v => Number(v.toFixed(2))) }
})

const byWeekday = computed(() => {
  const buckets = new Array(7).fill(0)
  for (const w of workingTimes.value) {
    const s = new Date(w.start)
    const weekday = s.getDay()
    buckets[weekday] += hoursBetween(w.start, w.end)
  }
  const labels = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
  return { labels, values: buckets.map(v => Number(v.toFixed(2))) }
})
</script>

<template>
  <div class="card">
    <h2>Chart Manager</h2>
    <p v-if="error" class="error">{{ error }}</p>
    <div class="grid">
      <div class="panel">
        <h3>Hours by Day</h3>
        <Bar :data="{ labels: byDay.labels, datasets: [{ label: 'Hours', data: byDay.values, backgroundColor: '#60a5fa' }] }" :options="{ responsive: true, plugins: { legend: { display: true } } }" />
      </div>
      <div class="panel">
        <h3>Density by Hour</h3>
        <Line :data="{ labels: byHour.labels, datasets: [{ label: 'Hours', data: byHour.values, borderColor: '#34d399', backgroundColor: 'rgba(52,211,153,0.2)' }] }" :options="{ responsive: true }" />
      </div>
      <div class="panel">
        <h3>Hours by Weekday</h3>
        <Pie :data="{ labels: byWeekday.labels, datasets: [{ label: 'Hours', data: byWeekday.values, backgroundColor: ['#f59e0b','#ef4444','#10b981','#3b82f6','#8b5cf6','#14b8a6','#eab308'] }] }" :options="{ responsive: true }" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.card { border: 1px solid var(--color-border); padding: 1rem; border-radius: 8px; background: var(--color-background-soft); }
.grid { display:grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
.panel { padding: .5rem; border: 1px solid var(--color-border); border-radius: 8px; background: var(--color-background); }
h3 { margin-bottom: .5rem }
.error { color: #ef4444 }
@media (max-width: 1024px) {
  .grid { grid-template-columns: 1fr; }
}
</style>
