# Pokédex

A responsive, retro 8-bit styled Pokédex web app built with Next.js (App Router) and Tailwind CSS, powered by the public [PokeAPI](https://pokeapi.co).

This is a frontend portfolio piece. It exists to demonstrate a polished, real-world UI built on a live public API: search and filtering, client-side virtualization of the full National Dex, light and dark theming, and a detail view that works both as an overlay and as a deep-linkable page.

![Pokédex grid view](docs/screenshot-grid.png)

## Features

- **Full National Dex (1025 Pokémon)** fetched from the PokeAPI, rendered as a smooth, virtualized grid or list.
- **Search, filter, and sort**: filter by name, generation, and type, and sort by number, name, base-stat total, or individual stats.
- **Grid and list views** with a retro, Game Boy inspired shell.
- **Light and dark themes**, persisted to `localStorage` and synced across the two view trees.
- **Client-side windowing (virtualization)** so scrolling the entire dex stays fast.
- **Lazy per-card detail loading** with shimmer skeletons, so slow connections degrade gracefully with no layout shift.
- **Dual-mode detail view**: clicking a card opens the detail as a **sidebar overlay** (soft navigation), while opening the URL directly, refreshing, or sharing it renders a **full, deep-linkable page** (good for sharing and SEO). Includes shiny toggle, cry playback, abilities, base stats, and the evolution chain.

![Detail sidebar](docs/screenshot-detail.png)

## Tech stack

- **Next.js 16** (App Router, Turbopack) with parallel and intercepting routes for the detail modal
- **React 19** (with the React Compiler)
- **TypeScript**
- **Tailwind CSS v4**
- **PokeAPI** for data and sprites

## Getting started

### Prerequisites

- **Node.js 20 or newer**
- **pnpm** (this repo uses a pnpm lockfile). If you do not have it, enable it with Corepack:
  ```bash
  corepack enable pnpm
  ```

### Install and run

```bash
# install dependencies
pnpm install

# start the dev server
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000). The root path redirects to `/pokemons`.

### Other scripts

```bash
pnpm build   # production build
pnpm start   # run the production build
pnpm lint    # run ESLint
```

## Project structure

```
src/app/
  layout.tsx                 root layout, loads the pixel fonts
  colors.ts                  type to color map
  pokemons/
    page.tsx                 server component, fetches the list
    layout.tsx               parallel route slot (list + modal)
    PokedexApp.tsx           client shell: search, filters, sort, virtualization
    DetailView.tsx           detail content (shiny, cry, abilities, stats, evolution)
    Modal.tsx                overlay wrapper for the intercepted route
    services.ts              data layer (cached PokeAPI fetches)
    types.ts                 shared types
    _shared.ts               server-safe constants and helpers
    useTheme.ts              theme state persisted to localStorage
    [id]/page.tsx            full detail page (deep-linkable, SEO)
    @modal/(.)[id]/page.tsx  intercepting route, renders detail as a modal
```

## Data and attribution

All Pokémon data and sprites come from the [PokeAPI](https://pokeapi.co). Pokémon and Pokémon character names are trademarks of Nintendo, Game Freak, and The Pokémon Company. This project is a non-commercial fan project made for learning and portfolio purposes and is not affiliated with or endorsed by those companies.

## License

Licensed under the Apache License 2.0. See [LICENSE](LICENSE) for details.
