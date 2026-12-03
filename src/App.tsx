import { useEffect, useState } from 'react'
import './App.css'
import PokemonDetails from './components/PokemonDetails'
import { useFavorites } from './hooks/useFavorites'
import FilterPanel from './components/FilterPanel'
import type { SortOrder, TypeMatch } from './components/FilterPanel'
import { usePokemonTypeFilter } from './hooks/usePokemonTypeFilter'
import { usePokemonGenerationFilter } from './hooks/usePokemonGenerationFilter'

// Navigation labels also define the allowed page names.
const navigation = [
  'Pokédex',
  'Favorites',
  'Random Pokémon'
] as const

type Page = (typeof navigation)[number]

// Keeps only the ID and name needed for each list card.
type PokemonSummary = {
  id: number
  name: string
}

// Expected response structure from the species list API.
type PokemonListResponse = {
  count: number
  results: {
    name: string
    url: string
  }[]
}


function App() {
  // Tracks the selected page, menu visibility, Pokémon list, search, and loading state.
  const [activePage, setActivePage] = useState<Page>('Pokédex')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [pokemon, setPokemon] = useState<PokemonSummary[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const { favoriteIds, toggleFavorite, storageError } = useFavorites()
  const [sortOrder, setSortOrder] = useState<SortOrder>('number-asc')
  const [selectedTypes, setSelectedTypes] = useState<string[]>([])
  const [typeMatch, setTypeMatch] = useState<TypeMatch>('any')
  const [generation, setGeneration] = useState('')
  const { allowedIds, isFiltering: isTypeFiltering, typeFilterError, retryTypes } =
    usePokemonTypeFilter(selectedTypes, typeMatch)
  const {
    generations, generationsLoading, generationsError, generationIds,
    isGenerationFiltering, generationFilterError, retryGenerations,
  } = usePokemonGenerationFilter(generation)
  const isFiltering = isTypeFiltering || isGenerationFiltering
  const filterError = typeFilterError || generationFilterError

  // Only displays a selection that belongs to the current page.
  const detailsId =
    activePage === 'Pokédex' ||
    (
      activePage === 'Favorites' &&
      selectedId !== null &&
      favoriteIds.includes(selectedId)
    )
      ? selectedId
      : null

  // Cleans up search input and accepts names or numbers like #0025.
  const query = searchQuery.trim().toLowerCase()
  const numberQuery = query.replace(/^#/, '')

  // Combines search, type matching, generation, and the Favorites page.
  const filteredPokemon = pokemon.filter((item) => {
    const matchesPage =
      activePage !== 'Favorites' || favoriteIds.includes(item.id)

    const matchesName = item.name.includes(query)
    const matchesNumber =
      /^\d+$/.test(numberQuery) && item.id === Number(numberQuery)

    const matchesTypes = allowedIds === null || allowedIds.has(item.id)
    const matchesGeneration = generationIds === null || generationIds.has(item.id)

    return matchesPage && matchesTypes && matchesGeneration && (matchesName || matchesNumber)
  })

  // Sorts a copy so the original list stays unchanged.
  const sortedPokemon = [...filteredPokemon].sort((a, b) => {
    switch (sortOrder) {
      case 'number-desc':
        return b.id - a.id
      case 'name-asc':
        return a.name.localeCompare(b.name, 'en')
      case 'name-desc':
        return b.name.localeCompare(a.name, 'en')
      default:
        return a.id - b.id
    }
  })

  // Reports only completed results instead of a temporary zero during loading.
  const resultStatus = isLoading
    ? 'Loading Pokémon…'
    : error
      ? 'Pokémon data unavailable'
      : isFiltering
        ? 'Updating results…'
        : filterError
          ? 'Filters unavailable'
          : `${sortedPokemon.length} Pokémon found`

  function resetFilters() {
    setSelectedTypes([])
    setTypeMatch('any')
    setGeneration('')
    setSortOrder('number-asc')
  }

  // Loads the species list when this screen mounts.
  useEffect(() => {
    const controller = new AbortController()

    async function loadPokemon() {
      try {
        // Finds how many species the API currently contains.
        const countResponse = await fetch(
          'https://pokeapi.co/api/v2/pokemon-species?limit=1',
          { signal: controller.signal },
        )

        if (!countResponse.ok) {
          throw new Error('Unable to load Pokémon count.')
        }

        const countData: PokemonListResponse = await countResponse.json()

        // Fetches the complete list of species names and numbers.
        const response = await fetch(
          `https://pokeapi.co/api/v2/pokemon-species?limit=${countData.count}&offset=0`,
          { signal: controller.signal },
        )

        if (!response.ok) {
          throw new Error('Unable to load Pokémon.')
        }

        const data: PokemonListResponse = await response.json()

        // Extracts the numeric ID from each API URL for selection and sprites.
        const pokemonList = data.results.map((item) => ({
          id: Number(item.url.split('/').filter(Boolean).pop()),
          name: item.name,
        }))

        if (!controller.signal.aborted) {
          setPokemon(pokemonList)
        }
      // Displays request failures and ignores canceled requests.
      } catch {
        if (!controller.signal.aborted) {
          setError('Unable to load Pokémon. Please refresh to try again.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void loadPokemon()

    // Cancels an unfinished request if this component goes away.
    return () => controller.abort()
  }, [])

  // Selects a random species, excluding the current selection when possible.
  function selectRandomPokemon() {
    if (pokemon.length === 0) return

    const otherPokemon = pokemon.filter(
      (item) => item.id !== selectedId,
    )

    const choices = otherPokemon.length > 0 ? otherPokemon : pokemon
    const randomIndex = Math.floor(Math.random() * choices.length)
    const randomPokemon = choices[randomIndex]

    setActivePage('Pokédex')
    setSelectedId(randomPokemon.id)
    setSearchQuery('')
    setSelectedTypes([])
    setGeneration('')
    setIsMenuOpen(false)
  }

  return (
    <main className="pocketdex">
      {/* Decorative lens and lights on the red device. */}
      <header className="device-header">
        <div className="sensor" aria-hidden="true" />

        <div className="indicator-lights" aria-hidden="true">
          <span className="indicator indicator-red" />
          <span className="indicator indicator-yellow" />
          <span className="indicator indicator-green" />
        </div>

      </header>

      <div className="device-body">
        <aside className="sidebar">
          {/* Opens or closes the navigation on small screens. */}
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={isMenuOpen}
            aria-controls="main-navigation"
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">{isMenuOpen ? '✕' : '☰'}</span>
            <span>Menu</span>
          </button>

          {/* Creates navigation buttons from the labels and highlights the selected page. */}
          <nav
            id="main-navigation"
            className={`navigation ${isMenuOpen ? 'is-open' : ''}`}
            aria-label="Main navigation"
          >
            {navigation.map((page) => (
              <button
                disabled={
                  page === 'Random Pokémon' &&
                  (isLoading || pokemon.length === 0)
                }
                key={page}
                type="button"
                className={`nav-button ${
                  activePage === page ? 'is-active' : ''
                }`}
                aria-current={activePage === page ? 'page' : undefined}
                onClick={() => {
                if (page === 'Random Pokémon') {
                  selectRandomPokemon()
                  return
                }

                setActivePage(page)
                setIsMenuOpen(false)
                setSelectedId(null)
                setSearchQuery('')
              }}
              >
                {page}
              </button>
            ))}
          </nav>

          {/* These speaker slots and the Poké Ball are just decoration. */}
          <div className="speaker" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>

          <div className="pokeball" aria-hidden="true">
            <span />
          </div>
        </aside>

        <div className="display-frame">
          <section className="pokemon-browser" aria-label="Pokémon browser">
            {/* Search and the overlay controls update the same result list. */}
            <div className="search-row">
              <input
                type="search"
                placeholder="Search name or number..."
                aria-label="Search Pokémon by name or number"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />

              <FilterPanel
                sortOrder={sortOrder}
                onSortChange={setSortOrder}
                selectedTypes={selectedTypes}
                onTypesChange={setSelectedTypes}
                typeMatch={typeMatch}
                onTypeMatchChange={setTypeMatch}
                generation={generation}
                onGenerationChange={setGeneration}
                generations={generations}
                generationsLoading={generationsLoading}
                generationsError={generationsError}
                onRetryGenerations={retryGenerations}
                resultStatus={resultStatus}
                onReset={resetFilters}
              />
            </div>

            <p className="filter-result-count" role="status" aria-live="polite">
              {resultStatus}
            </p>

            {/* Shows search results or an error inside the scrollable list. */}
            <div className="pokemon-list" aria-busy={isLoading || isFiltering}>
              {filterError && (
                <div className="list-message" role="alert">
                  <p>{filterError}</p>
                  <button
                    type="button"
                    className="filter-reset"
                    onClick={() => {
                      if (typeFilterError) retryTypes()
                      if (generationFilterError) retryGenerations()
                    }}
                  >
                    Retry filters
                  </button>
                </div>
              )}
              {error && (
                <p className="list-message" role="alert">
                  {error}
                </p>
              )}
              {!isLoading && !isFiltering && !error && !filterError && filteredPokemon.length === 0 && (
              <p className="list-message" role="status">
                {activePage === 'Favorites' && favoriteIds.length === 0
                  ? 'No favorites yet. Open a Pokémon in the Pokédex and select its star.'
                  : 'No Pokémon found. Try changing the search or filters.'}
              </p>
            )}

            {storageError && (
              <p className="list-message" role="status">
                {storageError}
              </p>
            )}

              {/* Clicking a card saves its ID; sprites load as they approach the visible area. */}
              {sortedPokemon.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`pokemon-card ${
                    selectedId === item.id ? 'is-selected' : ''
                  }`}
                  aria-pressed={selectedId === item.id}
                  onClick={() => setSelectedId(item.id)}
                >
                  <img
                    src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${item.id}.png`}
                    alt=""
                    width={80}
                    height={80}
                    loading="lazy"
                  />

                  <span className="pokemon-card-text">
                    <span className="pokemon-number">
                      #{String(item.id).padStart(4, '0')}
                    </span>

                    <span className="pokemon-name">{item.name}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Changing the selection or page resets the details component and stops speech. */}
          <PokemonDetails
            key={`${activePage}-${detailsId ?? 'empty'}`}
            title={activePage}
            selectedId={detailsId}
            isFavorite={detailsId !== null && favoriteIds.includes(detailsId)}
            onToggleFavorite={toggleFavorite}
          />
        </div>
      </div>
    </main>
  )
}

export default App
