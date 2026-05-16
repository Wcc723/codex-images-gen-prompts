import { computed, watchEffect } from 'vue'
import { useLocalStorage, usePreferredDark } from '@vueuse/core'

const THEME_KEY = 'codex-image-theme'
const theme = useLocalStorage(THEME_KEY, 'system')
const prefersDark = usePreferredDark()

const isDark = computed(() => {
  if (theme.value === 'system') return prefersDark.value
  return theme.value === 'dark'
})

if (typeof document !== 'undefined') {
  watchEffect(() => {
    document.documentElement.classList.toggle('dark', isDark.value)
  })
}

const cycle = () => {
  const order = ['system', 'light', 'dark']
  const i = order.indexOf(theme.value)
  theme.value = order[(i + 1) % order.length]
}

export function useTheme() {
  return { theme, isDark, cycle }
}
