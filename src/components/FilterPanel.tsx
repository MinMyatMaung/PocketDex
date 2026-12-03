import { useEffect, useId, useRef, useState } from 'react'
import type { GenerationOption } from '../hooks/usePokemonGenerationFilter'
import './FilterPanel.css'

export type SortOrder = 'number-asc' | 'number-desc' | 'name-asc' | 'name-desc'
export type TypeMatch = 'any' | 'all'

const pokemonTypes = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice',
  'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
  'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
]

type FilterPanelProps = {
  sortOrder: SortOrder
  onSortChange: (value: SortOrder) => void
  selectedTypes: string[]
  onTypesChange: (types: string[]) => void
  typeMatch: TypeMatch
  onTypeMatchChange: (value: TypeMatch) => void
  generation: string
  onGenerationChange: (value: string) => void
  generations: GenerationOption[]
  generationsLoading: boolean
  generationsError: string
  onRetryGenerations: () => void
  resultStatus: string
  onReset: () => void
}

function FilterPanel({
  sortOrder, onSortChange, selectedTypes, onTypesChange,
  typeMatch, onTypeMatchChange, generation, onGenerationChange,
  generations, generationsLoading, generationsError,
  onRetryGenerations, resultStatus, onReset,
}: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const sortId = useId()
  const generationId = useId()
  const matchName = useId()

  // Adds or removes a type while preserving the other selections.
  function toggleType(type: string) {
    onTypesChange(
      selectedTypes.includes(type)
        ? selectedTypes.filter((selected) => selected !== type)
        : [...selectedTypes, type],
    )
  }

  function closePanel() {
    setIsOpen(false)
    buttonRef.current?.focus()
  }

  // Supports keyboard focus, Escape, and dismissal outside the overlay.
  useEffect(() => {
    if (!isOpen) return
    const frameId = window.requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLInputElement>('input')?.focus()
    })

    function handleOutsideClick(event: PointerEvent) {
      if (!(event.target instanceof Node)) return
      if (
        !panelRef.current?.contains(event.target) &&
        !buttonRef.current?.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setIsOpen(false)
      buttonRef.current?.focus()
    }

    document.addEventListener('pointerdown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      window.cancelAnimationFrame(frameId)
      document.removeEventListener('pointerdown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="filter-button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-haspopup="dialog"
        onClick={() => setIsOpen((open) => !open)}
      >
        Filters
      </button>

      {isOpen && (
        <div ref={panelRef} id={panelId} className="filter-panel" role="dialog" aria-label="Filters and sorting">
          <div className="filter-panel-header">
            <h2>Filters</h2>
            <button type="button" className="filter-close" aria-label="Close filters" onClick={closePanel}>
              <span aria-hidden="true">×</span>
            </button>
          </div>

          <fieldset className="filter-group">
            <legend>Types</legend>
            <div className="filter-type-grid">
              {pokemonTypes.map((type) => (
                <label className="filter-type-option" key={type}>
                  <input type="checkbox" checked={selectedTypes.includes(type)} onChange={() => toggleType(type)} />
                  <span>{type}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="filter-group">
            <legend>Match types</legend>
            <label className="filter-match-option">
              <input type="radio" name={matchName} checked={typeMatch === 'any'} onChange={() => onTypeMatchChange('any')} />
              Any selected type
            </label>
            <label className="filter-match-option">
              <input type="radio" name={matchName} checked={typeMatch === 'all'} onChange={() => onTypeMatchChange('all')} />
              All selected types
            </label>
            {typeMatch === 'all' && selectedTypes.length > 2 && (
              <p className="filter-note">Pokémon have at most two types. Select two or fewer for a match.</p>
            )}
          </fieldset>

          {/* Generation options come from the API rather than a fixed list. */}
          <label className="filter-field" htmlFor={generationId}>
            <span>Generation</span>
            <select id={generationId} value={generation} disabled={generationsLoading || generations.length === 0} onChange={(event) => onGenerationChange(event.target.value)}>
              <option value="">{generationsLoading ? 'Loading generations…' : 'All generations'}</option>
              {generations.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          {generationsError && (
            <div className="filter-note" role="alert">
              <p>{generationsError}</p>
              <button type="button" className="filter-reset" onClick={onRetryGenerations}>Retry generations</button>
            </div>
          )}

          <label className="filter-field" htmlFor={sortId}>
            <span>Sort by</span>
            <select id={sortId} value={sortOrder} onChange={(event) => onSortChange(event.target.value as SortOrder)}>
              <option value="number-asc">Number: Low to high</option>
              <option value="number-desc">Number: High to low</option>
              <option value="name-asc">Name: A–Z</option>
              <option value="name-desc">Name: Z–A</option>
            </select>
          </label>

          <div className="filter-panel-footer">
            <button type="button" className="filter-reset" onClick={onReset}>Reset filters</button>
            <p className="filter-panel-count">{resultStatus}</p>
          </div>
        </div>
      )}
    </>
  )
}

export default FilterPanel
