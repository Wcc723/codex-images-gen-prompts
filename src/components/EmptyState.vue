<script setup>
import { Search } from '@lucide/vue'

defineProps({
  message: { type: String, default: '找不到符合的 prompt' },
  hint: { type: String, default: '試試其他類別或搜尋關鍵字' },
})
defineEmits(['reset'])
</script>

<template>
  <div class="flex flex-col items-center justify-center py-20 text-center">
    <div class="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
      <Search class="w-7 h-7 text-slate-400" />
    </div>
    <p class="text-base font-semibold text-slate-700 dark:text-slate-200">{{ message }}</p>
    <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">{{ hint }}</p>
    <button
      type="button"
      @click="$emit('reset')"
      class="mt-5 inline-flex items-center text-xs font-medium px-4 py-2 rounded-full bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition"
    >
      清除篩選
    </button>
  </div>
</template>
