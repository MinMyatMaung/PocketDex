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
  results: {
    name: string
    url: string
  }[]
}

function App() {
  const [activePage, setActivePage] = useState<Page>('Pokédex')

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
          <nav className="navigation" aria-label="Main navigation">
            {navigation.map((page) => (
              <button
                key={page}
                type="button"
                className={`nav-button ${
                  activePage === page ? 'is-active' : ''
                }`}
                aria-current={activePage === page ? 'page' : undefined}
                onClick={() => setActivePage(page)}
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

            <div className="list-placeholder">
              Your Pokémon list will appear here.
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