<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { getCategory } from '@/data/categories'
import PendingPlaceholder from './PendingPlaceholder.vue'

const props = defineProps({
  prompt: { type: Object, required: true },
})

const cat = computed(() => getCategory(props.prompt.category))
const isGenerated = computed(() => props.prompt.status === 'generated' && props.prompt.imageUrl)
const isFailed = computed(() => props.prompt.status === 'failed')

// 給 <img> intrinsic 尺寸提示，避免瀑布流計算高度時抓不到比例
const intrinsic = computed(() => {
  if (props.prompt.size === 'portrait') return { w: 1024, h: 1536 }
  if (props.prompt.size === 'landscape') return { w: 1536, h: 1024 }
  return { w: 1024, h: 1024 }
})
</script>

<template>
  <RouterLink
    :to="{ name: 'detail', params: { id: prompt.id } }"
    class="group relative block overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 ring-0 hover:ring-2 hover:ring-accent/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
  >
    <div class="relative">
      <!-- 有真圖：讓圖片自然伸縮，瀑布流會吃到原始比例 -->
      <img
        v-if="isGenerated"
        :src="prompt.imageUrl"
        :alt="prompt.title"
        :width="intrinsic.w"
        :height="intrinsic.h"
        loading="lazy"
        class="block w-full h-auto transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <!-- 沒真圖：用 placeholder + 該 size 的 aspect-ratio 撐高度 -->
      <PendingPlaceholder
        v-else
        :category="prompt.category"
        :size="prompt.size"
        :label="isFailed ? 'Generation failed' : 'Pending generation'"
      />

      <span
        :class="[
          'absolute top-2.5 left-2.5 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full backdrop-blur',
          cat.badge,
        ]"
      >
        <component :is="cat.icon" class="w-3 h-3" />
        {{ cat.nameZh }}
      </span>
      <span
        v-if="isFailed"
        class="absolute top-2.5 right-2.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-500/30 dark:text-red-200"
        >失敗</span
      >
      <span
        v-else-if="!isGenerated"
        class="absolute top-2.5 right-2.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-900/70 text-white dark:bg-white/20 backdrop-blur"
        >待生成</span
      >
    </div>
    <div class="px-3.5 py-3">
      <h3 class="font-semibold text-sm text-slate-900 dark:text-slate-100 line-clamp-1">{{ prompt.title }}</h3>
      <p class="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">{{ prompt.prompt }}</p>
    </div>
  </RouterLink>
</template>
