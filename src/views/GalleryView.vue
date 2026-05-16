<script setup>
import { computed } from 'vue'
import { Terminal, ArrowRight } from '@lucide/vue'
import CategoryTabs from '@/components/CategoryTabs.vue'
import SearchBar from '@/components/SearchBar.vue'
import PromptCard from '@/components/PromptCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useFilters } from '@/composables/useFilters'
import { useSkillModal } from '@/composables/useSkillModal'
import { prompts } from '@/data/prompts'

const { selectedCategory, searchQuery, filteredPrompts, categoryCounts, resetFilters } = useFilters()
const { open: openSkill } = useSkillModal()

const stats = computed(() => {
  const total = prompts.length
  const generated = prompts.filter((p) => p.status === 'generated').length
  const failed = prompts.filter((p) => p.status === 'failed').length
  return { total, generated, failed, pending: total - generated - failed }
})
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
    <!-- Hero -->
    <section class="mb-8">
      <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
        Codex Image Gallery
      </h1>
      <p class="mt-3 text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
        用 OpenAI Codex CLI 內建的 <code class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs">image_generation</code> 跑出來的 AI 圖片合集。
        蒐集了 {{ stats.total }} 個熱門 prompt 範例，涵蓋人像、動畫、迷因、公仔、藝術、場景、改造、日系動漫、美系卡通等類別。
      </p>
      <div class="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span class="inline-flex items-center gap-1.5">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          已生成 <strong class="text-slate-700 dark:text-slate-200">{{ stats.generated }}</strong>
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
          待生成 <strong class="text-slate-700 dark:text-slate-200">{{ stats.pending }}</strong>
        </span>
        <span v-if="stats.failed" class="inline-flex items-center gap-1.5">
          <span class="w-1.5 h-1.5 rounded-full bg-red-500"></span>
          失敗 <strong class="text-slate-700 dark:text-slate-200">{{ stats.failed }}</strong>
        </span>
        <button
          type="button"
          @click="openSkill('cli')"
          class="ml-auto inline-flex items-center gap-1 text-accent hover:underline font-medium"
        >
          <Terminal class="w-3.5 h-3.5" />
          想自己跑一張？看怎麼用
          <ArrowRight class="w-3 h-3" />
        </button>
      </div>
    </section>

    <!-- Controls -->
    <section class="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <CategoryTabs v-model="selectedCategory" :counts="categoryCounts" class="flex-1 min-w-0" />
      <SearchBar v-model="searchQuery" />
    </section>

    <!-- Masonry -->
    <section v-if="filteredPrompts.length">
      <div class="masonry">
        <PromptCard v-for="p in filteredPrompts" :key="p.id" :prompt="p" class="masonry-item" />
      </div>
    </section>
    <EmptyState v-else @reset="resetFilters" />
  </div>
</template>

<style scoped>
.masonry {
  column-count: 1;
  column-gap: 1rem;
}
@media (min-width: 640px) {
  .masonry { column-count: 2; }
}
@media (min-width: 1024px) {
  .masonry { column-count: 3; column-gap: 1.25rem; }
}
@media (min-width: 1280px) {
  .masonry { column-count: 4; column-gap: 1.25rem; }
}
.masonry-item {
  break-inside: avoid;
  margin-bottom: 1rem;
  display: block;
}
@media (min-width: 1024px) {
  .masonry-item { margin-bottom: 1.25rem; }
}
</style>
