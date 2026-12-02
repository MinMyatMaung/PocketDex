import { usePokemonDetails } from '../hooks/usePokemonDetails'
import './PokemonDetails.css'
import { usePokemonVoice } from '../hooks/usePokemonVoice'

// App supplies the selection and its favorite controls.
type PokemonDetailsProps = {
  title: string
  selectedId: number | null
  isFavorite: boolean
  onToggleFavorite: (id: number) => void
}

// Readable labels for the API's stat names.
const statLabels: Record<string, string> = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  'special-attack': 'Sp. Attack',
  'special-defense': 'Sp. Defense',
  speed: 'Speed',
}

function PokemonDetails({
  title,
  selectedId,
  isFavorite,
  onToggleFavorite,
}: PokemonDetailsProps) {
  // Keeps fetching and speech behavior in their own hooks.
  const { pokemon, isLoading, error } = usePokemonDetails(selectedId)
  const { speak, stop, isSpeaking, isSupported, voiceError } =
  usePokemonVoice()
  // Prepares the name, types, and description for the Speak button.
    let narration = ''

    if (pokemon) {
    const types = pokemon.types.join(' and ')
    const article = /^[aeiou]/i.test(types) ? 'An' : 'A'

    narration =
        `${pokemon.name}. ${article} ${types} type Pokémon. ` +
        pokemon.description
    }

  // Converts metric data for display and rounds total inches before splitting into feet.
  const totalInches = pokemon
    ? Math.round(pokemon.height / 0.0254)
    : 0
  const feet = Math.floor(totalInches / 12)
  const inches = totalInches % 12
  const pounds = pokemon
    ? (pokemon.weight * 2.2046226218).toFixed(1)
    : '0.0'

  return (
    <section
      className="detail-screen"
      aria-label={pokemon?.name ?? title}
      aria-busy={isLoading}
    >
      {/* Shows the Pokémon number and name, or the current page title. */}
      <header className="screen-header">
        <span>
          {pokemon
            ? `#${String(pokemon.id).padStart(4, '0')}`
            : 'POCKETDEX'}
        </span>

        <div className="pokemon-title-row">
            <h1>{pokemon?.name ?? title}</h1>

            {pokemon && (
                <button
                type="button"
                className="favorite-button"
                aria-label={`Favorite ${pokemon.name}`}
                aria-pressed={isFavorite}
                title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                onClick={() => onToggleFavorite(pokemon.id)}
                >
                <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
                </button>
            )}
        </div>
      </header>

      <div className={`screen-content ${pokemon ? 'has-pokemon' : ''}`}>
        {/* Keeps the welcome screen until a Pokémon is selected. */}
        {selectedId === null && (
          <>
            <div className="scanner" aria-hidden="true">
              <div className="scanner-center" />
            </div>

            <h2>Welcome, Trainer</h2>
            <p>Select a Pokémon to explore its information.</p>
          </>
        )}

        {/* Shows request progress and errors before the details arrive. */}
        {isLoading && <p role="status">Loading Pokémon information...</p>}

        {error && <p role="alert">{error}</p>}

        {pokemon && (
        <>
            {/* Places the artwork beside measurements and voice controls. */}
            <div className="pokemon-summary">
            {pokemon.image ? (
                <img
                className="pokemon-artwork"
                src={pokemon.image}
                alt={pokemon.name}
                width={240}
                height={240}
                />
            ) : (
                <p>Artwork unavailable.</p>
            )}

            <div className="pokemon-overview-controls">
                <dl className="pokemon-facts">
                <div>
                    <dt>Type</dt>
                    <dd className="type-list">
                    {pokemon.types.map((type) => (
                        <span className="type-badge" key={type}>
                        {type}
                        </span>
                    ))}
                    </dd>
                </div>

                <div>
                    <dt>Height</dt>
                    <dd>{feet} ft {inches} in</dd>
                </div>

                <div>
                    <dt>Weight</dt>
                    <dd>{pounds} lbs</dd>
                </div>
                </dl>

                {/* Keeps narration controls directly below the measurements. */}
                <div className="voice-controls">
                <button
                    type="button"
                    className="voice-button"
                    disabled={!isSupported || isSpeaking}
                    onClick={() => speak(narration)}
                >
                    {isSpeaking ? 'Speaking…' : 'Speak'}
                </button>

                <button
                    type="button"
                    className="voice-button"
                    disabled={!isSpeaking}
                    onClick={stop}
                >
                    Stop
                </button>
                </div>

                {!isSupported && (
                <p className="voice-message" role="status">
                    This browser does not support speech playback.
                </p>
                )}

                {voiceError && (
                <p className="voice-message" role="alert">
                    {voiceError}
                </p>
                )}
            </div>
            </div>

            {/* Displays the description before the base stats. */}
            <p className="pokemon-description">{pokemon.description}</p>

            <section className="pokemon-stats" aria-label="Base stats">
            <h2>Base Stats</h2>

            {pokemon.stats.map((stat) => (
                <div className="stat-row" key={stat.name}>
                <span>{statLabels[stat.name] ?? stat.name}</span>

                <strong>{stat.value}</strong>

                <meter
                    min={0}
                    max={255}
                    value={stat.value}
                    aria-label={statLabels[stat.name] ?? stat.name}
                >
                    {stat.value}
                </meter>
                </div>
            ))}

            <div className="stats-total">
                <span>Total</span>
                <strong>
                {pokemon.stats.reduce((total, stat) => total + stat.value, 0)}
                </strong>
            </div>
            </section>
        </>
        )}
        </div>
        
      {/* Displays request status at the bottom of the screen. */}
      <footer className="screen-footer">
        <span className="status-light" aria-hidden="true" />
        {isLoading
          ? 'Loading information'
          : error
            ? 'Connection error'
            : 'System ready'}
      </footer>
    </section>
  )
}


export default PokemonDetails