# Squirrel Desktop Companion

An offline, cross-platform desktop companion featuring an autonomous 64×64 pixel-art squirrel that lives on your desktop. Built as a pnpm monorepo with Electron, React, TypeScript, and Vite, with a framework-agnostic core (`@squirrel/core`) designed for future reuse in the Next.js portfolio.

> **Current Phase:** **M5.2 — Git, Private GitHub Repository & CI/CD Preparation**

## Overview

Squirrel Desktop Companion lives directly on your desktop as a transparent, always-on-top pixel-art squirrel powered by 488 validated 64×64 sprite frames (+ 1 acorn object). It runs completely offline with zero external APIs, accounts, or backend services.

## Features

- **Autonomous Behaviour Engine:** Explores the desktop, walks, runs, looks around, acts curious, sits, sleeps, jumps, waves, laughs, celebrates, and eats an acorn from its built-in belly pocket.
- **Cursor Grab & Physics:** Hold and drag the squirrel by its paws (`GRAB_ANCHORS`), swing/hang from the cursor, and release to watch it fall to the desktop floor, sprawl, and recover.
- **Contextual Speech Bubbles:** Offline dialogue across 19 contexts rendered in a separate click-through overlay window.
- **Cursor Proximity Reactions:** Notices nearby cursor movement and reacts naturally without interrupting `Grab`, `Eat`, or `Sleep`.
- **Personality & Persistent Settings:** Right-click the squirrel for a native context menu and Settings window (`Balanced`, `Playful`, `Sleepy`, `Curious`; `Low/Moderate/High` movement; `Minimal/Normal/Frequent` speech) persisted in Electron `userData`.

## Screenshots

- Preview screenshots can be captured from the running desktop window or generated in `squirrel-assets` HTML playground (`index.html`). *(No screenshot files are committed in this repository.)*

## Architecture

```text
squirrel-desktop/
├── apps/
│   └── desktop/                  # Electron + React + Vite desktop app
│       ├── electron/             # Main process, preload bridge, platform detection
│       └── src/                  # Canvas renderer, sprite cache, drag hook, dev HUD
├── packages/
│   ├── shared-types/             # Shared TypeScript contracts & IPC interface
│   ├── squirrel-assets/          # Synced 64×64 PNGs + configurable registry.json
│   └── squirrel-core/            # Framework-agnostic animation, movement & behaviour engine
├── scripts/
│   └── sync-assets.mjs           # Syncs validated assets from ../squirrel-assets
└── docs/
    ├── architecture.md
    └── development-roadmap.md
```

## Technology Stack

- **Desktop runtime:** Electron (`^35.0.2`)
- **Frontend:** React (`^19.0.0`)
- **Language:** TypeScript (`^5.8.2`)
- **Bundler:** `electron-vite` (`^3.1.0`) + Vite (`^6.2.2`)
- **Package manager:** `pnpm` workspaces
- **Rendering:** HTML5 `<canvas>` with `image-rendering: pixelated` and `imageSmoothingEnabled = false`

## Development Setup

```bash
# 1. Install workspace dependencies
pnpm install

# 2. (Optional) Re-sync validated assets from ../squirrel-assets/generated
pnpm sync-assets

# 3. Start Electron + Vite in development mode
pnpm dev
```

### Linux (Wayland / Hyprland) Note

Electron 35 defaults to native Wayland when `WAYLAND_DISPLAY` is active. Under native Wayland, the compositor restricts programmatic window positioning (`BrowserWindow.setPosition`), which prevents pointer-based dragging from moving the window.

To enable window positioning and dragging on a Wayland compositor via XWayland:

```bash
pnpm --filter @squirrel/desktop exec electron-vite dev -- --ozone-platform=x11
```

If your Hyprland configuration sets a global `general:border_size` or `decoration:rounding`, Hyprland will draw a compositor border around floating Electron windows. To remove the border only for Squirrel Desktop Companion without changing your global theme, add a scoped Lua window rule (Hyprland 0.55+) to `~/.config/hypr/custom/rules.lua`:

```lua
hl.window_rule({
    match = {
        title = "^Squirrel Desktop Companion$",
    },
    border_size = 0,
    rounding = 0,
    decorate = false,
    no_shadow = true,
})
```

## Linux Installation & AppImage Launch

1. Download `Squirrel-Desktop-Companion-0.4.0-x64.AppImage` (or build locally with `pnpm package:linux`).
2. Make it executable and run it from any directory:

```bash
chmod +x Squirrel-Desktop-Companion-0.4.0-x64.AppImage
./Squirrel-Desktop-Companion-0.4.0-x64.AppImage
```

On **Wayland / Hyprland**, pass `--ozone-platform=x11` so XWayland enables programmatic window positioning, autonomous movement, cursor-grab dragging, and desktop-wide cursor proximity:

```bash
./Squirrel-Desktop-Companion-0.4.0-x64.AppImage --ozone-platform=x11
```

See [`docs/linux-release.md`](docs/linux-release.md) for Linux AppImage build, verification, and troubleshooting details (including `--no-sandbox` on kernels with restricted user namespaces), and [`docs/windows-macos-installation.md`](docs/windows-macos-installation.md) for Windows and macOS installation instructions.

## Production Build

```bash
# Run TypeScript checks across all packages
pnpm typecheck

# Build all packages and the Electron app
pnpm build

# Launch the production build
pnpm --filter @squirrel/desktop exec electron out/main/index.js
```

## Controls (M1 / M2 / M3)

- **Autonomous Mode:** Enabled at launch (`HIGH` movement frequency, `BALANCED` personality). Toggle `Auto: ON/OFF`, `Pause/Resume`, or force any behaviour (`explore`, `run`, `look`, `curious`, `sit`, `sleep`, `jump`, `playful`, `eat`) from the Dev HUD (`D` or right-click).
- **Quick Click:** Left-click quickly (`< 140ms`, `< 4px` move) to trigger a one-shot `Wave` (interrupts autonomous behaviour and resumes afterwards)
- **Grab & Hang:** Press and hold (`>= 140ms`) or drag (`>= 4px`) to trigger `Grab` → `Hang` (loops frames 14–16 with paws aligned to the cursor via `GRAB_ANCHORS` from `@squirrel/assets`)
- **Release:** Release the mouse button to trigger `Air Fall` (drops to display floor) → `Floor Fall` → `Recovery` → `Idle` → resumes autonomous behaviour
- **Animations:** `1` (Idle), `2` (Walk), `3` (Wave), `4` (Run) — manual animation selection pauses autonomous mode
- **Directions:** Arrow keys or `W` / `A` / `S` / `Shift+D` (`front`, `back`, `left`, `right`)
- **Right-Click Context Menu:** Opens native menu (`Settings`, `Pause/Resume Autonomous`, `Speech Bubbles On/Off`, `Movement Frequency`, `Personality`, `About`, `Quit`) without triggering grab or wave.
- **Speech Bubbles:** Contextual offline dialogue rendered in a separate click-through overlay window (`Speech Bubbles: ON`, `Frequent` by default).
- **Cursor Proximity:** Notices the cursor when nearby (subject to cooldowns and never interrupting `Grab`, `Eat`, or `Sleep`). On native Wayland, `screen.getCursorScreenPoint()` only updates over Electron surfaces; XWayland (`--ozone-platform=x11`) provides full desktop proximity.
- **Dev HUD:** Press `D` to toggle the developer panel (live autonomous state, `grabPhase`, speech bubble, proximity, `Speak` / `Prox` triggers).
- **Always on Top:** Press `T`
- **Quit:** Press `Q` or `Esc`

## Testing

```bash
# Run TypeScript checks across all packages
pnpm typecheck

# Run @squirrel/core unit tests
pnpm test
```

## Asset Synchronization

Validated source assets live in the sibling `../squirrel-assets/generated/` directory and are never modified or referenced by absolute path at runtime.

Run `pnpm sync-assets` (or set `SQUIRREL_ASSETS_SRC=/path/to/generated`) to copy and verify all PNG frames against `packages/squirrel-assets/registry.json`. At build time, `electron-vite` bundles `packages/squirrel-assets/generated/` into `out/renderer/` so the packaged app works completely offline.

## Adding a New Animation

1. Ensure validated 64×64 PNG frames exist in `packages/squirrel-assets/generated/<id>/<direction>/frame_01.png` (via `pnpm sync-assets`).
2. Add an entry to `packages/squirrel-assets/registry.json` specifying `id`, `label`, `frameCount`, `frameDurationMs`, `loop`, `directions`, and optional `returnTo`.
3. Add the animation ID to `M1_ANIMATION_IDS` (or future behaviour state mappings) if you want it exposed in the HUD.

## Platform Support & Known Limitations

| Platform | Status | Notes |
|---|---|---|
| **Arch Linux (Hyprland)** | Tested (M1) | Transparent frameless `128×128` floating window verified. Native Wayland blocks `setPosition` dragging; XWayland (`--ozone-platform=x11`) supports positioning. Always-on-top across workspaces requires compositor window rules (e.g. `pin`). |
| **Windows** | Architected, untested | `platform.ts` abstraction ready; requires testing on Windows. |
| **macOS** | Architected, untested | `platform.ts` abstraction ready; requires testing on macOS. |

- **Click-through:** Intentionally deferred in M1 to avoid locking the user out of dragging/clicking. See [`docs/architecture.md`](docs/architecture.md) for the planned hit-test approach.
