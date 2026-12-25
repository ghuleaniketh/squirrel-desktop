const fs = require("node:fs");
const path = require("node:path");

/**
 * Wraps the Linux Electron binary so the AppImage launches with
 * --ozone-platform=x11 by default (required for XWayland positioning on Hyprland/Wayland).
 */
exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== "linux") {
    return;
  }

  const executableName =
    context.packager.executableName || "squirrel-desktop-companion";
  const binPath = path.join(context.appOutDir, executableName);
  const realBinPath = `${binPath}.bin`;

  if (!fs.existsSync(binPath)) {
    throw new Error(`Expected Linux binary at ${binPath}`);
  }

  fs.renameSync(binPath, realBinPath);
  const wrapper = [
    "#!/usr/bin/env bash",
    'HERE="$(dirname "$(readlink -f "$0")")"',
    `exec "$HERE/${executableName}.bin" --ozone-platform=x11 "$@"`,
    "",
  ].join("\n");
  fs.writeFileSync(binPath, wrapper, { mode: 0o755 });
};
