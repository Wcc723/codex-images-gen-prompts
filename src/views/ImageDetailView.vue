<script setup>
import { computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronLeft, ChevronRight, ArrowLeft } from '@lucide/vue'
import { getPromptById, getNeighborPrompts } from '@/data/prompts'
import { getCategory } from '@/data/categories'
import PendingPlaceholder from '@/components/PendingPlaceholder.vue'
import PromptCopyButton from '@/components/PromptCopyButton.vue'

const props = defineProps({ id: { type: String, required: true } })
const router = useRouter()

const prompt = computed(() => getPromptById(props.id))
const cat = computed(() => prompt.value ? getCategory(prompt.value.category) : null)
const neighbors = computed(() => getNeighborPrompts(props.id))
const isGenerated = computed(() => prompt.value?.status === 'generated' && prompt.value?.imageUrl)
const isFailed = computed(() => prompt.value?.status === 'failed')

const aspectClass = computed(() => {
  if (!prompt.value) return 'aspect-square'
  if (prompt.value.size === 'portrait') return 'aspect-[3/4]'
  if (prompt.value.size === 'landscape') return 'aspect-[4/3]'
  return 'aspect-square'
})

const goTo = (p) => p && router.push({ name: 'detail', params: { id: p.id } })
const goBack = () => router.push({ name: 'gallery' })

const onKey = (e) => {
  if (e.key === 'Escape') goBack()
  if (e.key === 'ArrowLeft') goTo(neighbors.value.prev)
  if (e.key === 'ArrowRight') goTo(neighbors.value.next)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

const formatDate = (iso) => {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString('zh-Hant', { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return iso
  }
}
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
    <button
      type="button"
      @click="goBack"
      class="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 mb-5"
    >
      <ArrowLeft class="w-4 h-4" />
      回畫廊
    </button>

    <div v-if="!prompt" class="py-20 text-center">
      <p class="text-lg font-semibold text-slate-700 dark:text-slate-200">找不到此 prompt</p>
      <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">ID: {{ id }}</p>
      <button
        type="button"
        @click="goBack"
        class="mt-5 inline-flex items-center text-xs font-medium px-4 py-2 rounded-full bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90"
      >
        回到畫廊
      </button>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-10">
      <!-- Image -->
      <div class="lg:col-span-3">
        <div class="relative">
          <div v-if="isGenerated" :class="['relative w-full overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800', aspectClass]">
            <img
              :src="prompt.imageUrl"
              :alt="prompt.title"
              class="w-full h-full object-contain bg-slate-900"
            />
          </div>
          <PendingPlaceholder
            v-else
            :category="prompt.category"
            :size="prompt.size"
            :label="isFailed ? 'Generation failed' : 'Pending generation'"
          />
        </div>
      </div>

      <!-- Meta -->
      <div class="lg:col-span-2 flex flex-col gap-5">
        <div>
          <span
            :class="['inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full', cat.badge]"
          >
            <component :is="cat.icon" class="w-3 h-3" />
            {{ cat.nameZh }}
          </span>
          <h1 class="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {{ prompt.title }}
          </h1>
          <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span><strong class="text-slate-700 dark:text-slate-200">ID</strong> · {{ prompt.id }}</span>
            <span><strong class="text-slate-700 dark:text-slate-200">尺寸</strong> · {{ prompt.size }}</span>
            <span v-if="prompt.generatedAt"><strong class="text-slate-700 dark:text-slate-200">生成</strong> · {{ formatDate(prompt.generatedAt) }}</span>
            <span><strong class="text-slate-700 dark:text-slate-200">狀態</strong> · {{ prompt.status }}</span>
          </div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-2">
            <h2 class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Prompt</h2>
            <PromptCopyButton :text="prompt.prompt" />
          </div>
          <pre class="whitespace-pre-wrap break-words font-mono text-sm text-slate-700 dark:text-slate-200 leading-relaxed p-4 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">{{ prompt.prompt }}</pre>
        </div>

        <div v-if="prompt.errorMessage" class="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-200">
          <strong class="block mb-1">錯誤訊息</strong>
          <pre class="whitespace-pre-wrap break-words">{{ prompt.errorMessage }}</pre>
        </div>

        <!-- Nav -->
        <div class="mt-auto flex items-center gap-2">
          <button
            type="button"
            @click="goTo(neighbors.prev)"
            class="flex-1 inline-flex items-center justify-center gap-1.5 text-sm font-medium px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="上一張 (←)"
          >
            <ChevronLeft class="w-4 h-4" />
            <span class="truncate">{{ neighbors.prev?.title || '上一張' }}</span>
          </button>
          <button
            type="button"
            @click="goTo(neighbors.next)"
            class="flex-1 inline-flex items-center justify-center gap-1.5 text-sm font-medium px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="下一張 (→)"
          >
            <span class="truncate">{{ neighbors.next?.title || '下一張' }}</span>
            <ChevronRight class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
