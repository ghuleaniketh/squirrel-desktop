# Windows & macOS Installation Guide

This guide explains how to install Squirrel Desktop Companion using the prebuilt GitHub Actions artifacts.

> **Note:** These are currently unsigned builds. Windows SmartScreen and macOS Gatekeeper may display security warnings. Linux has been runtime-tested; Windows and macOS still require testing on actual devices.

## 1. Download the installers

1. Visit the [GitHub Actions packaging workflow](https://github.com/ghuleaniketh/squirrel-desktop/actions/workflows/package-artifacts.yml).
2. Open the latest successful **Package Cross-Platform Artifacts** run.
3. Scroll to the **Artifacts** section.
4. Download the appropriate ZIP:
   - `squirrel-desktop-windows-x64`
   - `squirrel-desktop-macos-dmg`
5. Extract the downloaded ZIP.

Workflow artifacts are retained for 14 days.

## 2. Windows 10 / 11 (x64)

### Installation

1. Download and extract `squirrel-desktop-windows-x64`.
2. Run `Squirrel-Desktop-Companion-Setup-0.4.0-x64.exe`.
3. Follow the installation prompts.
4. Launch Squirrel Desktop Companion from the Start menu.

### Windows SmartScreen warning

The current installer is unsigned, so Windows may display a SmartScreen warning.

1. Verify that you downloaded the installer from this official repository.
2. Select **More info**.
3. Select **Run anyway** only if you trust the source and intend to run this build.

### Uninstallation

Go to **Settings → Apps → Installed apps**, find Squirrel Desktop Companion, and select Uninstall.

## 3. macOS

Two separate DMG builds are generated.

| Mac architecture | Installer |
|---|---|
| Apple Silicon (M1, M2, M3, M4, etc.) | `Squirrel-Desktop-Companion-0.4.0-arm64.dmg` |
| Intel Mac | `Squirrel-Desktop-Companion-0.4.0-x64.dmg` |

### Installation

1. Download and extract `squirrel-desktop-macos-dmg`.
2. Open the appropriate `.dmg` file.
3. Drag Squirrel Desktop Companion into Applications if the installer presents the standard drag-to-Applications layout.
4. Eject the mounted installer volume.
5. Open the application from Applications.

**Important:** Select the ARM64 version for Apple Silicon and x64 for Intel Macs.

### macOS Gatekeeper warning

The current builds are not signed or notarized, so macOS may block the first launch.

If you trust the downloaded build:

1. Try opening **Squirrel Desktop Companion** from **Applications** once and dismiss the warning. (Note: **macOS 15+ no longer allows the Control-click → Open bypass** for unsigned apps.)
2. Open **System Settings → Privacy & Security**, scroll to the Security section, and click **Open Anyway**.
3. If macOS says the app is **"damaged"** and cannot be opened, clear the quarantine attribute in Terminal and try again:

```bash
xattr -cr "/Applications/Squirrel Desktop Companion.app"
```

Do not disable Gatekeeper globally.

### Uninstallation

Quit the application and remove Squirrel Desktop Companion from the Applications folder.

## 4. Troubleshooting

- **Installer missing:** Check that the corresponding GitHub Actions packaging job completed successfully.
- **Windows installation blocked:** Verify the source and inspect Windows Security's protection history.
- **macOS incompatible application:** Ensure you selected the correct ARM64 or Intel installer.
- **Application crashes:** Report your operating system version, CPU architecture and error details in a GitHub issue.

## 5. Building locally

From the repository root:

```bash
pnpm install
pnpm typecheck
pnpm test

# Windows x64
pnpm package:win

# macOS ARM64 + Intel
pnpm package:mac
```

Installers are generated inside `apps/desktop/dist/`.

For reliable platform packaging, run each command on its matching operating system.
