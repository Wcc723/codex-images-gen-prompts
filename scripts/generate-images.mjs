#!/usr/bin/env node
/**
 * generate-images.mjs — 批次呼叫 Codex CLI 的 image_generation skill
 *
 * 用法：
 *   node scripts/generate-images.mjs [--limit N] [--category id] [--retry-failed] [--dry-run]
 *
 * 行為：
 *   1. 讀取 scripts/prompts-source.json，挑出 status=pending（或 --retry-failed 時挑非 generated）的 prompts。
 *   2. 套用 --category 與 --limit 過濾。
 *   3. 逐張呼叫 ~/.claude/skills/codex-cli-image/scripts/gen-image.sh，產出到 public/images/<id>.png。
 *   4. 每張完成立即把結果寫回 JSON（中斷不丟進度）。
 *   5. 一旦偵測到 Codex 額度錯誤字串，就 break 整批並印出剩餘 pending 數量。
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')
const JSON_PATH = path.join(PROJECT_ROOT, 'scripts', 'prompts-source.json')
const IMAGES_DIR = path.join(PROJECT_ROOT, 'public', 'images')
const CODEX_GENERATED_DIR = path.join(os.homedir(), '.codex', 'generated_images')

const QUOTA_REGEX = /rate[ -]?limit|insufficient[_ -]?(quota|credit)|usage[ -]?limit|too many requests|\b(HTTP|status)[^\d]{0,5}429\b|out of credits|billing.*not active|quota.*(exceeded|exhausted)/i

const IMAGEGEN_PREFIX = '$imagegen '
const PER_IMAGE_TIMEOUT_MS = 5 * 60 * 1000

// ---------------- CLI args ----------------

function parseArgs(argv) {
  const args = { limit: Infinity, category: null, ids: null, retryFailed: false, dryRun: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--limit') args.limit = Number(argv[++i]) || Infinity
    else if (a === '--category') args.category = argv[++i]
    else if (a === '--ids') args.ids = (argv[++i] || '').split(',').map((s) => s.trim()).filter(Boolean)
    else if (a === '--retry-failed') args.retryFailed = true
    else if (a === '--dry-run') args.dryRun = true
    else if (a === '-h' || a === '--help') {
      printHelp()
      process.exit(0)
    } else {
      console.error(`Unknown argument: ${a}`)
      printHelp()
      process.exit(1)
    }
  }
  return args
}

function printHelp() {
  console.log(`Usage: node scripts/generate-images.mjs [options]

Options:
  --limit N         只處理前 N 張（預設無上限）
  --category id     只跑指定 category（portrait/anime/meme/figure/art/scene/remix）
  --ids a,b,c       只跑指定 id 的 prompt（逗號分隔，會略過已 generated 的）
  --retry-failed    包含 status=failed 的也重跑
  --dry-run         只列出會跑哪些 prompt，不實際呼叫 codex
  -h, --help        顯示此訊息`)
}

// ---------------- helpers ----------------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function readPrompts() {
  const raw = await fs.readFile(JSON_PATH, 'utf-8')
  return JSON.parse(raw)
}

async function writePrompts(prompts) {
  await fs.writeFile(JSON_PATH, JSON.stringify(prompts, null, 2) + '\n', 'utf-8')
}

async function tail(file, bytes = 4096) {
  try {
    const stat = await fs.stat(file)
    const len = Math.min(stat.size, bytes)
    const fh = await fs.open(file, 'r')
    const buf = Buffer.alloc(len)
    await fh.read(buf, 0, len, Math.max(0, stat.size - len))
    await fh.close()
    return buf.toString('utf-8')
  } catch {
    return ''
  }
}

function spawnAsync(cmd, args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...options })
    const stdoutChunks = []
    const stderrChunks = []
    child.stdout?.on('data', (d) => stdoutChunks.push(d))
    child.stderr?.on('data', (d) => stderrChunks.push(d))
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      resolve({
        code: -1,
        stdout: Buffer.concat(stdoutChunks).toString(),
        stderr: Buffer.concat(stderrChunks).toString() + '\n[timeout]',
        timeout: true,
      })
    }, PER_IMAGE_TIMEOUT_MS)
    child.on('close', (code) => {
      clearTimeout(timer)
      resolve({
        code,
        stdout: Buffer.concat(stdoutChunks).toString(),
        stderr: Buffer.concat(stderrChunks).toString(),
        timeout: false,
      })
    })
    child.on('error', (err) => {
      clearTimeout(timer)
      resolve({ code: -1, stdout: '', stderr: String(err), timeout: false })
    })
  })
}

async function findLatestPngSince(startMs) {
  let dirs = []
  try {
    dirs = await fs.readdir(CODEX_GENERATED_DIR)
  } catch {
    return null
  }
  let best = null
  for (const d of dirs) {
    const dirPath = path.join(CODEX_GENERATED_DIR, d)
    let files
    try {
      files = await fs.readdir(dirPath)
    } catch {
      continue
    }
    for (const f of files) {
      if (!f.startsWith('ig_') || !f.endsWith('.png')) continue
      const full = path.join(dirPath, f)
      try {
        const stat = await fs.stat(full)
        if (stat.mtimeMs >= startMs && (!best || stat.mtimeMs > best.mtimeMs)) {
          best = { path: full, mtimeMs: stat.mtimeMs }
        }
      } catch {}
    }
  }
  return best?.path || null
}

async function runImageGen(prompt, outPath) {
  const fullPrompt = prompt.startsWith('$imagegen') ? prompt : `${IMAGEGEN_PREFIX}${prompt}`
  const startMs = Date.now() - 1000

  const result = await spawnAsync(
    'codex',
    ['exec', '--enable', 'image_generation', '-s', 'workspace-write', '--skip-git-repo-check', fullPrompt],
    { cwd: os.tmpdir() }
  )

  if (result.code !== 0) return { ...result, outputCreated: false }

  const newest = await findLatestPngSince(startMs)
  if (!newest) {
    return { ...result, code: 1, stderr: result.stderr + '\n[no new PNG found in generated_images/]', outputCreated: false }
  }

  await fs.mkdir(path.dirname(outPath), { recursive: true })
  await fs.copyFile(newest, outPath)

  return { ...result, outputCreated: true, sourcePath: newest }
}

function isQuotaError(stderr, stdout) {
  return QUOTA_REGEX.test(stderr) || QUOTA_REGEX.test(stdout)
}

function fmtDuration(ms) {
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s}s`
  return `${Math.floor(s / 60)}m${s % 60}s`
}

// ---------------- main ----------------

async function main() {
  const args = parseArgs(process.argv.slice(2))

  await fs.mkdir(IMAGES_DIR, { recursive: true })

  const codexCheck = await spawnAsync('codex', ['--version'])
  if (codexCheck.code !== 0) {
    console.error(`✗ codex CLI 不可用，請先安裝（npm i -g @openai/codex 或 brew install codex）`)
    process.exit(1)
  }

  const all = await readPrompts()
  let queue
  if (args.ids) {
    queue = args.ids
      .map((id) => all.find((p) => p.id === id))
      .filter((p) => p && p.status !== 'generated')
    const missing = args.ids.filter((id) => !all.find((p) => p.id === id))
    if (missing.length) console.warn(`⚠ 找不到這些 id：${missing.join(', ')}`)
  } else {
    const selector = (p) => (args.retryFailed ? p.status !== 'generated' : p.status === 'pending')
    queue = all.filter(selector)
    if (args.category) queue = queue.filter((p) => p.category === args.category)
  }
  queue = queue.slice(0, args.limit)

  if (queue.length === 0) {
    console.log('沒有符合條件的 prompt 需要生成。')
    return
  }

  console.log(`即將處理 ${queue.length} 張：`)
  queue.forEach((p, i) => console.log(`  ${String(i + 1).padStart(2, ' ')}. [${p.category}] ${p.id}  ·  ${p.title}`))

  if (args.dryRun) {
    console.log('\n--dry-run 模式，未實際呼叫 codex。')
    return
  }

  let success = 0
  let failed = 0
  let quotaStopped = false
  const t0 = Date.now()

  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]
    const idx = all.findIndex((x) => x.id === p.id)
    const outPath = path.join(IMAGES_DIR, `${p.id}.png`)
    const tStart = Date.now()

    console.log(`\n[${i + 1}/${queue.length}] ${p.id}  ·  ${p.title}`)
    console.log(`  prompt: ${p.prompt.slice(0, 80)}${p.prompt.length > 80 ? '…' : ''}`)

    const { code, stdout, stderr, timeout, outputCreated } = await runImageGen(p.prompt, outPath)

    if (code === 0 && outputCreated) {
      all[idx] = {
        ...all[idx],
        status: 'generated',
        imageUrl: `/images/${p.id}.png`,
        generatedAt: new Date().toISOString(),
        errorMessage: null,
      }
      await writePrompts(all)
      success++
      console.log(`  ✓ 完成 (${fmtDuration(Date.now() - tStart)})`)
    } else {
      if (isQuotaError(stderr, stdout)) {
        console.log(`  ⚠ 偵測到 Codex 配額/速率錯誤，立即暫停。`)
        all[idx] = {
          ...all[idx],
          status: 'pending',
          errorMessage: 'Codex quota/rate limit hit',
        }
        await writePrompts(all)
        quotaStopped = true
        break
      }
      failed++
      const errSummary = (stderr || stdout || '').trim().split('\n').slice(-5).join(' | ') || (timeout ? 'timeout' : `exit ${code}`)
      all[idx] = {
        ...all[idx],
        status: 'failed',
        errorMessage: errSummary,
        generatedAt: new Date().toISOString(),
      }
      await writePrompts(all)
      console.log(`  ✗ 失敗 (exit ${code}): ${errSummary.slice(0, 200)}`)
    }
  }

  const elapsed = fmtDuration(Date.now() - t0)
  const remainingPending = all.filter((p) => p.status === 'pending').length
  console.log('\n────────── 結果 ──────────')
  console.log(`成功：${success}`)
  console.log(`失敗：${failed}`)
  console.log(`總耗時：${elapsed}`)
  console.log(`剩餘 pending：${remainingPending}`)
  if (quotaStopped) {
    console.log(`\n⚠ Codex 配額用完，已暫停。等額度回復後再執行：`)
    console.log(`   node scripts/generate-images.mjs --limit ${queue.length - success - failed}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
