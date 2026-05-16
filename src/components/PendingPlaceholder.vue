<script setup>
import { computed } from 'vue'
import { getCategory } from '@/data/categories'

const props = defineProps({
  category: { type: String, default: 'all' },
  size: { type: String, default: 'square' },
  label: { type: String, default: 'Pending generation' },
})

const cat = computed(() => getCategory(props.category))

const aspectClass = computed(() => {
  if (props.size === 'portrait') return 'aspect-[3/4]'
  if (props.size === 'landscape') return 'aspect-[4/3]'
  return 'aspect-square'
})
</script>

<template>
  <div
    :class="[
      'relative w-full overflow-hidden rounded-xl bg-gradient-to-br',
      aspectClass,
      cat.gradient,
    ]"
  >
    <div class="absolute inset-0 bg-grid"></div>
    <div class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-700/80 dark:text-slate-100/80">
      <div class="w-14 h-14 rounded-full bg-white/40 dark:bg-slate-900/30 backdrop-blur-sm flex items-center justify-center shadow-sm">
        <component :is="cat.icon" class="w-7 h-7" />
      </div>
      <div class="text-[11px] tracking-wider uppercase font-semibold opacity-80">
        {{ label }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.bg-grid {
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.18) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.18) 1px, transparent 1px);
  background-size: 24px 24px;
  mask-image: radial-gradient(circle at center, black 30%, transparent 75%);
}
</style>
