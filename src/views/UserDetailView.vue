<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ClockManager from '@/components/ClockManager.vue'
import UserTimeCharts from '@/components/UserTimeCharts.vue'
import WorkingTimes from '@/components/WorkingTimes.vue'
import { apiUrl } from '@/api/config'

interface User { id: number; username: string; email: string }

const route = useRoute()
const router = useRouter()
const apiBase = apiUrl('')
const idParam = ref<number | null>(null)

const user = ref<User | null>(null)
const form = ref<{ username: string; email: string }>({ username: '', email: '' })
const loading = ref(false)
const error = ref<string | null>(null)
const saving = ref(false)
const editing = ref(false)

// Delete modal state
const confirmingDelete = ref(false)
const deleting = ref(false)
const deleteError = ref<string | null>(null)
const deleteYesBtn = ref<HTMLButtonElement | null>(null)

onMounted(() => {
  const id = Number(route.params.id)
  idParam.value = Number.isFinite(id) ? id : null
  fetchUser()
})

watch(() => route.params.id, (val) => {
  const id = Number(val)
  idParam.value = Number.isFinite(id) ? id : null
  fetchUser()
})

async function fetchUser() {
  if (!idParam.value) return
  loading.value = true
  error.value = null
  try {
    const res = await fetch(`${apiBase}/users/${idParam.value}`, { headers: { 'Accept': 'application/json' }})
    if (!res.ok) throw new Error(await res.text())
    const json = await res.json()
    const data = json?.data ?? json
    user.value = data
    form.value.username = data.username || ''
    form.value.email = data.email || ''
  } catch (e: any) {
    error.value = e?.message || 'Load failed'
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!idParam.value) return
  saving.value = true
  error.value = null
  try {
    const res = await fetch(`${apiBase}/users/${idParam.value}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: { username: form.value.username, email: form.value.email } }),
    })
    if (!res.ok) throw new Error(await res.text())
    // After save, refresh data and leave edit mode
    await fetchUser()
    editing.value = false
  } catch (e: any) {
    error.value = e?.message || 'Save failed'
  } finally {
    saving.value = false
  }
}

function toggleEdit(){
  if (!user.value) return
  if (!editing.value){
    // entering edit: copy from current user
    form.value.username = user.value.username
    form.value.email = user.value.email
  }
  editing.value = !editing.value
}

// Save confirmation modal state
const confirmingSave = ref(false)
const saveError = ref<string | null>(null)
const saveYesBtn = ref<HTMLButtonElement | null>(null)

function askConfirmSave(){
  saveError.value = null
  confirmingSave.value = true
  nextTick(() => { saveYesBtn.value?.focus() })
}
function cancelConfirmSave(){ confirmingSave.value = false; saveError.value = null }
async function confirmSave(){
  try{
    await save()
    confirmingSave.value = false
  }catch(e:any){
    saveError.value = e?.message || 'Save failed'
  }
}

function askDelete() {
  deleteError.value = null
  confirmingDelete.value = true
  nextTick(() => { deleteYesBtn.value?.focus() })
}

function cancelDelete() {
  confirmingDelete.value = false
  deleteError.value = null
}

async function confirmDelete() {
  if (!idParam.value) return
  deleting.value = true
  deleteError.value = null
  try {
    const res = await fetch(`${apiBase}/users/${idParam.value}`, { method: 'DELETE' })
    if (!res.ok) throw new Error(await res.text())
    // Go back to users list after successful deletion
    confirmingDelete.value = false
    await router.push({ name: 'users' })
  } catch (e:any) {
    deleteError.value = e?.message || 'Delete failed'
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <section class="grid single">
    <div class="panel wide">
      <div class="header">
        <h2>User #{{ idParam }}</h2>
        <div class="spacer" />
        <router-link class="back" :to="{ name: 'users' }">← All Users</router-link>
        <button class="secondary" @click="toggleEdit" :disabled="loading">{{ editing ? 'Cancel' : 'Edit' }}</button>
        <button class="danger" @click="askDelete" :disabled="saving || loading">Delete</button>
      </div>
      <p v-if="loading">Loading…</p>
      <p v-if="error" class="error">{{ error }}</p>
      <div v-if="user && !editing" class="card">
        <div class="row"><label>Username</label><div class="value">{{ user.username }}</div></div>
        <div class="row"><label>Email</label><div class="value">{{ user.email }}</div></div>
      </div>
      <div v-else-if="user && editing" class="card">
        <div class="row">
          <label>Username</label>
          <input v-model="form.username" />
        </div>
        <div class="row">
          <label>Email</label>
          <input v-model="form.email" />
        </div>
        <div class="actions">
          <button @click="askConfirmSave" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</button>
        </div>
      </div>
    </div>

    <div class="panel"><ClockManager :userId="idParam" /></div>
    <div class="panel wide"><WorkingTimes :userId="idParam" /></div>
    <div class="panel wide"><UserTimeCharts :userId="idParam" /></div>

    <!-- Themed confirmation dialog -->
    <div v-if="confirmingDelete" class="modal" role="dialog" aria-modal="true" aria-labelledby="del-title" @keydown.escape.prevent.stop="cancelDelete">
      <div class="modal-box">
        <h3 id="del-title">Delete User #{{ idParam }}?</h3>
        <p class="muted">This action cannot be undone.</p>
        <p v-if="deleteError" class="error" role="alert">{{ deleteError }}</p>
        <div class="modal-actions">
          <button ref="deleteYesBtn" class="danger" @click="confirmDelete" :disabled="deleting">{{ deleting ? 'Deleting…' : 'Yes, Delete' }}</button>
          <button @click="cancelDelete" :disabled="deleting">Cancel</button>
        </div>
      </div>
    </div>
      <!-- Save confirmation dialog -->
    <div v-if="confirmingSave" class="modal" role="dialog" aria-modal="true" aria-labelledby="save-title" @keydown.escape.prevent.stop="cancelConfirmSave">
      <div class="modal-box">
        <h3 id="save-title">Save changes?</h3>
        <p class="muted">Do you want to save the updates to this user?</p>
        <p v-if="saveError" class="error" role="alert">{{ saveError }}</p>
        <div class="modal-actions">
          <button ref="saveYesBtn" class="primary" @click="confirmSave" :disabled="saving">{{ saving ? 'Saving…' : 'Yes, Save' }}</button>
          <button @click="cancelConfirmSave" :disabled="saving">Cancel</button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.header { display:flex; align-items:center; gap:.5rem; }
.spacer { flex:1 }
.back { padding:.25rem .5rem; border:1px solid var(--color-border); border-radius: 999px; text-decoration:none; color: var(--color-text); }
.card { border: 1px solid var(--color-border); padding: 1rem; border-radius: 8px; background: var(--color-background-soft); }
.row { display:flex; gap:.5rem; align-items:center; margin-bottom:.5rem; }
label { width: 100px; }
input { flex:1; padding:.4rem .6rem; border:1px solid var(--color-border); border-radius:6px; background: var(--color-background); color: var(--color-text); }
.actions { display:flex; gap:.5rem; }
button { padding:.4rem .8rem; border-radius:6px; border:1px solid var(--color-border); background: transparent; color: var(--color-text); cursor:pointer; }
button:hover { border-color: var(--color-border-hover); }
button.primary { border-color: var(--color-accent); color: var(--color-heading); }
button.danger, .danger { border-color: #ef4444; color: #ef4444; }
button.secondary { border-color: var(--color-border); color: var(--color-text); }
.error { color:#ef4444 }
.muted { opacity:.85; margin-top:.25rem; }

/* Modal styles themed via CSS variables */
.modal { position: fixed; inset: 0; background: color-mix(in oklab, var(--color-background) 40%, #000); backdrop-filter: blur(2px); display:flex; align-items:center; justify-content:center; padding: 1rem; z-index: 50; }
.modal-box { width: 100%; max-width: 420px; background: var(--color-background-soft); color: var(--color-text); border: 1px solid var(--color-border); border-radius: 10px; padding: 1rem; box-shadow: 0 10px 25px rgba(0,0,0,.35); }
.modal-actions { display:flex; gap:.5rem; justify-content:flex-end; margin-top: .75rem; }
</style>
