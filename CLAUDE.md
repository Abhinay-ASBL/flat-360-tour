# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the project

The app **must be served over HTTP** — WebGL (Three.js/PSV) blocks loading local images over `file://`. Start a local server:

```bash
cd /Users/padidamabhinay/Desktop/Projects/flat-360-tour
python3 -m http.server 8080
# then open http://localhost:8080
```

There is no build step, bundler, or package.json. All dependencies load from jsDelivr CDN at runtime via an ES module importmap in `index.html`.

## Architecture

### Technology stack
- **Photo Sphere Viewer v5** (`@photo-sphere-viewer/core` + `markers-plugin`) — renders images inside a Three.js WebGL sphere; provides the 360° look-around camera
- **Three.js** — PSV's rendering backend, resolved via importmap
- No framework, no bundler — plain HTML/CSS/JS ES modules

### File layout
```
index.html      — All DOM structure + PSV importmap + CDN CSS links
css/style.css   — All styles (HUD, floor plan, bottom sheets, info card, marker animations)
js/tour.js      — All application logic (ES module, type="module")
images/         — Room photos served as panorama backgrounds
```

### How the 360° viewer works
PSV loads each room's `.jpg` file as an equirectangular texture mapped to the inside of a WebGL sphere. The camera sits at the center; dragging rotates the camera. Images are **flat rectangular photos** (not true 360° panoramas), so they are stretched to fill the sphere — this is intentional for the immersive feel.

### Data flow in `js/tour.js`

**Rooms** are defined in the `ROOMS` array at the top of the file. Each room has:
- `id`, `name`, `panorama` (image path)
- `links[]` — navigation hotspots, each with a target room `id`, display `label`, and `yaw`/`pitch` in **radians**

`ROOM_MAP` is a lookup object derived from `ROOMS` for O(1) access by id.

**Pins** (user-added info points) are stored in `localStorage` under the key `tour_pins_v3`. Each pin has `{ id, roomId, yaw, pitch, title, description, imageUrl }`. Yaw/pitch are stored in **radians**.

**Markers** are PSV marker objects. Two types exist, distinguished by their `data` property:
- Navigation: `data: { nav: roomId }` → calls `navigateTo()`
- Info pin: `data: { pinId }` → calls `openInfoCard()`

The `allMarkers(roomId)` function combines both types and is called via `mp.setMarkers()` whenever the room changes or pins are modified.

### UI panels and state
All overlay panels (pick mode, pin sheet, edit sheet, info card) toggle visibility with `show(el)` / `hide(el)` which add/remove the `hidden` CSS class. The `closeAll()` function hides all panels at once (called before navigation and on Escape).

`pickMode` (boolean) gates the PSV `click` event handler so panorama clicks only register coordinates during active pick mode.

`busyNav` (boolean) prevents overlapping room transitions.

### Adding a new room
1. Add a JPEG to `images/`
2. Add an entry to the `ROOMS` array in `js/tour.js` with `id`, `name`, `panorama`, and `links`
3. Add reciprocal link entries in the adjacent rooms' `links` arrays
4. Yaw values: `0` = forward, `Math.PI` = behind, `Math.PI/2` = right, `-Math.PI/2` = left
5. Pitch `-0.38` places hotspots at floor level (visible when looking slightly down)

### Marker positioning reference
- `pitch: -0.12` — default camera tilt on room load (slightly downward)
- `pitch: -0.38` — floor hotspot height (~22° below horizon)
- Yaw/pitch in PSV are always in **radians** in JavaScript; conversion helpers `r2d` and `d2r` exist in `tour.js`
