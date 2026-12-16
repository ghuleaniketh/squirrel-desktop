# GitHub CI/CD Architecture

## Workflows

### 1. Continuous Integration (`.github/workflows/ci.yml`)
- **Triggers:** `push` and `pull_request` on `main`.
- **Matrix:** `ubuntu-latest`, `windows-latest`, `macos-latest` (`fail-fast: false`).
- **Steps:**
  1. `pnpm/action-setup@v4` (reads `packageManager: "pnpm@12.6.0"` from root `package.json`).
  2. `actions/setup-node@v4` with Node.js `24` and `cache: pnpm`.
  3. `pnpm install --frozen-lockfile`
  4. `pnpm typecheck`
  5. `pnpm test`
  6. `pnpm build`

### 2. Cross-Platform Packaging (`.github/workflows/package-artifacts.yml`)
- **Triggers:** Manual `workflow_dispatch` or `v*` tag push. Does **not** automatically publish a GitHub Release.
- **Matrix:**
  - `linux-x64` (`ubuntu-latest`) → `pnpm package:linux` → `squirrel-desktop-linux-x64` (`*.AppImage`)
  - `windows-x64` (`windows-latest`) → `pnpm package:win` → `squirrel-desktop-windows-x64` (`*.exe`)
  - `macos-dmg` (`macos-latest`) → `pnpm package:mac` → `squirrel-desktop-macos-universal` (`*.dmg` for `arm64` and `x64`)
- **Code Signing:** `CSC_IDENTITY_AUTO_DISCOVERY: "false"` is set for unsigned test artifacts until signing certificates are configured.

## Downloading Test Builds

1. Open the **Actions** tab in the private GitHub repository.
2. Select a completed **Package Cross-Platform Artifacts** run.
3. Download the platform-specific zip from **Artifacts** (retained for 14 days).

## Publishing Releases (Future)

Once Windows and macOS artifacts are runtime-verified and a `LICENSE` is selected, releases can be published manually by attaching the downloaded artifacts to a drafted GitHub Release for the corresponding `v*` tag.

## Build vs. Packaging vs. Runtime Verification

- **Build success (`pnpm build`):** Confirms TypeScript compilation and Vite bundling.
- **Packaging success (`electron-builder`):** Confirms the installer/AppImage/DMG archive is produced.
- **Runtime verification:** Only **Linux x64 (Arch Linux + Hyprland XWayland)** has been runtime-tested. Windows and macOS packages must be manually launched and verified on real Windows/macOS hardware before claiming runtime support.
