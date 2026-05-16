<script setup>
import { computed } from 'vue'
import { Sun, Moon, Sparkles } from '@lucide/vue'
import { useTheme } from '@/composables/useTheme'

const { theme, cycle } = useTheme()

const label = computed(() => {
  if (theme.value === 'light') return '淺色'
  if (theme.value === 'dark') return '深色'
  return '跟隨系統'
})

const icon = computed(() => {
  if (theme.value === 'light') return Sun
  if (theme.value === 'dark') return Moon
  return Sparkles
})
</script>

<template>
  <button
    type="button"
    @click="cycle"
    :title="`目前主題：${label}（點擊切換）`"
    class="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
  >
    <component :is="icon" class="w-4 h-4" />
    <span class="hidden sm:inline">{{ label }}</span>
  </button>
</template>
