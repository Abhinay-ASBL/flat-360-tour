# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the project

```bash
cd /Users/padidamabhinay/Desktop/Projects/flat-360-tour
npm run dev
# then open http://localhost:3000
```

For production build:
```bash
npm run build
npm run start
```

## Tech stack

- **Next.js 15** (App Router) — React framework, SSR/SSG
- **React 19 + TypeScript** — component model and type safety
- **Photo Sphere Viewer v5** (`@photo-sphere-viewer/core` + `markers-plugin`) — renders images inside a Three.js WebGL sphere; provides the 360° look-around camera
- **Three.js** — PSV's rendering backend, resolved from npm
- **npm** — package manager

## Architecture

### File layout
```
app/
  layout.tsx      — Root layout: Next.js fonts, PSV CSS, metadata, viewport
  page.tsx        — Server component → renders TourClientWrapper
  globals.css     — All styles (HUD, floor plan, bottom sheets, info card, markers)

components/
  TourClientWrapper.tsx  — 'use client' wrapper; dynamic-imports TourApp (ssr:false)
  TourApp.tsx            — Main client component: PSV init, all state, all logic
  HUD.tsx                — Top bar (room name, auto-rotate, fullscreen)
  FloorPlan.tsx          — Bottom strip with room navigation nodes
  InfoCard.tsx           — Modal shown when a blue pin is clicked
  PinSheet.tsx           — Bottom sheet: add a new pin
  EditSheet.tsx          — Bottom sheet: edit an existing pin

lib/
  types.ts        — TypeScript interfaces: Room, NavLink, Pin, Coords
  rooms.ts        — ROOMS array + ROOM_MAP lookup
  pins.ts         — localStorage helpers: loadPins, savePins, genId

public/images/    — Room panorama JPEGs (served at /images/*.jpg)
```

### Why TourApp uses dynamic import (ssr: false)
PSV creates a Three.js WebGL context on mount — it requires `window`, `document`,
and the Canvas API. These don't exist during Next.js server-side rendering, so
TourApp is loaded only in the browser via `next/dynamic` with `ssr: false`.
The `TourClientWrapper` component (marked `'use client'`) owns this dynamic import
because Next.js 15 requires `ssr: false` to live inside a Client Component.

### Data flow in TourApp.tsx

**Rooms** are defined in `lib/rooms.ts`. Each room has:
- `id`, `name`, `panorama` (path under `/public/images/`)
- `links[]` — navigation hotspots, each with a target room `id`, display `label`, and `yaw`/`pitch` in **radians**

**Pins** (user-added info points) are stored in `localStorage` under the key `tour_pins_v3`.
Each pin: `{ id, roomId, yaw, pitch, title, description, imageUrl }`.

**State in TourApp**: React `useState` drives all UI re-renders.
Shadow `useRef` copies (`currentRoomRef`, `pinsRef`, `pickModeRef`) let PSV event
handlers (which close over stale values) always read the latest state without
re-registering listeners.

**Marker HTML** is plain HTML string templates inserted by PSV's MarkersPlugin.
Two types, distinguished by `marker.data`:
- Navigation: `data: { nav: roomId }` → calls `navigateTo()`
- Info pin:   `data: { pinId }` → calls `openInfoCard()`

### Adding a new room
1. Add a JPEG to `public/images/`
2. Add an entry to the `ROOMS` array in `lib/rooms.ts` with `id`, `name`, `panorama`, and `links`
3. Add reciprocal link entries in the adjacent rooms' `links` arrays
4. Yaw values: `0` = forward, `Math.PI` = behind, `Math.PI/2` = right, `-Math.PI/2` = left
5. Pitch `-0.38` places hotspots at floor level (visible when looking slightly down)

### Marker positioning reference
- `pitch: -0.12` — default camera tilt on room load (slightly downward)
- `pitch: -0.38` — floor hotspot height (~22° below horizon)
- Yaw/pitch in PSV are always in **radians**
