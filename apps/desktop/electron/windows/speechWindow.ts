import path from "node:path";
import { BrowserWindow, screen, type Rectangle } from "electron";

export const SPEECH_WINDOW_WIDTH = 240;
export const SPEECH_WINDOW_HEIGHT = 96;

export function createSpeechWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: SPEECH_WINDOW_WIDTH,
    height: SPEECH_WINDOW_HEIGHT,
    title: "Squirrel Speech Bubble",
    transparent: true,
    frame: false,
    thickFrame: false,
    roundedCorners: false,
    hasShadow: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    backgroundColor: "#00000000",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.setIgnoreMouseEvents(true);
  if (process.platform === "darwin") {
    win.setAlwaysOnTop(true, "pop-up-menu");
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
  } else {
    win.setAlwaysOnTop(true);
  }

  if (process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(`${process.env.ELECTRON_RENDERER_URL}?view=speech`);
  } else {
    void win.loadFile(path.join(__dirname, "../renderer/index.html"), {
      query: { view: "speech" },
    });
  }

  return win;
}

export function positionSpeechWindow(
  speechWin: BrowserWindow,
  petBounds: Rectangle
): void {
  if (speechWin.isDestroyed()) return;
  const display = screen.getDisplayMatching(petBounds);
  const workArea = display.workArea;

  const rawX = Math.round(
    petBounds.x + petBounds.width / 2 - SPEECH_WINDOW_WIDTH / 2
  );
  const clampedX = Math.min(
    Math.max(rawX, workArea.x + 4),
    workArea.x + Math.max(4, workArea.width - SPEECH_WINDOW_WIDTH - 4)
  );

  const aboveY = petBounds.y - SPEECH_WINDOW_HEIGHT + 8;
  const belowY = petBounds.y + petBounds.height - 4;
  const targetY =
    aboveY >= workArea.y
      ? aboveY
      : Math.min(belowY, workArea.y + workArea.height - SPEECH_WINDOW_HEIGHT);

  speechWin.setPosition(clampedX, Math.round(targetY));
}
