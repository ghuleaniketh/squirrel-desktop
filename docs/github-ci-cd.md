# GitHub CI/CD Architecture

## Workflows

### 1. Continuous Integration (`.github/workflows/ci.yml`)
- **Triggers:** `push` and `pull_request` on `main`.
- **Runtime:** `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: "true"` with `actions/checkout@v6`, `actions/setup-node@v6` (Node.js `24`), and `pnpm/action-setup@v4`.
- **Matrix:** `ubuntu-latest`, `windows-latest`, `macos-latest` (`fail-fast: false`).
- **Steps:** `pnpm install --frozen-lockfile` → `pnpm typecheck` → `pnpm test` → `pnpm build`.

### 2. Cross-Platform Packaging (`.github/workflows/package-artifacts.yml`)
- **Triggers:** Manual `workflow_dispatch` or `v*` tag push. Does **not** automatically publish a GitHub Release.
- **Matrix (`fail-fast: false`):**

| Runner | Command | Artifact Name | Output File(s) in `apps/desktop/dist/` |
|---|---|---|---|
| `ubuntu-latest` | `pnpm package:linux` | `squirrel-desktop-linux-x64` | `Squirrel-Desktop-Companion-0.4.0-x86_64.AppImage` |
| `windows-latest` | `pnpm package:win` | `squirrel-desktop-windows-x64` | `Squirrel-Desktop-Companion-Setup-0.4.0-x64.exe` |
| `macos-latest` | `pnpm package:mac` | `squirrel-desktop-macos-dmg` | `Squirrel-Desktop-Companion-0.4.0-arm64.dmg` & `Squirrel-Desktop-Companion-0.4.0-x64.dmg` (separate architecture DMGs, not a universal binary) |

- **Code Signing:** `CSC_IDENTITY_AUTO_DISCOVERY: "false"` is set for unsigned test artifacts until signing certificates are configured.

## Triggering Packaging Manually

1. Go to `https://github.com/ghuleaniketh/squirrel-desktop` → **Actions**.
2. Select **Package Cross-Platform Artifacts** in the left sidebar.
3. Click **Run workflow** → choose branch `main` → click **Run workflow**.

## Downloading Artifacts & Identifying Failures

- **Downloading:** Open the completed **Package Cross-Platform Artifacts** run, scroll to **Artifacts**, and download the zip for `squirrel-desktop-linux-x64`, `squirrel-desktop-windows-x64`, or `squirrel-desktop-macos-dmg` (retained for 14 days).
- **Identifying Failed Builds:** Because `fail-fast: false` is enabled, each OS job (`Package (linux-x64)`, `Package (windows-x64)`, `Package (macos-dmg)`) runs independently. Click any red `✗` job in the run summary to inspect its exact step logs.

## Publishing Releases (Future)

Once Windows and macOS artifacts are runtime-verified and a `LICENSE` is selected, releases can be published manually by attaching the downloaded artifacts to a drafted GitHub Release for the corresponding `v*` tag.

## Build vs. Packaging vs. Runtime Verification

- **Build success (`pnpm build`):** Confirms TypeScript compilation and Vite bundling.
- **Packaging success (`electron-builder`):** Confirms the AppImage / NSIS `.exe` / `.dmg` archive is produced with `apps/desktop/out/**/*` (including all 489 PNG assets).
- **Runtime verification:** Only **Linux x64 (Arch Linux + Hyprland XWayland)** has been runtime-tested. Windows and macOS packages must be manually launched and verified on real Windows/macOS hardware before claiming runtime support.
