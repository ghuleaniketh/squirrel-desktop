# Changelog

All notable changes to **Squirrel Desktop Companion** are documented in this file.

## [0.4.0] - 2026-12-14 (M4 + M5.1)

### Added — M5.1 Linux Release & Packaging
- Configured `electron-builder` (`apps/desktop/electron-builder.yml`) for Linux `x64` AppImage packaging (`Squirrel-Desktop-Companion-0.4.0-x64.AppImage`).
- Added `pnpm package:linux` script at workspace and desktop package levels.
- Added 256×256 crisp pixel-art application icon (`apps/desktop/build/icon.png`) derived from the validated `idle/front/frame_01.png` sprite.
- Added `CHANGELOG.md` and `docs/linux-release.md`.

### Added — M4 Personality & Desktop User Experience
- **Pet Context Menu:** Native Electron right-click menu (`Settings`, `Pause/Resume Autonomous Behaviour`, `Speech Bubbles`, `Movement Frequency`, `Personality`, `About`, `Quit`).
- **Speech System:** `SpeechBubbleController` and `DIALOGUE_REGISTRY` in `@squirrel/core` (19 contextual categories, cooldowns, global minimum intervals, anti-repetition) rendered in a separate click-through overlay window (`speechWindow.ts`).
- **Proximity Reactions:** `ProximityReactionController` (`look`, `curious`, `wave` + contextual speech) with hysteresis, cooldowns, and interaction priority.
- **Personality & Preferences:** `PersonalityConfig` (`Balanced`, `Playful`, `Sleepy`, `Curious`; `Low/Moderate/High` movement; `Minimal/Normal/Frequent` speech) and opaque `SettingsView` window.
- **Persistence:** Versioned `SettingsStore` (`schemaVersion: 1`) saved in Electron `userData` (`squirrel-settings.json`).

## [0.3.0] - 2026-12-14 (M3)

### Added — Autonomous Behaviour Engine
- Weighted `BehaviourScheduler` (`explore: 35`, `look: 15`, `run: 10`, `curious: 10`, `sit: 10`, `sleep: 5`, `jump: 5`, `playful: 5`, `eat: 5`) with cooldowns and repetition prevention.
- `MovementController` (`workArea`-safe destinations, direction selection, sub-pixel accumulation).
- `AutonomousController` coordinating `IDLE`, `WAITING`, `EXPLORING`, `RUNNING`, `LOOKING`, `CURIOUS`, `PLAYING`, `RESTING`, `SLEEPING`, and non-interruptible `EATING` (with `EAT_ACORN_TRACK` + `objects/acorn.png`).
- `DevPanel` autonomous controls and unit test suite in `@squirrel/core`.

## [0.2.0] - 2026-12-14 (M2)

### Added — Cursor Grab Interaction
- `CursorGrabStateMachine` (`IDLE → GRABBING → HANGING → FALLING → FLOOR_FALL → RECOVERING → IDLE`).
- Cursor-aligned window positioning via `GRAB_ANCHORS` (`@squirrel/assets`) and smooth floor drop on release.
- Preserved quick-click `Wave` vs hold/drag `Grab`.

## [0.1.0] - 2026-12-14 (M1)

### Added — Cross-Platform Desktop Foundation
- `pnpm` workspace monorepo (`@squirrel/shared-types`, `@squirrel/assets`, `@squirrel/core`, `@squirrel/desktop`).
- Transparent, frameless `128×128` Electron window with `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- `AnimationPlayer` and crisp nearest-neighbour `<canvas>` rendering for 64×64 pixel-art sprites.
- Synced 489 validated PNG assets from `squirrel-assets`.
