<script setup>
import { categories } from '@/data/categories'

const props = defineProps({
  modelValue: { type: String, required: true },
  counts: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['update:modelValue'])

const select = (id) => emit('update:modelValue', id)
</script>

<template>
  <div class="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-thin">
    <div class="flex gap-2 min-w-max py-1">
      <button
        v-for="cat in categories"
        :key="cat.id"
        type="button"
        @click="select(cat.id)"
        :class="[
          'inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-1.5 rounded-full text-sm font-medium border transition-all',
          modelValue === cat.id
            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-transparent shadow-sm'
            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800',
        ]"
      >
        <component :is="cat.icon" class="w-4 h-4" />
        <span>{{ cat.nameZh }}</span>
        <span
          v-if="counts[cat.id]"
          :class="[
            'text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
            modelValue === cat.id
              ? 'bg-white/20 dark:bg-slate-900/20'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
          ]"
        >
          {{ counts[cat.id] }}
        </span>
      </button>
    </div>
  </div>
</template>
