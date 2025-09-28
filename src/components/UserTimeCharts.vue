<script setup lang="ts">
import { ref, watchEffect, computed } from 'vue'
import { Bar } from 'vue-chartjs'
import { Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale } from 'chart.js'
import { apiUrl } from '@/api/config'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

const props = defineProps<{ userId: number | null }>()

const apiBase = apiUrl('')
const workingTimes = ref<{id:number; start:string; end:string}[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const span = ref<'day'|'week'|'month'>('day')

async function fetchWorkingTimes() {
  if (!props.userId) return
  error.value = null
  loading.value = true
  try {
    const params = new URLSearchParams()
    params.set('user_id', String(props.userId))
    const res = await fetch(`${apiBase}/workingtimes?${params.toString()}`)
    if (!res.ok) throw new Error(await res.text())
    const json = await res.json()
    workingTimes.value = json?.data ?? json
  } catch (e:any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

watchEffect(() => { fetchWorkingTimes() })

function hoursBetween(s:string, e:string) {
  return (new Date(e).getTime() - new Date(s).getTime())/3600000
}

const chartData = computed(() => {
  const map: Record<string, number> = {}
  for (const w of workingTimes.value) {
    const d = new Date(w.start)
    let key = ''
    if (span.value === 'day') {
      key = d.toLocaleDateString()
    } else if (span.value === 'week') {
      // ISO week key: YYYY-Www
      const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
      const dayNum = (t.getUTCDay() + 6) % 7
      t.setUTCDate(t.getUTCDate() - dayNum + 3)
      const firstThursday = new Date(Date.UTC(t.getUTCFullYear(),0,4))
      const week = 1 + Math.round(((t.getTime() - firstThursday.getTime())/86400000 - 3 + ((firstThursday.getUTCDay()+6)%7)) / 7)
      key = `${t.getUTCFullYear()}-W${String(week).padStart(2,'0')}`
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
    }
    map[key] = (map[key] || 0) + hoursBetween(w.start,w.end)
  }
  const labels = Object.keys(map)
  const values = labels.map(l => Number(map[l].toFixed(2)))
  return { labels, values }
})
</script>

<template>
  <div class="card">
    <div class="header">
      <h2>Work Hours</h2>
      <div class="spacer" />
      <label class="seg">
        <select v-model="span" aria-label="Time span">
          <option value="day">Day</option>
          <option value="week">Week</option>
          <option value="month">Month</option>
        </select>
      </label>
    </div>
    <p v-if="error" class="error">{{ error }}</p>
    <Bar :data="{ labels: chartData.labels, datasets: [{ label: 'Hours', data: chartData.values, backgroundColor: '#f8d23c' }] }" :options="{ responsive: true, plugins: { legend: { display: true } } }" />
  </div>
</template>

<style scoped>
.card { border: 1px solid var(--color-border); padding: 1rem; border-radius: 8px; background: var(--color-background-soft); }
.header { display:flex; align-items:center; gap:.5rem; }
.spacer { flex:1 }
.seg select { padding:.35rem .6rem; border:1px solid var(--color-border); background: var(--color-background); color: var(--color-text); border-radius:6px; }
.error { color:#ef4444 }
</style>
