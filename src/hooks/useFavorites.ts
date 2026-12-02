import { useState } from 'react'

const storageKey = 'pocketdex-favorites'

// Loads valid, unique Pokémon IDs from browser storage.
function loadFavorites(): number[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(storageKey) ?? '[]',
    )

    if (!Array.isArray(saved)) return []

    return [...new Set(
      saved.filter(
        (id): id is number =>
          typeof id === 'number' &&
          Number.isInteger(id) &&
          id > 0,
      ),
    )]
  } catch {
    return []
  }
}

export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState(loadFavorites)
  const [storageError, setStorageError] = useState('')

  // Updates the list and saves it for future visits.
  function toggleFavorite(id: number) {
    const nextIds = favoriteIds.includes(id)
      ? favoriteIds.filter((favoriteId) => favoriteId !== id)
      : [...favoriteIds, id]

    setFavoriteIds(nextIds)

    try {
      localStorage.setItem(storageKey, JSON.stringify(nextIds))
      setStorageError('')
    } catch {
      setStorageError(
        'Favorites work for this visit, but could not be saved.',
      )
    }
  }

  return { favoriteIds, toggleFavorite, storageError }
}