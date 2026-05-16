<script setup>
import { RouterLink } from 'vue-router'
import { Sparkles, Terminal } from '@lucide/vue'
import ThemeToggle from './ThemeToggle.vue'
import { useSkillModal } from '@/composables/useSkillModal'

const { open } = useSkillModal()
</script>

<template>
  <header class="sticky top-0 z-30 backdrop-blur bg-white/80 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
      <RouterLink to="/" class="flex items-center gap-2 group">
        <span class="inline-flex w-9 h-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-rose-500 text-white shadow-sm group-hover:scale-105 transition-transform">
          <Sparkles class="w-5 h-5" />
        </span>
        <div class="leading-tight">
          <div class="font-semibold text-slate-900 dark:text-slate-100">Codex Image Gallery</div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 -mt-0.5">由 OpenAI Codex CLI 生成的 AI 圖庫</div>
        </div>
      </RouterLink>
      <div class="flex items-center gap-2">
        <a
          href="https://github.com/openai/codex"
          target="_blank"
          rel="noopener"
          class="hidden md:inline-flex items-center text-xs font-medium px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          About Codex
        </a>
        <button
          type="button"
          @click="open('cli')"
          class="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-accent/10 dark:bg-accent/20 text-accent border border-accent/30 hover:bg-accent/20 dark:hover:bg-accent/30 transition-colors"
        >
          <Terminal class="w-3.5 h-3.5" />
          <span class="hidden sm:inline">自己也來跑一張</span>
          <span class="sm:hidden">跑一張</span>
        </button>
        <ThemeToggle />
      </div>
    </div>
  </header>
</template>
