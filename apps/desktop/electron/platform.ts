import type { DisplayPlatform, PlatformCapabilities } from "@squirrel/shared-types";

export function isWaylandSession(): boolean {
  return (
    process.platform === "linux" &&
    (process.env.XDG_SESSION_TYPE === "wayland" ||
      Boolean(process.env.WAYLAND_DISPLAY))
  );
}

export function isRunningNativeWayland(): boolean {
  if (process.platform !== "linux") return false;
  if (!isWaylandSession()) return false;

  const forcedX11 =
    process.argv.some((arg) => arg === "--ozone-platform=x11") ||
    process.env.ELECTRON_OZONE_PLATFORM_HINT === "x11";

  return !forcedX11;
}

export function detectPlatformCapabilities(): PlatformCapabilities {
  if (process.platform === "linux") {
    const waylandSession = isWaylandSession();
    const nativeWayland = isRunningNativeWayland();
    const platform: DisplayPlatform = nativeWayland
      ? "linux-wayland"
      : "linux-x11";

    const notes: string[] = [];
    if (waylandSession && !nativeWayland) {
      notes.push(
        "Running via XWayland inside a Wayland session; window positioning works within XWayland bounds, while compositor rules may govern always-on-top."
      );
    } else if (nativeWayland) {
      notes.push(
        "Running on native Wayland; compositor restricts programmatic window positioning (setPosition) and xdg-shell does not guarantee always-on-top."
      );
    } else {
      notes.push("Running on Linux X11.");
    }

    return {
      platform,
      sessionType: process.env.XDG_SESSION_TYPE ?? "unknown",
      supportsAlwaysOnTop: !nativeWayland,
      supportsWindowPositioning: !nativeWayland,
      supportsTransparency: true,
      supportsClickThrough: true,
      notes,
    };
  }

  if (process.platform === "win32") {
    return {
      platform: "windows",
      sessionType: "win32",
      supportsAlwaysOnTop: true,
      supportsWindowPositioning: true,
      supportsTransparency: true,
      supportsClickThrough: true,
      notes: ["Windows platform abstraction; unverified until tested on Windows."],
    };
  }

  if (process.platform === "darwin") {
    return {
      platform: "macos",
      sessionType: "quartz",
      supportsAlwaysOnTop: true,
      supportsWindowPositioning: true,
      supportsTransparency: true,
      supportsClickThrough: true,
      notes: ["macOS platform abstraction; unverified until tested on macOS."],
    };
  }

  return {
    platform: "unknown",
    sessionType: process.platform,
    supportsAlwaysOnTop: false,
    supportsWindowPositioning: false,
    supportsTransparency: false,
    supportsClickThrough: false,
    notes: [`Unsupported platform: ${process.platform}`],
  };
}
