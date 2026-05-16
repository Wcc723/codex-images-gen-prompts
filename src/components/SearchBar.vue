<script setup>
import { ref, watch } from 'vue'
import { Search, X } from '@lucide/vue'
import { useDebounceFn } from '@vueuse/core'

const props = defineProps({
  modelValue: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])

const local = ref(props.modelValue)

const flush = useDebounceFn((val) => emit('update:modelValue', val), 200)
watch(local, flush)
watch(() => props.modelValue, (v) => { if (v !== local.value) local.value = v })

const clear = () => {
  local.value = ''
  emit('update:modelValue', '')
}
</script>

<template>
  <div class="relative w-full sm:max-w-sm">
    <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
    <input
      v-model="local"
      type="search"
      placeholder="搜尋 prompt 標題或關鍵字…"
      class="w-full pl-9 pr-9 py-2 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition"
    />
    <button
      v-if="local"
      type="button"
      @click="clear"
      title="清除"
      class="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
    >
      <X class="w-3.5 h-3.5" />
    </button>
  </div>
</template>
