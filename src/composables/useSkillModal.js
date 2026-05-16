import { ref } from 'vue'

const isOpen = ref(false)
const tab = ref('cli')

export function useSkillModal() {
  return {
    isOpen,
    tab,
    open(initialTab = 'cli') {
      tab.value = initialTab
      isOpen.value = true
    },
    close() {
      isOpen.value = false
    },
  }
}
