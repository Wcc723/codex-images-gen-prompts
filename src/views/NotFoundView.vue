<script setup>
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="max-w-2xl mx-auto px-6 py-24 text-center">
    <div class="text-7xl font-black bg-gradient-to-br from-accent to-rose-500 bg-clip-text text-transparent">404</div>
    <h1 class="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">頁面找不到</h1>
    <p class="mt-2 text-slate-500 dark:text-slate-400">這條 URL 沒有對應的 prompt 或頁面。</p>
    <RouterLink
      to="/"
      class="mt-6 inline-flex items-center text-sm font-medium px-5 py-2 rounded-full bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90"
    >
      回到畫廊
    </RouterLink>
  </div>
</template>
