<script setup>
import { ref } from 'vue'
import { Copy, Check } from '@lucide/vue'

const props = defineProps({
  text: { type: String, required: true },
  label: { type: String, default: '複製 Prompt' },
})

const copied = ref(false)
let timer = null

const onCopy = async () => {
  try {
    await navigator.clipboard.writeText(props.text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = props.text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  copied.value = true
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 2000)
}
</script>

<template>
  <button
    type="button"
    @click="onCopy"
    :class="[
      'inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border transition-colors',
      copied
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-700/50'
        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700',
    ]"
  >
    <component :is="copied ? Check : Copy" class="w-3.5 h-3.5" />
    <span>{{ copied ? '已複製！' : label }}</span>
  </button>
</template>
