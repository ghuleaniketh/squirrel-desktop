# Development Roadmap

## M1 — Cross-Platform Desktop Foundation (Current)

- [x] Monorepo setup (`pnpm` workspaces, TypeScript, `electron-vite`, React)
- [x] Validated asset sync pipeline (`scripts/sync-assets.mjs` + `registry.json`)
- [x] Framework-agnostic `AnimationPlayer` in `@squirrel/core`
- [x] Transparent, frameless, `128×128` desktop window with strict preload security
- [x] Pixel-crisp `<canvas>` rendering for `idle`, `walk`, and `wave` across all 4 directions
- [x] Pointer-threshold dragging + click-to-wave + keyboard/HUD test controls
- [x] Linux + Hyprland runtime verification and Wayland/XWayland documentation

## M3 — Autonomous Behaviour Engine (Completed)

- [x] Weighted `BehaviourScheduler` (`explore: 35`, `look: 15`, `run: 10`, `curious: 10`, `sit: 10`, `sleep: 5`, `jump: 5`, `playful: 5`, `eat: 5`) with cooldowns & repetition prevention
- [x] `MovementController` (`workArea`-safe destinations, direction selection, smooth `requestAnimationFrame` movement with throttled IPC)
- [x] `AutonomousController` state machine (`IDLE`, `WAITING`, `EXPLORING`, `RUNNING`, `LOOKING`, `CURIOUS`, `PLAYING`, `RESTING`, `SLEEPING`, `EATING`)
- [x] Eat v3 acorn overlay rendering (`objects/acorn.png` + `EAT_ACORN_TRACK`)
- [x] Interaction priority: M2 cursor grab & quick-click Wave interrupt autonomous decisions and resume cleanly
- [x] `DevPanel` autonomous controls (`Auto: ON/OFF`, `Pause/Resume`, force behaviour, destination & state readout)

## M4 — Personality & Desktop User Experience (Completed)

- [x] Native Electron right-click context menu (`Settings`, `Pause/Resume`, `Speech Bubbles`, `Movement Frequency`, `Personality`, `About`, `Quit`)
- [x] `SpeechBubbleController` + `DialogueRegistry` (19 contexts, cooldowns, anti-repetition, frequency scaling) + click-through `speechWindow` overlay
- [x] `ProximityReactionController` (`look`, `curious`, `wave` + speech) with hysteresis, cooldowns, and M2/Eat/Sleep priority respect
- [x] `PersonalityConfig` (`Balanced`, `Playful`, `Sleepy`, `Curious`; `Low/Moderate/High` movement; `Minimal/Normal/Frequent` speech)
- [x] Opaque `SettingsView` window + versioned `SettingsStore` (`userData/squirrel-settings.json`)

## M5.1 — Linux Release & Packaging (Completed)

- [x] Release readiness audit (`489` PNGs bundled in `out/renderer/`, zero hardcoded paths, offline-ready)
- [x] `electron-builder` Linux `x64` AppImage configuration (`Squirrel-Desktop-Companion-0.4.0-x64.AppImage`)
- [x] `pnpm package:linux` script, `CHANGELOG.md`, and `docs/linux-release.md`

## M5.4 — macOS Runtime Optimization & Animation Refinement (Completed Locally)

- [x] macOS window levels (`"status"` for pet, `"pop-up-menu"` for speech) + `setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false })`
- [x] Display-change listeners (`display-added`, `display-removed`, `display-metrics-changed`) + `squirrel:work-area-changed` sync
- [x] Runtime IPC & React render optimizations (skip hidden speech repositioning, cursor-delta proximity polling, DevPanel-gated React state)
- [x] Full-body hanging & release continuity (`grab` v2 + `fall` v2 synced from `squirrel-assets`)
- [ ] Manual runtime verification on actual macOS hardware

- [x] Local Git repository initialized on `main` with hardened `.gitignore`
- [x] Cross-platform `electron-builder` targets (`AppImage` x64, Windows `nsis` x64, macOS `dmg` arm64/x64)
- [x] GitHub Actions workflows (`.github/workflows/ci.yml` and `.github/workflows/package-artifacts.yml`) + `docs/github-ci-cd.md`
- [x] `@squirrel/core` zero-Electron/DOM/Node reuse audit
- [ ] Select `LICENSE`, create private GitHub repository, and push `main` (pending user approval)
- [ ] Runtime verification on Windows & macOS hardware + Next.js portfolio integration
