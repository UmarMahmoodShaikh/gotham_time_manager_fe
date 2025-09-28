<script setup lang="ts">
import { ref, watchEffect, computed } from 'vue'
import { Bar } from 'vue-chartjs'
import { Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale } from 'chart.js'
import { apiUrl } from '@/api/config'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

// Props: no user filter; overview is global
const apiBase = apiUrl('')

// Fetch all users for Graph 1
const users = ref<{ id:number; username:string }[]>([])
const usersError = ref<string|null>(null)
async function loadUsers(){
  usersError.value = null
  try{
    const res = await fetch(`${apiBase}/users`, { headers: { 'Accept':'application/json' }})
    if(!res.ok) throw new Error(await res.text())
    const json = await res.json()
    users.value = (json?.data ?? json) || []
  }catch(e:any){ usersError.value = e.message }
}

// Fetch all working times for calendar-like graphs
const workingTimes = ref<{ id:number; user_id?:number; start:string; end:string }[]>([])
const wtError = ref<string|null>(null)
async function loadWorkingTimes(){
  wtError.value = null
  try{
    const res = await fetch(`${apiBase}/workingtimes`, { headers: { 'Accept':'application/json' }})
    if(!res.ok) throw new Error(await res.text())
    const json = await res.json()
    workingTimes.value = (json?.data ?? json) || []
  }catch(e:any){ wtError.value = e.message }
}

watchEffect(() => { loadUsers(); loadWorkingTimes(); })

// Graph 1: All Users Graph (count by day they have any working time)
const usersByActivity = computed(() => {
  // map user_id -> total hours
  const totals: Record<string, number> = {}
  for(const w of workingTimes.value){
    if(!w.user_id) continue
    const hours = (new Date(w.end).getTime() - new Date(w.start).getTime())/3600000
    totals[w.user_id] = (totals[w.user_id]||0) + (isFinite(hours)?hours:0)
  }
  const labels:string[] = []
  const values:number[] = []
  // Only include users present in users list to have stable labels
  for(const u of users.value){
    labels.push(`#${u.id}`)
    values.push(Number((totals[u.id]||0).toFixed(2)))
  }
  return { labels, values }
})

// Helpers to bucket by day/week/month for calendar-like bars
function rangeKey(d: Date, span:'day'|'week'|'month'){
  if(span==='day') return d.toLocaleDateString()
  if(span==='week'){
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    const dayNum = (t.getUTCDay()+6)%7
    t.setUTCDate(t.getUTCDate()-dayNum+3)
    const firstThursday = new Date(Date.UTC(t.getUTCFullYear(),0,4))
    const week = 1 + Math.round(((t.getTime()-firstThursday.getTime())/86400000 - 3 + ((firstThursday.getUTCDay()+6)%7))/7)
    return `${t.getUTCFullYear()}-W${String(week).padStart(2,'0')}`
  }
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
}

function makeSpanBuckets(span:'day'|'week'|'month'){
  const map: Record<string, number> = {}
  for(const w of workingTimes.value){
    const s = new Date(w.start)
    const key = rangeKey(s, span)
    const hours = (new Date(w.end).getTime() - new Date(w.start).getTime())/3600000
    map[key] = (map[key]||0) + (isFinite(hours)?hours:0)
  }
  const labels = Object.keys(map)
  const values = labels.map(l=>Number(map[l].toFixed(2)))
  return { labels, values }
}

const span = ref<'day'|'week'|'month'>('day')
const planner1 = computed(()=> makeSpanBuckets(span.value))
const planner2 = computed(()=> makeSpanBuckets(span.value)) // second calendar-like graph, different color/style
</script>

<template>
  <div class="stack">
    <div class="panel wide">
      <div class="header">
        <h2>Planner: Check-ins/Outs</h2>
        <div class="spacer" />
        <select v-model="span" aria-label="Span">
          <option value="day">Day</option>
          <option value="week">Week</option>
          <option value="month">Month</option>
        </select>
      </div>
      <p v-if="wtError" class="error">{{ wtError }}</p>
      <Bar :data="{ labels: planner1.labels, datasets: [{ label: 'Hours', data: planner1.values, backgroundColor: '#f8d23c' }] }" :options="{ responsive: true }" />
    </div>

    <div class="panel wide">
      <div class="header">
        <h2>Planner: Work Timings</h2>
        <div class="spacer" />
        <select v-model="span" aria-label="Span">
          <option value="day">Day</option>
          <option value="week">Week</option>
          <option value="month">Month</option>
        </select>
      </div>
      <Bar :data="{ labels: planner2.labels, datasets: [{ label: 'Hours', data: planner2.values, backgroundColor: '#10b981' }] }" :options="{ responsive: true }" />
    </div>
  </div>
</template>

<style scoped>
.stack { display: grid; grid-template-columns: 1fr; gap: 1rem; }
.panel { background: var(--color-background-soft); border: 1px solid var(--color-border); border-radius: 10px; padding: .5rem; }
.header { display:flex; align-items:center; gap:.5rem; margin-bottom:.5rem; }
.spacer { flex:1 }
select { padding:.35rem .6rem; border:1px solid var(--color-border); background: var(--color-background); color: var(--color-text); border-radius:6px; }
.error { color:#ef4444 }
</style>
