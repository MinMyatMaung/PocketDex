import { useEffect, useState } from 'react'

export type GenerationOption = {
  value: string
  label: string
}

type GenerationListResponse = {
  next: string | null
  results: { name: string }[]
}

type GenerationResponse = {
  pokemon_species: { url: string }[]
}

let optionsCache: GenerationOption[] | null = null
const generationCache = new Map<string, Set<number>>()

// Filters by the generation in which each species was introduced.
export function usePokemonGenerationFilter(generation: string) {
  const [attempt, setAttempt] = useState(0)
  const [options, setOptions] = useState({
    values: optionsCache ?? [],
    attempt: optionsCache ? 0 : -1,
    error: '',
  })
  const [result, setResult] = useState({ key: '', ids: new Set<number>(), error: '' })
  const requestKey = generation ? `${generation}:${attempt}` : ''

  // Loads and caches the available generations, including paginated results.
  useEffect(() => {
    const controller = new AbortController()

    async function loadOptions() {
      try {
        let values = optionsCache
        if (!values) {
          values = []
          let url: string | null = 'https://pokeapi.co/api/v2/generation?limit=100'
          while (url) {
            const response = await fetch(url, { signal: controller.signal })
            if (!response.ok) throw new Error('Unable to load generations.')
            const data: GenerationListResponse = await response.json()
            values.push(...data.results.map((item) => ({
              value: item.name,
              label: `Generation ${item.name.replace('generation-', '').toUpperCase()}`,
            })))
            url = data.next
          }
          optionsCache = values
        }
        if (!controller.signal.aborted) {
          setOptions({ values, attempt, error: '' })
        }
      } catch {
        if (!controller.signal.aborted) {
          setOptions({ values: [], attempt, error: 'Unable to load generation options.' })
        }
      }
    }

    void loadOptions()
    return () => controller.abort()
  }, [attempt])

  // Fetches only the selected generation and ignores canceled selections.
  useEffect(() => {
    if (!generation) return
    const controller = new AbortController()

    async function loadGeneration() {
      try {
        let ids = generationCache.get(generation)
        if (!ids) {
          const response = await fetch(
            `https://pokeapi.co/api/v2/generation/${generation}`,
            { signal: controller.signal },
          )
          if (!response.ok) throw new Error('Unable to load generation.')
          const data: GenerationResponse = await response.json()
          ids = new Set(data.pokemon_species.map((item) =>
            Number(item.url.split('/').filter(Boolean).pop()),
          ))
          generationCache.set(generation, ids)
        }
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, ids, error: '' })
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, ids: new Set(), error: 'Unable to load the selected generation.' })
        }
      }
    }

    void loadGeneration()
    return () => controller.abort()
  }, [generation, requestKey])

  const isGenerationFiltering = generation !== '' && result.key !== requestKey
  const generationFilterError = generation && result.key === requestKey ? result.error : ''

  return {
    generations: options.values,
    generationsLoading: options.attempt !== attempt,
    generationsError: options.attempt === attempt ? options.error : '',
    generationIds: generation === '' ? null : result.key === requestKey ? result.ids : new Set<number>(),
    isGenerationFiltering,
    generationFilterError,
    retryGenerations: () => setAttempt((current) => current + 1),
  }
}
