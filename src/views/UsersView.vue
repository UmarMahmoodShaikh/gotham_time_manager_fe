<script setup lang="ts">
import UsersTable from '@/components/UsersTable.vue'
</script>

<template>
  <section class="grid single">
    <div class="panel wide"><UsersTable /></div>
    <p class="hint">Click "Open" on any row to view and edit that user, with their clocking and charts.</p>
  </section>
</template>
