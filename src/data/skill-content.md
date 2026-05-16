---
name: codex-cli-image
description: 用 OpenAI Codex CLI 的 image_generation feature 產出 PNG 圖片。Trigger 任何「用 codex 生圖」「給我 codex 產一張 image」「用 imagegen」「產 transparent PNG」「批次跑多張 codex 圖」等需求。產出在 `$HOME/.codex/generated_images/<uuid>/ig_<hash>.png`（1024×1024）。**不限定 pixel art**：photorealistic / illustration / sprite 都行。包含批次生圖的 Node helper 範例、SIGPIPE 雷點、chroma-key 去背與縮放指引。
---

# Codex CLI Image Gen

直接用 `codex exec --enable image_generation` 產 PNG。底層走 codex 內建 path，不需 `OPENAI_API_KEY`。輸出固定 1024×1024（含必要時延伸成 1024×1536 / 1536×1024 由 codex 自行判斷）。

## 適用情境

- 需要 codex 直接產 PNG（photo / illustration / pixel art / mockup 都行）
- 需要透明背景（chroma-key + 本地去背）
- 需要縮到特定 size（macOS sips / ImageMagick / PIL）
- 一次多張批次（建議用 Node 自己管，**不要用 bash `ls -t | head -1` 抓最新檔，會 SIGPIPE**，見[雷點 1](#雷點)）

## 不適用 / 該換工具

- 需要極致控制 size + quality + masks → 用 codex CLI fallback（`scripts/image_gen.py` + OPENAI_API_KEY）
- 風格非常複雜需多輪迭代 → 直接互動 `codex` 而非 `codex exec`
- 純 vector / SVG → 不該用 raster image gen

## 必要工具

| 工具 | 用途 | 確認 |
|---|---|---|
| `codex` CLI | 圖像生成 | `codex --version` 應 ≥ 0.130 |
| `python3` + Pillow | 跑去背 / nearest-neighbor 縮放 | `python3 -c "import PIL; print(PIL.__version__)"` |
| `sips` (macOS) 或 `magick` | 縮放（lanczos / bicubic） | `sips --version` 或 `magick --version` |
| `$HOME/.codex/skills/.system/imagegen/scripts/remove_chroma_key.py` | codex 內建去背 helper | `ls "$HOME/.codex/skills/.system/imagegen/scripts/"` |

非 macOS：用 ImageMagick `magick convert -filter Point -resize WxH` 取代 sips。

## 核心流程

### Step 1 — 呼叫 codex 生圖

**`$imagegen` prefix 是必要的**。沒有它，codex 會把 prompt 當對話內容，跑完 exit 0 但不會觸發 `image_generation` tool。

```bash
codex exec --enable image_generation -s workspace-write --skip-git-repo-check \
  '$imagegen <PROMPT>'
```

- `-s workspace-write`：sandbox 預設 read-only 寫不了檔，必加
- `--skip-git-repo-check`：避免在非 repo 目錄被擋
- prompt 用單引號避免 shell 把 `$imagegen` 當變數展開

輸出固定在 `$HOME/.codex/generated_images/<新建 uuid>/ig_<hash>.png`。

### Step 2 — 找到剛產出的 PNG

**不要用 `ls -t */ig_*.png | head -1`**：當 `generated_images/` 累積到一定數量（實測 100+ 個 uuid 目錄就會中），這條 pipeline 在 `set -o pipefail` 下會因為 `head` 提早關 pipe 而觸發 SIGPIPE，整支 bash script exit 141。

正確做法：**記錄呼叫前的時間戳，呼叫後找 mtime 比這個時間新的 `ig_*.png`**。Node / Python 範例見[下面的批次 helper](#批次寫法-node-範例)。如果一定要 bash，用 `find` + `-newer` 或 `|| true` 壓掉 pipefail：

```bash
START=$(date +%s)
codex exec --enable image_generation -s workspace-write --skip-git-repo-check '$imagegen ...'
# 找出 mtime >= START 的 PNG
RAW=$(find "$HOME/.codex/generated_images" -name 'ig_*.png' -newermt "@$START" -print -quit 2>/dev/null)
[ -n "$RAW" ] && cp "$RAW" /path/to/out.png
```

### Step 3 — 去背 (chroma-key removal，選用)

只有 prompt 要求 chroma-key 背景時才需要這步。Codex 內建 helper 自動偵測 key color：

```bash
python3 "$HOME/.codex/skills/.system/imagegen/scripts/remove_chroma_key.py" \
  --input raw.png \
  --out cutout.png \
  --auto-key border \
  --soft-matte \
  --despill \
  --transparent-threshold 12 \
  --opaque-threshold 220
```

**還有殘色邊**：加 `--edge-contract 1`
**邊緣鋸齒明顯**：加 `--edge-feather 0.25`（謹慎用，會輕微糊邊）

### Step 4 — 縮到目標 size（選用）

```bash
# macOS sips（lanczos / bicubic — 對 photo 很好，pixel art 會糊）
sips -s format png --resampleHeightWidthMax <max_edge_px> in.png --out out.png

# Pixel art：用本 skill 的 PIL nearest-neighbor helper
python3 ~/.claude/skills/codex-cli-image/scripts/resize-pixel.py in.png out.png <max_edge_px>

# 或 ImageMagick Point filter
magick in.png -filter Point -resize WIDTHxHEIGHT out.png
```

## 批次寫法（Node 範例）

最常見需求：一次跑 N 張 prompt、每張存到本地不同檔名、遇到 Codex 配額耗盡就停。

**關鍵點**：用 mtime 找新檔（不要 `ls -t | head -1`），逐張寫回進度檔（中斷不丟），明確判斷成功標準（exit 0 **且**有新 PNG）。

```js
// scripts/codex-batch.mjs
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { spawn } from 'node:child_process'

const CODEX_DIR = path.join(os.homedir(), '.codex', 'generated_images')
const QUOTA_RE = /rate[ -]?limit|insufficient[_ -]?(quota|credit)|too many requests|\b(HTTP|status)[^\d]{0,5}429\b/i

async function findNewPngSince(startMs) {
  let best = null
  for (const d of await fs.readdir(CODEX_DIR).catch(() => [])) {
    for (const f of await fs.readdir(path.join(CODEX_DIR, d)).catch(() => [])) {
      if (!f.startsWith('ig_') || !f.endsWith('.png')) continue
      const full = path.join(CODEX_DIR, d, f)
      const stat = await fs.stat(full).catch(() => null)
      if (stat && stat.mtimeMs >= startMs && (!best || stat.mtimeMs > best.mtimeMs)) {
        best = { path: full, mtimeMs: stat.mtimeMs }
      }
    }
  }
  return best?.path || null
}

function runCodex(prompt, timeoutMs = 5 * 60 * 1000) {
  return new Promise((resolve) => {
    const child = spawn('codex',
      ['exec', '--enable', 'image_generation', '-s', 'workspace-write',
       '--skip-git-repo-check', `$imagegen ${prompt}`],
      { cwd: os.tmpdir(), stdio: ['ignore', 'pipe', 'pipe'] })
    const out = [], err = []
    child.stdout.on('data', (d) => out.push(d))
    child.stderr.on('data', (d) => err.push(d))
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs)
    child.on('close', (code) => {
      clearTimeout(timer)
      resolve({ code, stdout: Buffer.concat(out).toString(), stderr: Buffer.concat(err).toString() })
    })
  })
}

export async function generateOne(prompt, outPath) {
  const startMs = Date.now() - 1000
  const { code, stdout, stderr } = await runCodex(prompt)
  if (code !== 0) {
    if (QUOTA_RE.test(stderr) || QUOTA_RE.test(stdout)) return { ok: false, reason: 'quota' }
    return { ok: false, reason: `exit ${code}`, stderr }
  }
  const newest = await findNewPngSince(startMs)
  if (!newest) return { ok: false, reason: 'no new PNG (prompt 沒觸發 image_generation? 確認有 $imagegen prefix)' }
  await fs.mkdir(path.dirname(outPath), { recursive: true })
  await fs.copyFile(newest, outPath)
  return { ok: true, source: newest }
}

// usage:
// import { generateOne } from './codex-batch.mjs'
// const r = await generateOne('photorealistic cat portrait', './out.png')
```

完整可用版本：見 `2026-codex-cli-image2-prompt` 專案的 `scripts/generate-images.mjs`（含 `--limit / --category / --ids / --retry-failed / --dry-run` 旗標、配額暫停、進度寫回 JSON）。

## 平行多張

每張 codex exec 大約 1 分鐘。**因為每張 codex 都會在 generated_images/ 建一個獨立 uuid 子目錄**，多張並行也不會搶檔。但若用 mtime 法找新檔，請保證每個 spawn 都有自己的 startMs，並用「該 spawn 啟動後 mtime 最大的那張」匹配，而非全域最新（會搶到別 spawn 的）。最穩做法：等 codex exec 結束後，scan 整個 generated_images/ 找 ctime 在自己 spawn 開始時間之後的所有 PNG，挑唯一一個。

```js
// 並行 3 張
const tasks = prompts.map((p, i) => generateOne(p, `./out-${i}.png`))
const results = await Promise.all(tasks)
```

序列也完全夠用：N 張 × 1 分鐘可接受、實作簡單、不會搶檔。本 skill 預設推薦序列。

## Chroma-key prompt 規範（透明背景）

要產可去背的 PNG，prompt 必含**這幾條**：

```text
背景必須是純 #00ff00 chroma-key 綠色（無漸層、無陰影、無紋理、無反射、無地板透視）
主體周圍留白 50px+（footprint 不貼邊緣）
不要 #00ff00 出現在主體上
crisp 邊緣 / 無 anti-aliasing
```

**Chroma key 顏色選擇**：
| 主體色系 | Key 色 | 反例 |
|---|---|---|
| 一般 / 暖色 | `#00ff00` 綠 | — |
| 綠色主體 | `#ff00ff` 紫 | 別用綠 |
| 紫色主體 | `#00ff00` 綠 | 別用紫 |
| 藍色主體 | `#ff00ff` 紫 | 別用 #0000ff |

## Prompt 通用最佳實踐

1. **`$imagegen` prefix 是必要的** — 沒它 codex 不會呼叫 image_generation tool
2. **明示風格 anchor**：「Studio Ghibli style」「Pixar 3D」「Cyberpunk neon」 — 拉模型到熟風格
3. **限定主體**：「single subject, no other objects」避免 codex 加額外元素
4. **chroma-key 一定要明確**：「flat solid #00ff00 background, no shadow no gradient」
5. **構圖**：「centered, 50px padding around subject」避免主體貼邊
6. **負向約束**：「no watermark, no text, no border」
7. **比例由 codex 自行判斷**：built-in path 不接受 size 參數，prompt 中提到 "portrait" / "landscape" 是 hint 但**不保證** —— 真的需要精準 size 用 CLI fallback path

## Checklist（產出 image 後驗）

- [ ] PNG 檔大小合理（1024×1024 約 1.5–3 MB）
- [ ] 邊緣無 chroma-key 殘色（zoom in 看）
- [ ] 主體 silhouette 清楚不被裁切
- [ ] Size 對齊目標（`sips -g pixelWidth -g pixelHeight out.png`）
- [ ] Alpha channel 存在（chroma-key 場景時，`sips -g hasAlpha out.png` → yes）

## 雷點

1. **`ls -t */ig_*.png | head -1` 會 SIGPIPE** — 當 `~/.codex/generated_images/` 累積 100+ 個 uuid 目錄時，`head` 提早關 pipe + `set -o pipefail` → exit 141，整支 bash script 退出。**改用 mtime-based 搜尋**（Node `fs.stat`、Python `os.path.getmtime`、或 bash `find -newermt`）。
2. **prompt 沒加 `$imagegen` prefix** — codex 把 prompt 當對話內容，跑完 exit 0 但完全沒呼叫 image_generation tool。徵兆：generated_images/ 沒有新 uuid 目錄、tokens used 卻有正常數字。
3. **`-s workspace-write` 必加** — 不然 sandbox readonly 寫不了 cwd
4. **Codex 寫的 PNG 不在 cwd** — 永遠在 `$HOME/.codex/generated_images/<uuid>/`，要找出來 `cp` 走
5. **sips 預設 bicubic 會糊** — pixel art 改用 PIL nearest-neighbor（本 skill 的 `resize-pixel.py`）或 ImageMagick Point filter
6. **Chroma key 衝突** — 主體含 #00ff00 → 改 #ff00ff
7. **Codex 生圖 1–3 min/張** — 序列就好，平行多張省時間但需謹慎 mtime 匹配（見上面[平行多張](#平行多張)）
8. **每張 token 成本高** — 先 1 張 prototype，OK 再批量
9. **比例不可控** — built-in path 固定 1024 邊長，比例由 codex 從 prompt 推斷，不保證
10. **codex log 中含 session id 可能誤觸發 quota 偵測** — UUID 可能含 "429" 字串，quota regex 別用裸 `429`，至少加 word boundary 或要求前綴 `HTTP|status`

## Codex 內建 imagegen skill 完整文件

**強烈建議讀**（codex 自己的 skill 比這個 wrapper 詳細很多）：

- `$HOME/.codex/skills/.system/imagegen/SKILL.md` — 完整規範（built-in vs CLI fallback、edit / generate / batch 模式）
- `$HOME/.codex/skills/.system/imagegen/references/sample-prompts.md` — 11 種 use case 範本（photorealistic、product mockup、UI mockup、infographic、game asset 等）
- `$HOME/.codex/skills/.system/imagegen/references/cli.md` — CLI fallback 用法（gpt-image-2、size 控制、quality）
- `$HOME/.codex/skills/.system/imagegen/references/image-api.md` — API 參數
- `$HOME/.codex/skills/.system/imagegen/scripts/image_gen.py` — CLI fallback 實作
- `$HOME/.codex/skills/.system/imagegen/scripts/remove_chroma_key.py` — 去背 helper（含完整 flag 列表）

## 實戰參考

[`2026-codex-cli-image2-prompt`](file:///Users/casper/Github/2026-codex-cli-image2-prompt/) — 用本 skill 跑了 69 張不同風格 prompt（人像 / 動畫 / 迷因 / 公仔 / 藝術 / 場景 / 改造 / 日系動漫 / 美系卡通），含 Vue3 前端 gallery 與完整批次 script。
