import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

// GitHub Pages 部署於 https://<user>.github.io/<REPO_NAME>/，base 必須對齊 repo name
// 改 repo 名只需改這裡 + public/404.html 內的 repoBase
const REPO_NAME = 'codex-images-gen-prompts'

export default defineConfig(({ command }) => ({
  base: command === 'build' ? `/${REPO_NAME}/` : '/',
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    watch: {
      ignored: ['**/scripts/prompts-source.json'],
    },
  },
}))
