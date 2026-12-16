# Linux Release & AppImage Guide

## Building the AppImage

From the `squirrel-desktop` repository root:

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm package:linux
```

*(If `electron-builder` cannot reach GitHub quickly and `appimage-12.0.1` is pre-cached, pass `APPIMAGE_TOOLS_PATH="$HOME/.cache/electron-builder/appimage/appimage-12.0.1"` and `-c.electronDist=node_modules/electron/dist`.)*

This runs `pnpm build` (TypeScript + `electron-vite build`) and invokes `electron-builder --linux AppImage --x64` inside `apps/desktop`.

Output artifact:
- `apps/desktop/dist/Squirrel-Desktop-Companion-0.4.0-x64.AppImage`

## Launching the AppImage

Make the AppImage executable and run it from any directory:

```bash
chmod +x Squirrel-Desktop-Companion-0.4.0-x64.AppImage
./Squirrel-Desktop-Companion-0.4.0-x64.AppImage
```

### Wayland / Hyprland Users

On Wayland compositors (including Hyprland), launch with XWayland (`--ozone-platform=x11`) so programmatic window positioning (`moveWindowBy` / `setWindowPosition`), autonomous exploration, cursor-grab dragging, and global cursor proximity work:

```bash
./Squirrel-Desktop-Companion-0.4.0-x64.AppImage --ozone-platform=x11
```

If your Hyprland config applies a global border or rounding to floating windows, add a scoped Lua rule in `~/.config/hypr/custom/rules.lua` (Hyprland 0.55+):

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

### Sandboxing Note on Some Linux Distributions

If your Linux kernel/distro restricts unprivileged user namespaces (for example Ubuntu 24.04+ AppArmor profiles), pass `--no-sandbox` if the AppImage fails to launch with a SUID sandbox error.

## Verification Checklist

1. Confirm `apps/desktop/dist/Squirrel-Desktop-Companion-*.AppImage` exists and is `x86-64` ELF executable.
2. Launch from a directory outside the repository (e.g. `/tmp`).
3. Verify all 489 assets load (`DevPanel` via `D` key).
4. Verify animations (`idle`, `walk`, `run`, `eat`, `sleep`, `wave`), cursor grab/release, autonomous movement, speech bubbles, and settings persistence across restarts.
