import { useEffect, useState } from 'react'
import './App.css'
import PokemonDetails from './components/PokemonDetails'
import { useFavorites } from './hooks/useFavorites'

// Navigation labels also define the allowed page names.
const navigation = [
  'Pokédex',
  'Favorites',
  'Random Pokémon',
  'Recently Viewed',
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

  // Applies search to either the full list or saved favorites.
  const filteredPokemon = pokemon.filter((item) => {
    const matchesPage =
      activePage !== 'Favorites' || favoriteIds.includes(item.id)

    const matchesName = item.name.includes(query)
    const matchesNumber =
      /^\d+$/.test(numberQuery) && item.id === Number(numberQuery)

    return matchesPage && (matchesName || matchesNumber)
  })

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
                key={page}
                type="button"
                className={`nav-button ${
                  activePage === page ? 'is-active' : ''
                }`}
                aria-current={activePage === page ? 'page' : undefined}
                onClick={() => {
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
            {/* Updates search results as text changes; filters are not connected yet. */}
            <div className="search-row">
              <input
                type="search"
                placeholder="Search name or number..."
                aria-label="Search Pokémon by name or number"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />

              <button type="button" className="filter-button" disabled>
                Filters
              </button>
            </div>

            {/* Shows search results or an error inside the scrollable list. */}
            <div className="pokemon-list" aria-busy={isLoading}>
              {!isLoading && !error && filteredPokemon.length === 0 && (
              <p className="list-message" role="status">
                {activePage === 'Favorites' && favoriteIds.length === 0
                  ? 'No favorites yet. Open a Pokémon in the Pokédex and select its star.'
                  : 'No Pokémon found. Try another name or number.'}
              </p>
            )}

            {storageError && (
              <p className="list-message" role="status">
                {storageError}
              </p>
            )}

              {/* Clicking a card saves its ID; sprites load as they approach the visible area. */}
              {filteredPokemon.map((item) => (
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