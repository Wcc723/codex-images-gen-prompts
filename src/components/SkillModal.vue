<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { X, Terminal, Package, Copy, Check, ExternalLink, Download } from '@lucide/vue'
import { useSkillModal } from '@/composables/useSkillModal'
import skillContent from '@/data/skill-content.md?raw'

const { isOpen, tab, close } = useSkillModal()

const copiedKey = ref(null)
let copyTimer = null

const onCopy = async (text, key) => {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  copiedKey.value = key
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => (copiedKey.value = null), 2000)
}

const cliOneliner = `codex exec --enable image_generation -s workspace-write --skip-git-repo-check \\
  '$imagegen <貼上你要的 prompt>'`

const cliExample = `codex exec --enable image_generation -s workspace-write --skip-git-repo-check \\
  '$imagegen Studio Ghibli anime illustration, young person in serene bamboo forest, hand-drawn watercolor textures, soft pastel palette, Miyazaki composition'`

const skillInstallCmd = `# 1. 建立 skill 資料夾
mkdir -p ~/.claude/skills/codex-cli-image

# 2. 把右側完整 SKILL.md 內容寫進去
$EDITOR ~/.claude/skills/codex-cli-image/SKILL.md
# (或下載這份檔案後 cp 過去)

# 3. 確認 codex CLI 已安裝且登入
codex --version   # 應 ≥ 0.130

# 4. 之後在 Claude Code 任一視窗講「用 codex 生圖」就會 trigger 這個 skill`

const downloadSkill = () => {
  const blob = new Blob([skillContent], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'codex-cli-image.SKILL.md'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const onKey = (e) => {
  if (!isOpen.value) return
  if (e.key === 'Escape') close()
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

watch(isOpen, (v) => {
  if (typeof document === 'undefined') return
  document.body.style.overflow = v ? 'hidden' : ''
})
</script>

<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 modal-fade"
    @click.self="close"
  >
      <!-- backdrop -->
      <div class="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" @click="close"></div>

      <!-- panel -->
      <div
        class="relative w-full sm:max-w-3xl max-h-[92vh] bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
      >
        <!-- header -->
        <div class="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div class="flex items-center gap-3 min-w-0">
            <span class="inline-flex w-9 h-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-rose-500 text-white">
              <Terminal class="w-4 h-4" />
            </span>
            <div class="leading-tight min-w-0">
              <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">想自己跑出這些圖？</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">用 OpenAI Codex CLI 的 image_generation feature</p>
            </div>
          </div>
          <button
            type="button"
            @click="close"
            class="shrink-0 p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition"
            title="關閉 (Esc)"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- tabs -->
        <div class="flex items-center gap-1 px-3 sm:px-4 pt-3 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            @click="tab = 'cli'"
            :class="[
              'inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-t-lg border-b-2 transition',
              tab === 'cli'
                ? 'border-accent text-slate-900 dark:text-slate-100'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200',
            ]"
          >
            <Terminal class="w-3.5 h-3.5" />
            直接呼叫 codex CLI
          </button>
          <button
            type="button"
            @click="tab = 'skill'"
            :class="[
              'inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-t-lg border-b-2 transition',
              tab === 'skill'
                ? 'border-accent text-slate-900 dark:text-slate-100'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200',
            ]"
          >
            <Package class="w-3.5 h-3.5" />
            完整 skill 帶走
          </button>
        </div>

        <!-- body -->
        <div class="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
          <!-- ============ TAB: cli ============ -->
          <div v-if="tab === 'cli'" class="space-y-5">
            <div>
              <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100">適合：偶爾跑一張試試</h3>
              <p class="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                直接在 shell 呼叫 codex CLI、不需要安裝 skill。每張產出在
                <code class="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-mono">~/.codex/generated_images/&lt;uuid&gt;/ig_*.png</code>
              </p>
            </div>

            <!-- prerequisites -->
            <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950/40">
              <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">前置</h4>
              <ul class="text-sm text-slate-700 dark:text-slate-300 space-y-1.5">
                <li class="flex gap-2">
                  <span class="text-accent">·</span>
                  裝
                  <a href="https://github.com/openai/codex" target="_blank" rel="noopener" class="text-accent hover:underline inline-flex items-center gap-0.5">
                    codex CLI <ExternalLink class="w-3 h-3" />
                  </a>
                  （≥ 0.130）並 <code class="px-1 py-0.5 rounded bg-white dark:bg-slate-800 text-[11px] font-mono">codex login</code>
                </li>
                <li class="flex gap-2">
                  <span class="text-accent">·</span>
                  確認 <code class="px-1 py-0.5 rounded bg-white dark:bg-slate-800 text-[11px] font-mono">codex --version</code> 跑得出版號
                </li>
              </ul>
            </div>

            <!-- template -->
            <div>
              <div class="flex items-center justify-between mb-2">
                <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">指令模板</h4>
                <button
                  type="button"
                  @click="onCopy(cliOneliner, 'tpl')"
                  :class="[
                    'inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-md transition',
                    copiedKey === 'tpl'
                      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
                  ]"
                >
                  <component :is="copiedKey === 'tpl' ? Check : Copy" class="w-3 h-3" />
                  {{ copiedKey === 'tpl' ? '已複製' : '複製' }}
                </button>
              </div>
              <pre class="m-0 p-3.5 rounded-xl bg-slate-900 dark:bg-slate-950 text-slate-100 text-xs leading-relaxed font-mono overflow-x-auto"><code>{{ cliOneliner }}</code></pre>
              <p class="mt-2 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                關鍵：prompt 前必須加 <code class="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">$imagegen</code> 前綴，沒它 codex 不會呼叫 image_generation tool。記得用單引號避免 shell 把它當變數展開。
              </p>
            </div>

            <!-- real example -->
            <div>
              <div class="flex items-center justify-between mb-2">
                <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">實際例（Ghibli 風格）</h4>
                <button
                  type="button"
                  @click="onCopy(cliExample, 'ex')"
                  :class="[
                    'inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-md transition',
                    copiedKey === 'ex'
                      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
                  ]"
                >
                  <component :is="copiedKey === 'ex' ? Check : Copy" class="w-3 h-3" />
                  {{ copiedKey === 'ex' ? '已複製' : '複製' }}
                </button>
              </div>
              <pre class="m-0 p-3.5 rounded-xl bg-slate-900 dark:bg-slate-950 text-slate-100 text-xs leading-relaxed font-mono overflow-x-auto"><code>{{ cliExample }}</code></pre>
              <p class="mt-2 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                跑完約 1 分鐘。產出在 <code class="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">~/.codex/generated_images/&lt;新建 uuid&gt;/ig_*.png</code>，自己 <code class="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">cp</code> 出來即可。
              </p>
            </div>

            <!-- tips -->
            <div class="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <p class="font-semibold mb-1">小提示</p>
              <p>本頁每張卡片下方都有「複製 Prompt」按鈕，直接複製貼到 <code class="px-1 py-0.5 rounded bg-amber-100/60 dark:bg-amber-500/20 font-mono">'$imagegen ...'</code> 後面即可。</p>
            </div>
          </div>

          <!-- ============ TAB: skill ============ -->
          <div v-else class="space-y-5">
            <div>
              <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100">適合：要批次跑、常態使用</h3>
              <p class="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                把這份 SKILL.md 放到 <code class="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">~/.claude/skills/codex-cli-image/SKILL.md</code>，之後在 Claude Code 講「用 codex 生圖」就會自動觸發、給你完整指引。內含批次 Node helper（避開 SIGPIPE 雷點）、quota 偵測、chroma-key 去背等。
              </p>
            </div>

            <!-- install steps -->
            <div>
              <div class="flex items-center justify-between mb-2">
                <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">安裝步驟</h4>
                <button
                  type="button"
                  @click="onCopy(skillInstallCmd, 'install')"
                  :class="[
                    'inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-md transition',
                    copiedKey === 'install'
                      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
                  ]"
                >
                  <component :is="copiedKey === 'install' ? Check : Copy" class="w-3 h-3" />
                  {{ copiedKey === 'install' ? '已複製' : '複製' }}
                </button>
              </div>
              <pre class="m-0 p-3.5 rounded-xl bg-slate-900 dark:bg-slate-950 text-slate-100 text-xs leading-relaxed font-mono overflow-x-auto"><code>{{ skillInstallCmd }}</code></pre>
            </div>

            <!-- skill content -->
            <div>
              <div class="flex items-center justify-between mb-2 gap-2 flex-wrap">
                <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  完整 SKILL.md（{{ skillContent.length }} 字）
                </h4>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    @click="downloadSkill"
                    class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    <Download class="w-3 h-3" />
                    下載 .md
                  </button>
                  <button
                    type="button"
                    @click="onCopy(skillContent, 'skill')"
                    :class="[
                      'inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-md transition',
                      copiedKey === 'skill'
                        ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
                    ]"
                  >
                    <component :is="copiedKey === 'skill' ? Check : Copy" class="w-3 h-3" />
                    {{ copiedKey === 'skill' ? '已複製全部' : '複製全部' }}
                  </button>
                </div>
              </div>
              <pre class="m-0 p-3.5 rounded-xl bg-slate-900 dark:bg-slate-950 text-slate-100 text-xs leading-relaxed font-mono overflow-y-auto overflow-x-auto max-h-96 whitespace-pre"><code>{{ skillContent }}</code></pre>
            </div>

            <!-- features -->
            <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed space-y-1.5">
              <p class="font-semibold text-slate-800 dark:text-slate-200">這份 skill 包含什麼</p>
              <ul class="space-y-1 pl-1">
                <li class="flex gap-2"><span class="text-accent">·</span>「找最新產出 PNG」的正確做法（mtime-based，避開 <code class="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">ls | head</code> SIGPIPE 雷）</li>
                <li class="flex gap-2"><span class="text-accent">·</span>批次 Node helper 完整範例（含 quota 偵測、進度寫回）</li>
                <li class="flex gap-2"><span class="text-accent">·</span>chroma-key 透明背景 prompt 規範 + 去背 helper 用法</li>
                <li class="flex gap-2"><span class="text-accent">·</span>10 條實戰雷點清單</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
</template>

<style>
.modal-fade {
  animation: modal-fade-in 0.18s ease;
}
@keyframes modal-fade-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
