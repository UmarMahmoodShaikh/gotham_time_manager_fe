<script setup lang="ts">
import { ref, computed, onMounted, provide } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import User from './components/User.vue'

const userId = ref<number | null>(null)
function onUserIdChanged(newId: number | null) { userId.value = newId }

// provide userId and callback so child route views can access
provide('userId', userId)
provide('onUserIdChanged', onUserIdChanged)

// Accessibility: font scaling and theme toggle
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
const darkMode = ref(prefersDark)
const fontScale = ref<number>(1)

onMounted(() => {
  const savedDark = localStorage.getItem('darkMode')
  const savedScale = localStorage.getItem('fontScale')
  if (savedDark !== null) darkMode.value = savedDark === 'true'
  if (savedScale) fontScale.value = Number(savedScale)
})

function toggleDark() {
  darkMode.value = !darkMode.value
  localStorage.setItem('darkMode', String(darkMode.value))
}
function adjustScale(delta: number) {
  fontScale.value = Math.min(1.5, Math.max(0.85, Number((fontScale.value + delta).toFixed(2))))
  localStorage.setItem('fontScale', String(fontScale.value))
}

const appClasses = computed(() => (darkMode.value ? 'dark' : 'light'))
</script>

<template>
  <div :class="['layout', appClasses]" :style="{ fontSize: `${fontScale}rem` }">
    <header class="navbar" role="banner">
      <h1 class="brand" aria-label="Gotham Time Manager">
        <RouterLink class="tab brand-link" to="/" aria-label="Overview">Gotham Time Manager</RouterLink>
      </h1>
      <nav class="tabs" aria-label="Primary navigation">
        <RouterLink class="tab" active-class="active" aria-label="Users" to="/users">Users</RouterLink>
        <RouterLink class="tab" active-class="active" aria-label="Clocking Hours" to="/clocking">Clocking Hours</RouterLink>
        <RouterLink class="tab" active-class="active" aria-label="Working Time" to="/working-time">Working Time</RouterLink>
      </nav>
      <div class="controls" role="toolbar" aria-label="Display controls">
        <button class="control-btn" @click="toggleDark" :aria-pressed="darkMode" :title="darkMode ? 'Switch to light mode' : 'Switch to dark mode'">
          <span aria-hidden="true">🦇</span> {{ darkMode ? 'Dark' : 'Light' }}
        </button>
        <button class="control-btn" @click="adjustScale(0.05)" title="Increase text size" aria-label="Increase text size">A+</button>
        <button class="control-btn" @click="adjustScale(-0.05)" title="Decrease text size" aria-label="Decrease text size">A-</button>
      </div>
    </header>
    <main class="content">
      <RouterView />
    </main>
  </div>
</template>

<style>
:host, .layout { min-height: 100vh; display: grid; grid-template-rows: auto 1fr; background: var(--color-background); color: var(--color-text); }
.navbar { display:flex; align-items:center; gap: 1rem; padding: .75rem 1rem; border-bottom: 1px solid var(--color-border); background: linear-gradient(180deg, var(--color-background-soft), var(--color-background-mute)); position: sticky; top: 0; z-index: 10; }
.brand { margin: 0; font-size: 1.1rem; letter-spacing: 1px; color: var(--color-heading); }
.brand .brand-link { text-decoration: none; border: none; padding: 0; color: var(--color-heading); }
.brand .brand-link.active { background: transparent; border-color: transparent; color: var(--color-heading); }
.controls { display: flex; gap: .5rem; margin-left: auto; }
.control-btn { padding: .35rem .6rem; border: 1px solid var(--color-border); background: transparent; color: var(--color-text); border-radius: 6px; cursor: pointer; }
.control-btn:hover { border-color: var(--color-border-hover); }
.tabs { display:flex; gap:.5rem; }
.tab { padding:.35rem .6rem; border:1px solid var(--color-border); background: transparent; color: var(--color-text); border-radius: 999px; cursor:pointer; }
.tab.active { background: color-mix(in oklab, var(--color-accent) 12%, transparent); border-color: var(--color-accent); color: var(--color-heading); }
.content { padding: 1rem; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; align-content: start; }
.grid.single { grid-template-columns: 1fr; }
.panel { background: var(--color-background-soft); border: 1px solid var(--color-border); border-radius: 10px; padding: .5rem; box-shadow: 0 2px 8px rgba(0,0,0,.15); }
.panel.wide { grid-column: 1/-1; }

/* The Bat-signal accent on focus for accessibility */
:deep(button:focus), :deep(input:focus), :deep(select:focus), :deep(textarea:focus) {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

/* Manual dark mode override using CSS variables on the layout root */
.dark {
  --color-background: var(--vt-c-black);
  --color-background-soft: var(--vt-c-black-soft);
  --color-background-mute: var(--vt-c-black-mute);
  --color-border: var(--vt-c-divider-dark-2);
  --color-border-hover: var(--vt-c-divider-dark-1);
  --color-heading: var(--vt-c-text-dark-1);
  --color-text: var(--vt-c-text-dark-2);
  --color-accent: var(--vt-c-accent);
  --color-accent-strong: var(--vt-c-accent-strong);
}

.light {
  --color-background: var(--vt-c-white);
  --color-background-soft: var(--vt-c-white-soft);
  --color-background-mute: var(--vt-c-white-mute);
  --color-border: var(--vt-c-divider-light-2);
  --color-border-hover: var(--vt-c-divider-light-1);
  --color-heading: var(--vt-c-text-light-1);
  --color-text: var(--vt-c-text-light-1);
  --color-accent: var(--vt-c-accent);
  --color-accent-strong: var(--vt-c-accent-strong);
}

@media (max-width: 1024px) { .layout { grid-template-columns: 1fr } .grid { grid-template-columns: 1fr } }
</style>
