import { useEffect, useState } from 'react'

type TypeResponse = {
  pokemon: {
    pokemon: { url: string }
  }[]
}

type FilterResult = {
  key: string
  groups: Set<number>[]
  error: string
}

const typeCache = new Map<string, Set<number>>()

export function usePokemonTypeFilter(
  selectedTypes: string[],
  matchMode: 'any' | 'all',
) {
  const [attempt, setAttempt] = useState(0)
  const typeKey = [...selectedTypes].sort().join(',')
  const requestKey = typeKey ? `${typeKey}:${attempt}` : ''

  const [result, setResult] = useState<FilterResult>({
    key: '',
    groups: [],
    error: '',
  })

  useEffect(() => {
    if (!typeKey) return

    const controller = new AbortController()

    async function loadTypes() {
      try {
        const groups = await Promise.all(
          typeKey.split(',').map(async (type) => {
            const cached = typeCache.get(type)
            if (cached) return cached

            const response = await fetch(
              `https://pokeapi.co/api/v2/type/${type}`,
              { signal: controller.signal },
            )

            if (!response.ok) {
              throw new Error('Unable to load type information.')
            }

            const data: TypeResponse = await response.json()

            // Alternate-form IDs do not add extra entries to the species list.
            const ids = new Set(
              data.pokemon.map((entry) =>
                Number(entry.pokemon.url.split('/').filter(Boolean).pop()),
              ),
            )

            typeCache.set(type, ids)
            return ids
          }),
        )

        if (!controller.signal.aborted) {
          setResult({ key: requestKey, groups, error: '' })
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            groups: [],
            error: 'Unable to load the selected types.',
          })
        }
      }
    }

    void loadTypes()

    return () => controller.abort()
  }, [typeKey, requestKey])

  const hasTypes = selectedTypes.length > 0
  const isFiltering = hasTypes && result.key !== requestKey
  const typeFilterError =
    hasTypes && result.key === requestKey ? result.error : ''

  // No selected types means no restriction.
  let allowedIds: Set<number> | null = null

  if (hasTypes) {
    allowedIds = new Set<number>()

    if (!isFiltering && !typeFilterError) {
      for (const group of result.groups) {
        for (const id of group) {
          if (
            matchMode === 'any' ||
            result.groups.every((members) => members.has(id))
          ) {
            allowedIds.add(id)
          }
        }
      }
    }
  }

  return {
    allowedIds,
    isFiltering,
    typeFilterError,
    retryTypes: () => setAttempt((current) => current + 1),
  }
}
