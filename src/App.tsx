import { useEffect, useState } from 'react'
import './App.css'

const navigation = [
  'Pokédex',
  'Favorites',
  'Compare',
  'Random Pokémon',
  'Recently Viewed',
] as const

type Page = (typeof navigation)[number]

type PokemonSummary = {
  id: number
  name: string
}

type PokemonListResponse = {
  count: number
  results: {
    name: string
    url: string
  }[]
}

function App() {
  const [activePage, setActivePage] = useState<Page>('Pokédex')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [pokemon, setPokemon] = useState<PokemonSummary[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadPokemon() {
      try {
        // Find out how many species the API currently contains.
        const countResponse = await fetch(
          'https://pokeapi.co/api/v2/pokemon-species?limit=1',
          { signal: controller.signal },
        )

        if (!countResponse.ok) {
          throw new Error('Unable to load Pokémon count.')
        }

        const countData: PokemonListResponse = await countResponse.json()

        // Fetch the complete list of species names and numbers.
        const response = await fetch(
          `https://pokeapi.co/api/v2/pokemon-species?limit=${countData.count}&offset=0`,
          { signal: controller.signal },
        )

        if (!response.ok) {
          throw new Error('Unable to load Pokémon.')
        }

        const data: PokemonListResponse = await response.json()

        const pokemonList = data.results.map((item) => ({
          id: Number(item.url.split('/').filter(Boolean).pop()),
          name: item.name,
        }))

        if (!controller.signal.aborted) {
          setPokemon(pokemonList)
        }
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

    return () => controller.abort()
  }, [])

  return (
    <main className="pocketdex">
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
                }}
              >
                {page}
              </button>
            ))}
          </nav>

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
            <div className="search-row">
              <input
                type="search"
                placeholder="Search Pokémon..."
                aria-label="Search Pokémon"
                disabled
              />

              <button type="button" className="filter-button" disabled>
                Filters
              </button>
            </div>

            <div className="pokemon-list" aria-busy={isLoading}>
              {isLoading && (
                <p className="list-message" role="status">
                  Loading Pokémon...
                </p>
              )}

              {error && (
                <p className="list-message" role="alert">
                  {error}
                </p>
              )}

              {pokemon.map((item) => (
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

          <section className="detail-screen" aria-label={activePage}>
            <header className="screen-header">
              <span>POCKETDEX</span>
              <h1>{activePage}</h1>
            </header>

            <div className="screen-content">
              <div className="scanner" aria-hidden="true">
                <div className="scanner-center" />
              </div>

              <h2>Welcome, Trainer</h2>
              <p>Select a Pokémon to explore its information.</p>
            </div>

            <footer className="screen-footer">
              <span className="status-light" aria-hidden="true" />
              System ready
            </footer>
          </section>
        </div>
      </div>
    </main>
  )
}

export default App