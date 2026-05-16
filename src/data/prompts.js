import promptsSource from '../../scripts/prompts-source.json'

export const prompts = promptsSource

export const getPromptById = (id) => prompts.find((p) => p.id === id)

export const getPromptIndex = (id) => prompts.findIndex((p) => p.id === id)

export const getNeighborPrompts = (id) => {
  const idx = getPromptIndex(id)
  if (idx < 0) return { prev: null, next: null }
  const prev = idx > 0 ? prompts[idx - 1] : prompts[prompts.length - 1]
  const next = idx < prompts.length - 1 ? prompts[idx + 1] : prompts[0]
  return { prev, next }
}
