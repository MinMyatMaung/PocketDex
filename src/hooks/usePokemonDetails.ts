import { useEffect, useState } from 'react'

// Species data provides English text and the default variety link.
type SpeciesResponse = {
  id: number
  name: string
  names: {
    name: string
    language: { name: string }
  }[]
  flavor_text_entries: {
    flavor_text: string
    language: { name: string }
  }[]
  varieties: {
    is_default: boolean
    pokemon: { url: string }
  }[]
}

// The variety record supplies measurements, types, and artwork.
type PokemonResponse = {
  height: number
  weight: number
  stats: {
  base_stat: number
  stat: { name: string }
  }[]
  types: {
    type: { name: string }
  }[]
  sprites: {
    front_default: string | null
    other: {
      'official-artwork': {
        front_default: string | null
      }
    }
  }
}

// Prepared data structure used by the details component.
type PokemonDetailsData = {
  id: number
  name: string
  description: string
  height: number
  weight: number
  types: string[]
  image: string | null
  stats: {
    name: string
    value: number
  }[]
}

// Reuses previously fetched details while the app is open.
const detailsCache = new Map<number, PokemonDetailsData>()

// App resets the details component with a key when the selection changes.
export function usePokemonDetails(id: number | null) {
  // Starts with cached details when available; otherwise waits for the request.
  const [pokemon, setPokemon] = useState<PokemonDetailsData | null>(() =>
    id === null ? null : detailsCache.get(id) ?? null,
  )
  const [isLoading, setIsLoading] = useState(
    id !== null && !detailsCache.has(id),
  )
  const [error, setError] = useState('')

  useEffect(() => {
    // No request needed for an empty selection or an already cached Pokémon.
    if (id === null || detailsCache.has(id)) {
      return
    }

    const controller = new AbortController()

    async function loadDetails(speciesId: number) {
      try {
        const speciesResponse = await fetch(
          `https://pokeapi.co/api/v2/pokemon-species/${speciesId}`,
          { signal: controller.signal },
        )

        if (!speciesResponse.ok) {
          throw new Error('Unable to load species information.')
        }

        const species: SpeciesResponse = await speciesResponse.json()

        // Follows the default variety rather than assuming its name.
        const defaultVariety = species.varieties.find(
          (variety) => variety.is_default,
        )

        if (!defaultVariety) {
          throw new Error('No default Pokémon variety found.')
        }

        const pokemonResponse = await fetch(
          defaultVariety.pokemon.url,
          { signal: controller.signal },
        )

        if (!pokemonResponse.ok) {
          throw new Error('Unable to load Pokémon details.')
        }

        const data: PokemonResponse = await pokemonResponse.json()

        // Uses the English name and the first English description.
        const englishName = species.names.find(
          (entry) => entry.language.name === 'en',
        )

        const englishDescription = species.flavor_text_entries.find(
          (entry) => entry.language.name === 'en',
        )

        // Cleans game-text spacing and converts API measurements to meters and kilograms.
        const details: PokemonDetailsData = {
          id: species.id,
          name: englishName?.name ?? species.name,
          description: englishDescription
            ? englishDescription.flavor_text
                .replace(/\u00ad/g, '')
                .replace(/\s+/g, ' ')
                .trim()
            : 'No English description is available.',
          height: data.height / 10,
          weight: data.weight / 10,
          types: data.types.map((entry) => entry.type.name),
          stats: data.stats.map((entry) => ({
          name: entry.stat.name,
          value: entry.base_stat,
          })),
          image:
            data.sprites.other['official-artwork'].front_default ??
            data.sprites.front_default,
        }

        // Saves results only if this selection is still active.
        if (!controller.signal.aborted) {
          detailsCache.set(speciesId, details)
          setPokemon(details)
        }
      // Switching Pokémon cancels pending requests without displaying an error.
      } catch {
        if (!controller.signal.aborted) {
          setError('Unable to load this Pokémon. Refresh to try again.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void loadDetails(id)

    // Cancels the old request when the details component is removed.
    return () => controller.abort()
  }, [id])

  return { pokemon, isLoading, error }
}