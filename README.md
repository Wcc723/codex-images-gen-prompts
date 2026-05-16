# Codex Image Gallery — 100 個 prompt 範例

用 **OpenAI Codex CLI** 的 `image_generation` feature 跑出來的 100 張 AI 圖，分 9 大類別。

> 線上 demo：https://wcc723.github.io/codex-images-gen-prompts/

## 包含內容

- **100 個熱門 prompt**（人像、動畫、日系動漫、美系卡通、迷因、3D 公仔、藝術風格、場景概念、趣味改造）
- **Vue 3 + Vite + Tailwind v3** 瀑布流 gallery
- **批次生圖 script**（`scripts/generate-images.mjs`），含 quota 偵測、進度寫回 JSON
- **Skill 教學 modal**：兩個 tab 各別教你 (a) 直接呼叫 codex CLI、(b) 完整 SKILL.md 帶走

## 自己跑一張

```bash
codex exec --enable image_generation -s workspace-write --skip-git-repo-check \
  '$imagegen Studio Ghibli portrait, soft watercolor textures, ...'
```

**關鍵**：prompt 前必須加 `$imagegen` prefix，沒它 codex 不會呼叫 image_generation tool。

產出在 `~/.codex/generated_images/<uuid>/ig_*.png`。

詳細指引請開 demo 站右上「自己也來跑一張」modal，或讀 `~/.claude/skills/codex-cli-image/SKILL.md`。

## 開發

```bash
pnpm install
pnpm dev        # http://localhost:5173/
pnpm build      # 產 dist/
pnpm preview    # 預覽 build 結果

pnpm gen:dry    # dry-run 看會跑哪些 prompt
pnpm gen        # 跑所有 status=pending 的 prompt
pnpm gen -- --ids portrait-01,anime-03   # 只跑指定 ID
pnpm gen -- --category meme              # 只跑指定類別
pnpm gen -- --limit 10                   # 限制張數
pnpm gen -- --retry-failed               # 重跑失敗的

pnpm deploy     # build + 推到 gh-pages branch
```

## 部署到 GitHub Pages

1. `pnpm deploy` 會自動 build 並把 `dist/` 推到 `gh-pages` branch
2. GitHub repo → Settings → Pages → Source 選 `gh-pages` branch / `(root)`
3. 過幾分鐘可在 `https://<user>.github.io/<repo>/` 看到

base path 設在 `vite.config.js` 的 `REPO_NAME` 常數；改 repo name 只需改這一行。

## 技術棧

- Vue 3 (`<script setup>`)、Vue Router 4、Pinia 不需要（用 composables）
- Vite 8、Tailwind CSS v3、`@lucide/vue` icons
- @vueuse/core（dark mode 持久化、debounce、clipboard）
- gh-pages（部署）
- Node `child_process.spawn` 跑 codex CLI、`fs.stat` 用 mtime 找新檔（避開 `ls | head` 的 SIGPIPE 雷）

## License

MIT
