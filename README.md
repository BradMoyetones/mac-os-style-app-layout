# Flux — Automation Studio

A native-feeling desktop automation studio (in the spirit of n8n / Make) built as a
Next.js web app and designed to be packaged with Tauri. It centers on a
browser-style tab system (think VS Code / Arc) and a visual node canvas, with all
navigation and canvas rendering simulated through local state so real routing and
flow-execution logic can be injected later.

<p align="center">
  <img src="./public/image.jpg" alt="Flux — Automation Studio" width="1200" />
</p>

## What it does

- Presents a full-screen (`h-screen`) desktop shell with a macOS-style title bar.
- Lets you open, focus, duplicate, and close tabs like a browser. A pinned **Home**
  tab can never be closed; all other tabs are closable and may be opened multiple
  times.
- Renders one of three views per tab:
  - **Home** — a dashboard grid of workflow cards (icon, title, active/inactive
    status, last-edited date) that open their own tab on click.
  - **Flow Canvas** — a simulated node editor with a CSS dot-grid background,
    premium custom "widget" nodes (colored headers, icons, connection handles) and
    hand-drawn SVG connectors. No `reactflow` dependency.
  - **Release Notes** — a document-style changelog with tuned typography, similar to
    what VS Code shows after an update.
- Persists open tabs and the active tab across reloads via `localStorage`.

## Design intent

This is a layout/maquetación deliverable. Navigation and the canvas are intentionally
simulated with `useState` (via a Zustand store) and static Tailwind components so the
real routing layer (`react-router-dom`) and real flow engine (`reactflow` or similar)
can be dropped in afterwards. `react-router-dom` and `reactflow` are deliberately
**not** installed.

## Tech stack

| Concern            | Choice                                             |
| ------------------ | -------------------------------------------------- |
| Framework          | Next.js 16 (App Router) + React 19                 |
| Language           | TypeScript                                         |
| Styling            | Tailwind CSS v4 (`@theme inline` tokens)           |
| UI primitives      | shadcn/ui (Base UI) + `lucide-react` icons         |
| State + persistence| Zustand 5 with the `persist` middleware            |
| Animation          | Motion (Framer Motion) for shared-layout tab chrome|
| Desktop target     | Tauri (web app is Tauri-ready)                      |

## Theme

- Dark mode by default (the `dark` class is set on `<html>` in `app/layout.tsx`).
- OLED-leaning neutral surfaces with an Amber/Orange accent as the primary brand color.
- Color tokens, the `.dot-grid` utility, and thin native-style scrollbars are defined
  in `app/globals.css`.

## Project structure

```
app/
  layout.tsx            Root layout: fonts, metadata, dark mode, base background
  page.tsx              Mounts TabsProvider + Workspace
  globals.css           Tailwind v4 theme tokens, dot-grid utility, scrollbars
components/
  tabs/
    use-tabs.tsx         Zustand store (persisted) + useTabs/useActivePath facade + TabsProvider
    tab-bar.tsx          Browser/VS Code-style tab strip with animated active-tab chrome
    workspace.tsx        Desktop shell: title bar + tab bar + active view host
  views/
    home-view.tsx        Dashboard grid of workflow cards
    flow-canvas.tsx      Simulated node canvas (dot grid + SVG connectors)
    flow-node.tsx        Premium custom node "widget" with handles
    release-notes.tsx    Changelog document view
  ui/                    shadcn/ui components
lib/
  tab-routes.tsx         Route registry (TabRoute model) + react-router adapter
  utils.ts               cn() helper
```

## How tab routing works

- `lib/tab-routes.tsx` defines a `TabRoute` model: `path`, `title`, optional `icon`,
  `closable`, and `element` (a component type). It is shaped *like* a react-router
  route but carries tab-only metadata.
- `getRoute(path)` looks up a route; `getTabIcon(path)` always returns a renderable
  icon, falling back to `FALLBACK_ICON` when a route has none.
- `components/tabs/use-tabs.tsx` holds the open tabs in a Zustand store:
  - Each open tab is `{ id, path }`. Duplicates share a `path` but have unique `id`s.
  - `openTab(path, { focusExisting })` opens or focuses a tab. Non-closable routes
    (Home) focus the existing instance; closable routes open new instances by default.
  - `activateTab(id)` and `closeTab(id)` manage focus and removal (closing the active
    tab activates its left neighbour).
  - The `persist` middleware stores only `tabs` + `activeId` under the
    `Flux.tabs.v1` key. `skipHydration: true` keeps SSR deterministic; the client
    rehydrates once from `TabsProvider`. A `merge`/`sanitize` pass drops stale routes
    and guarantees a Home tab on restore.

## Migrating to react-router-dom

The code is structured so the swap is mechanical:

1. Install `react-router-dom`.
2. Use `toRouteObjects()` from `lib/tab-routes.tsx` to feed `createBrowserRouter`.
   Note that `TabRoute[]` is **not** `RouteObject[]` (it has extra metadata, and its
   `element` is a component *type*). `toRouteObjects()` maps `element` onto the
   `Component` field and strips tab-only metadata so the types line up without casts.
3. Replace the derived `activePath` with the router `location`, and replace
   `openTab(path)` calls with `navigate(path)`. The tab bar UI stays unchanged.

```ts
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { toRouteObjects } from '@/lib/tab-routes'

const router = createBrowserRouter([
  {
    path: '/',
    Component: RootLayout, // renders <TabBar /> + <Outlet />
    children: toRouteObjects(),
  },
])
```

## Getting started

```bash
pnpm install
pnpm dev
```

Then open the printed local URL.

### Scripts

| Script        | Description              |
| ------------- | ------------------------ |
| `pnpm dev`    | Start the dev server     |
| `pnpm build`  | Production build         |
| `pnpm start`  | Run the production build |
| `pnpm lint`   | Lint with ESLint         |
