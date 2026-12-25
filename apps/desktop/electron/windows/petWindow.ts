import path from "node:path";
import { BrowserWindow, screen } from "electron";
import { PET_FOOT_BOTTOM_OFFSET_PX } from "@squirrel/shared-types";

export const PET_WINDOW_SIZE = 128;

export function createPetWindow(): BrowserWindow {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { x, y, width, height } = primaryDisplay.workArea;

  const initialX = Math.round(x + width - PET_WINDOW_SIZE - 48);
  const initialY = Math.round(
    y + height - PET_WINDOW_SIZE + PET_FOOT_BOTTOM_OFFSET_PX
  );

  const win = new BrowserWindow({
    width: PET_WINDOW_SIZE,
    height: PET_WINDOW_SIZE,
    x: initialX,
    y: initialY,
    useContentSize: true,
    transparent: true,
    frame: false,
    thickFrame: false,
    roundedCorners: false,
    hasShadow: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    backgroundColor: "#00000000",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (process.platform === "darwin") {
    win.setAlwaysOnTop(true, "status");
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
  } else {
    win.setAlwaysOnTop(true);
  }

  if (process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void win.loadFile(path.join(__dirname, "../renderer/index.html"));
  }

  return win;
}
