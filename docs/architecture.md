# Architecture

## Design Goals

1. **Reusable Core:** Keep sprite timing, animation state, and future behaviour/movement logic free of Electron and React dependencies so `@squirrel/core` can later run inside the Next.js portfolio.
2. **Strict Process Isolation:** Keep all OS/window operations in the Electron main process behind a narrow, validated `contextBridge` API.
3. **Zero Per-Frame React Re-Renders:** Drive the 64×64 `<canvas>` via `requestAnimationFrame` and imperative `AnimationPlayer` updates. React state only updates on user actions or one-shot animation transitions.
4. **Offline & Self-Contained:** Bundle synced PNG assets directly into the renderer output with relative `./` paths.

## Package Responsibilities

### `@squirrel/shared-types`
- Defines `Direction`, `AnimationDefinition`, `PlatformCapabilities`, `WindowPosition`, and `SquirrelIpcApi`.
- Acts as the single contract between main, preload, renderer, and core packages.

### `@squirrel/assets`
- Stores the synced copy of validated 64×64 RGBA PNG frames in `generated/`.
- Exposes `registry.json` (configurable frame counts, durations, loop flags, and `returnTo` targets) and path helpers (`buildFrameRelativePath`, `listAnimationFramePaths`).

### `@squirrel/core`
- **`animation/AnimationPlayer.ts`:** Accumulates `deltaMs` (clamped to avoid fast-forwarding after window suspension), supports looping, one-shot `returnTo` transitions, and optional `setLoopRange(start, end)` for holding sub-ranges (such as `grab` frames 14–16).
- **`behaviour/BehaviourConfig.ts`:** Defines `DEFAULT_AUTONOMOUS_CONFIG` (weights, cooldowns, repetition limits, speed, distance, wait/rest/sleep durations) and injectable `RandomFn` for deterministic testing.
- **`behaviour/BehaviourScheduler.ts`:** Weighted random selection with per-behaviour cooldowns, `maxConsecutive` repetition prevention, pause/resume, and `forceNext()` for development testing.
- **`movement/MovementController.ts`:** Pure TypeScript destination selection (`chooseSafeDestination`), `workArea` clamping (`clampPositionToWorkArea`), direction selection (`pickDirectionForDelta`), and sub-pixel-accurate `stepTowardDestination`.
- **`behaviour/AutonomousController.ts`:** Coordinates `BehaviourScheduler`, `MovementController`, and `AnimationPlayer` across states (`IDLE`, `WAITING`, `EXPLORING`, `RUNNING`, `LOOKING`, `CURIOUS`, `PLAYING`, `RESTING`, `SLEEPING`, `EATING`), with `interruptForInteraction()` and `resumeAfterInteraction()` enforcing interaction priority.
- **`behaviour/PersonalityConfig.ts`:** Defines `SquirrelSettings` (`schemaVersion: 1`), validates/sanitizes settings, and applies `PersonalityType` (`balanced`, `playful`, `sleepy`, `curious`) and `MovementFrequency` (`low`, `moderate`, `high`) overrides onto `DEFAULT_AUTONOMOUS_CONFIG` without separate schedulers.
- **`behaviour/ProximityReactionController.ts`:** Evaluates cursor proximity (`triggerRadiusPx: 135`, `resetRadiusPx: 185`, `cooldownMs: 12000`) while respecting M2 grab/fall/recovery and non-interruptible states (`EATING`, `SLEEPING`).
- **`speech/DialogueRegistry.ts` & `speech/SpeechBubbleController.ts`:** Data-driven offline dialogue across 19 contexts with per-category cooldowns, global minimum intervals scaled by `SpeechFrequency`, recent-message repetition prevention, and expiration.
- **`behaviour/CursorGrabStateMachine.ts`:** Coordinates `IDLE → GRABBING → HANGING → FALLING → FLOOR_FALL → RECOVERING → IDLE`.

### `apps/desktop/electron`
- **`main.ts`:** Application lifecycle, native `Menu` right-click context menu (pauses autonomous behaviour while open), `200ms` `screen.getCursorScreenPoint()` proximity sampler, and validated IPC handlers (`squirrel:get-settings`, `squirrel:update-settings`, `squirrel:reset-settings`, `squirrel:show-context-menu`, `squirrel:open-settings-window`, `squirrel:update-speech-bubble`, plus M1–M3 window/platform handlers).
- **`settingsStore.ts`:** Persists versioned settings (`schemaVersion: 1`) to `app.getPath("userData")/squirrel-settings.json`, validates/migrates on read, and falls back to defaults on missing/malformed JSON.
- **`windows/petWindow.ts`:** Configures the transparent, frameless, non-resizable `128×128` `BrowserWindow` (2× integer scale of 64×64).
- **`windows/speechWindow.ts`:** Separate `240×96` transparent, non-focusable, click-through (`setIgnoreMouseEvents(true)`) overlay window (`title: "Squirrel Speech Bubble"`) positioned above (or below near top edge) the pet window without obstructing pointer events or grab anchors.
- **`windows/settingsWindow.ts`:** Opaque, standard-framed `440×580` settings window (`alwaysOnTop: false`) loading `?view=settings`.
- **`platform.ts`:** Detects Linux native Wayland vs Linux X11/XWayland, Windows, and macOS capabilities.

### `apps/desktop/src`
- **`pet/spriteCache.ts`:** Preloads animation frames into memory as `HTMLImageElement` instances for flicker-free playback.
- **`components/SquirrelCanvas.tsx`:** Owns the `<canvas>` (`64×64` internal resolution scaled to `128×128` CSS pixels with `image-rendering: pixelated` and `ctx.imageSmoothingEnabled = false`), drives `AnimationPlayer` + `CursorGrabStateMachine`, interpolates floor drop during `FALLING`, and pauses `requestAnimationFrame` when `document.hidden` is true.
- **`hooks/useSquirrelDrag.ts`:** Distinguishes quick clicks (< `140ms`, < `4px` movement → `Wave`) from hold/drag (`>= 140ms` or `>= 4px` → `Grab`), aligns the window to `GRAB_ANCHORS[direction] * spriteScale`, and batches `setWindowPosition` IPC calls per animation frame.
- **`components/DevPanel.tsx`:** Optional HUD toggled with `D` or right-click for testing animations, directions, `grabPhase`, always-on-top, and platform diagnostics.

## Click-Through Investigation (M1 Notes)

True desktop pet click-through requires `win.setIgnoreMouseEvents(true, { forward: true })` combined with pixel/alpha hit-testing in the renderer to temporarily re-enable mouse events when the cursor enters opaque squirrel pixels. Because `forward: true` behaves inconsistently across Linux Wayland compositors and XWayland, M1 keeps the `128×128` window interactive by default to guarantee reliable dragging and clicking.

## Cross-Platform Compatibility & Reuse Audit (M5.2)

- **Shared Core (`@squirrel/core`):** Zero Electron, browser DOM (`window`/`document`), or Node.js imports in `packages/squirrel-core/src/`. Ready for direct reuse in the Next.js portfolio via `transpilePackages: ["@squirrel/core", "@squirrel/shared-types", "@squirrel/assets"]`.
- **Positioning & Cursor Coordinates:** `screen.getCursorScreenPoint()`, `workArea` clamping, and `setPosition()` work on Linux XWayland (`--ozone-platform=x11`) and are architected for Windows/macOS, while native Wayland restricts programmatic window positioning and global cursor coordinates outside Electron surfaces.
- **Transparent Windows & Always-on-Top:** `petWindow` and `speechWindow` use `transparent: true, frame: false, hasShadow: false, thickFrame: false, roundedCorners: false`. On macOS, `petWindow` uses `setAlwaysOnTop(true, "status")` and `speechWindow` uses `setAlwaysOnTop(true, "pop-up-menu")`, both with `setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false })` so they remain above ordinary app windows without intruding on full-screen spaces or system dialogs.
- **Display & Boundary Updates:** `main.ts` listens to `screen.on("display-added" | "display-removed" | "display-metrics-changed")`, re-clamps `petWindow` to the active `display.workArea`, and broadcasts `squirrel:work-area-changed` to `AutonomousController`.
- **Runtime Performance:** `syncSpeechWindowPosition()` skips hidden speech windows, proximity polling skips unchanged cursor coordinates, and `App.tsx` skips status/bubble React state updates when `DevPanel` is closed.
- **Windows / macOS Test Plan (Pending Hardware):** Verify transparent frameless rendering (no DWM/Quartz border), `GRAB_ANCHORS` cursor alignment, `screen.getCursorScreenPoint()` proximity, `Menu.popup()` positioning, and `app.getPath("userData")` persistence.
