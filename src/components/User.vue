<script setup lang="ts">
import { ref, onMounted, watchEffect } from 'vue'

// Simple user model
interface User {
  id?: number
  username: string
  email: string
}

import { apiUrl } from '@/api/config'
const apiBase = apiUrl('')

const emit = defineEmits<{ (e: 'update:userId', value: number | null): void }>()
const currentUser = ref<User>({ username: '', email: '' })
const userId = ref<number | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)

async function createUser() {
  error.value = null
  loading.value = true
  try {
    const res = await fetch(`${apiBase}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: currentUser.value }),
    })
    if (!res.ok) throw new Error(await res.text())
    const data = await res.json()
    currentUser.value = data.data || data
    userId.value = currentUser.value.id ?? data.id
    emit('update:userId', userId.value)
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function updateUser() {
  if (!userId.value) return
  error.value = null
  loading.value = true
  try {
    const res = await fetch(`${apiBase}/users/${userId.value}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: currentUser.value }),
    })
    if (!res.ok) throw new Error(await res.text())
    const data = await res.json()
    currentUser.value = data.data || data
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function getUser() {
  if (!userId.value && !currentUser.value.email && !currentUser.value.username) return
  error.value = null
  loading.value = true
  try {
    let url = ''
    if (userId.value) {
      url = `${apiBase}/users/${userId.value}`
    } else {
      const params = new URLSearchParams()
      if (currentUser.value.email) params.set('email', currentUser.value.email)
      if (currentUser.value.username) params.set('username', currentUser.value.username)
      url = `${apiBase}/users?${params.toString()}`
    }
    const res = await fetch(url)
    if (!res.ok) throw new Error(await res.text())
    const data = await res.json()
    const user = (data.data || data)
    currentUser.value = Array.isArray(user) ? user[0] : user
    userId.value = currentUser.value?.id ?? userId.value
    emit('update:userId', userId.value ?? null)
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function deleteUser() {
  if (!userId.value) return
  error.value = null
  loading.value = true
  try {
    const res = await fetch(`${apiBase}/users/${userId.value}`, { method: 'DELETE' })
    if (!res.ok) throw new Error(await res.text())
    currentUser.value = { username: '', email: '' }
    userId.value = null
    emit('update:userId', null)
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  // Optionally try recovering a userId from localStorage
  const saved = localStorage.getItem('userId')
  if (saved) userId.value = Number(saved)
  emit('update:userId', userId.value)
})

watchEffect(() => {
  if (userId.value) localStorage.setItem('userId', String(userId.value))
})
</script>

<template>
  <div class="user-card">
    <h2>User</h2>
    <div class="row">
      <label>ID</label>
      <input type="number" v-model.number="userId" placeholder="User ID" />
      <button @click="getUser" :disabled="loading">Fetch</button>
    </div>
    <div class="row">
      <label>Username</label>
      <input v-model="currentUser.username" placeholder="username" />
    </div>
    <div class="row">
      <label>Email</label>
      <input v-model="currentUser.email" placeholder="email" />
    </div>
    <div class="actions">
      <button @click="createUser" :disabled="loading">Create</button>
      <button @click="updateUser" :disabled="loading || !userId">Update</button>
      <button @click="deleteUser" :disabled="loading || !userId" class="danger">Delete</button>
    </div>
    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.user-card { border: 1px solid var(--color-border); padding: 1rem; border-radius: 8px; background: var(--color-background-soft); }
.row { display: flex; gap: .5rem; align-items: center; margin-bottom: .5rem; }
label { width: 90px; color: var(--color-text); opacity: .8; }
input { flex: 1; padding: .4rem .6rem; border: 1px solid var(--color-border); border-radius: 6px; background: var(--color-background); color: var(--color-text); }
.actions { display: flex; gap: .5rem; }
button { padding: .4rem .8rem; border-radius: 6px; border: 1px solid var(--color-border); background: transparent; color: var(--color-text); cursor: pointer; }
button:hover { border-color: var(--color-border-hover); }
button.danger { border-color: #ef4444; color: #ef4444; }
.error { color: #ef4444; margin-top: .5rem; }
</style>
