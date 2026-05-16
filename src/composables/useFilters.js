import { ref, computed } from 'vue'
import { prompts } from '@/data/prompts'

const selectedCategory = ref('all')
const searchQuery = ref('')

const filteredPrompts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return prompts.filter((p) => {
    if (selectedCategory.value !== 'all' && p.category !== selectedCategory.value) return false
    if (!q) return true
    return (
      p.title.toLowerCase().includes(q) ||
      p.prompt.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q)
    )
  })
})

const categoryCounts = computed(() => {
  const counts = { all: prompts.length }
  for (const p of prompts) {
    counts[p.category] = (counts[p.category] || 0) + 1
  }
  return counts
})

const resetFilters = () => {
  selectedCategory.value = 'all'
  searchQuery.value = ''
}

export function useFilters() {
  return {
    selectedCategory,
    searchQuery,
    filteredPrompts,
    categoryCounts,
    resetFilters,
  }
}
