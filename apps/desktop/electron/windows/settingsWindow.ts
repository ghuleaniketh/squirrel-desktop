import path from "node:path";
import { BrowserWindow } from "electron";

export function createSettingsWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 440,
    height: 580,
    minWidth: 380,
    minHeight: 460,
    title: "Squirrel Companion Settings",
    transparent: false,
    frame: true,
    alwaysOnTop: false,
    resizable: true,
    autoHideMenuBar: true,
    backgroundColor: "#141816",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(`${process.env.ELECTRON_RENDERER_URL}?view=settings`);
  } else {
    void win.loadFile(path.join(__dirname, "../renderer/index.html"), {
      query: { view: "settings" },
    });
  }

  return win;
}
