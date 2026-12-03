# PocketDex

PocketDex is a React and TypeScript web application for exploring Pokémon information using PokéAPI. Its interface is inspired by the handheld Pokédex from the show.

## Features

- Search Pokémon by name or National Pokédex number.
- View artwork, types, height, weight, descriptions, and base stats.
- Display height in feet and inches and weight in pounds.
- Add or remove favorites, saved locally between visits.
- Discover a random Pokémon.
- Filter by multiple types using either Any or All matching.
- Filter by the generation a Pokémon was introduced in.
- Sort by Pokédex number or name.
- View the number of matching results.
- Read Pokémon names, types, and descriptions aloud using Speak and Stop controls.

## Technology

- React
- TypeScript
- Vite
- CSS
- PokéAPI
- Web Speech API
- Browser local storage

The application runs in the browser and does not require a backend.

## Getting Started

Install Node.js 22.12 or later.

Clone the repository, open the project folder, and install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL printed in the terminal.

## Project Structure

```text
public/
  favicon.svg
  pokemon_background.jpg
src/
  components/
    FilterPanel.tsx
    FilterPanel.css
    PokemonDetails.tsx
    PokemonDetails.css
  hooks/
    useFavorites.ts
    usePokemonDetails.ts
    usePokemonGenerationFilter.ts
    usePokemonTypeFilter.ts
    usePokemonVoice.ts
  App.tsx
  App.css
  index.css
  main.tsx
```

- **App:** Coordinates navigation, search, filtering, sorting, and selection.
- **PokemonDetails:** Displays the selected Pokémon and narration controls.
- **FilterPanel:** Provides the filter and sorting overlay.
- **Hooks:** Handle data requests, caching, favorites, and speech.
- **CSS files:** Define the device design and responsive layouts.

## Voice Narration

Narration uses the Evan voice with these settings:

- Pitch: `0.9`
- Rate: `1.00`

Evan must be installed and exposed by the browser. Playback has been tested in Chrome on macOS; availability can differ across browsers and devices.

Speech starts only when Speak is pressed. Stop cancels narration, and selecting another Pokémon stops the previous reading.

## Data and Storage

Pokémon data comes from [PokéAPI](https://pokeapi.co/), and list sprites come from the [PokéAPI sprites repository](https://github.com/PokeAPI/sprites).

- Favorites are stored in browser local storage.
- Clearing browser site data removes saved favorites.
- Favorites do not sync between browsers or devices.
- Internet access is required to load data and images that are not already cached.

## Credits

Pokémon names, characters, and related artwork belong to their respective owners. PocketDex is an unofficial educational project and is not affiliated with or endorsed by Nintendo, Game Freak, Creatures, or The Pokémon Company.
