import { app, BrowserWindow, dialog, ipcMain, Menu, screen } from "electron";
import type {
  MovementFrequency,
  PersonalityType,
  SpeechBubbleState,
  SquirrelSettings,
} from "@squirrel/shared-types";
import { detectPlatformCapabilities } from "./platform.js";
import { SettingsStore } from "./settingsStore.js";
import { createPetWindow, PET_WINDOW_SIZE } from "./windows/petWindow.js";
import { createSettingsWindow } from "./windows/settingsWindow.js";
import {
  createSpeechWindow,
  positionSpeechWindow,
} from "./windows/speechWindow.js";

let mainWindow: BrowserWindow | null = null;
let speechWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let settingsStore: SettingsStore | null = null;
let proximityTimer: NodeJS.Timeout | null = null;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function broadcastSettings(settings: SquirrelSettings): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send("squirrel:settings-changed", settings);
    }
  }
}

function syncSpeechWindowPosition(): void {
  if (
    !mainWindow ||
    mainWindow.isDestroyed() ||
    !speechWindow ||
    speechWindow.isDestroyed() ||
    !speechWindow.isVisible()
  ) {
    return;
  }
  positionSpeechWindow(speechWindow, mainWindow.getBounds());
}

function clampPetWindowToDisplay(): void {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const bounds = mainWindow.getBounds();
  const display = screen.getDisplayMatching(bounds);
  const workArea = display.workArea;

  const minX = workArea.x;
  const minY = workArea.y;
  const maxX = workArea.x + Math.max(0, workArea.width - bounds.width);
  const maxY = workArea.y + Math.max(0, workArea.height - bounds.height);

  const nextX = clamp(bounds.x, minX, maxX);
  const nextY = clamp(bounds.y, minY, maxY);
  if (nextX !== bounds.x || nextY !== bounds.y) {
    mainWindow.setPosition(nextX, nextY);
    syncSpeechWindowPosition();
  }
  mainWindow.webContents.send("squirrel:work-area-changed", workArea);
}

function openOrFocusSettingsWindow(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }
  settingsWindow = createSettingsWindow();
  settingsWindow.on("closed", () => {
    settingsWindow = null;
  });
}

function showPetContextMenu(): void {
  if (!mainWindow || mainWindow.isDestroyed() || !settingsStore) return;
  const settings = settingsStore.get();
  mainWindow.webContents.send("squirrel:menu-action", "menu-open");

  const movementItems: { label: string; value: MovementFrequency }[] = [
    { label: "High", value: "high" },
    { label: "Moderate", value: "moderate" },
    { label: "Low", value: "low" },
  ];

  const personalityItems: { label: string; value: PersonalityType }[] = [
    { label: "Balanced", value: "balanced" },
    { label: "Playful", value: "playful" },
    { label: "Sleepy", value: "sleepy" },
    { label: "Curious", value: "curious" },
  ];

  const menu = Menu.buildFromTemplate([
    {
      label: "Settings...",
      click: () => openOrFocusSettingsWindow(),
    },
    {
      label: settings.autonomousEnabled
        ? "Pause Autonomous Behaviour"
        : "Resume Autonomous Behaviour",
      click: () => {
        if (!settingsStore) return;
        const updated = settingsStore.update({
          autonomousEnabled: !settings.autonomousEnabled,
        });
        broadcastSettings(updated);
      },
    },
    {
      label: "Speech Bubbles",
      type: "checkbox",
      checked: settings.speechEnabled,
      click: (item) => {
        if (!settingsStore) return;
        const updated = settingsStore.update({
          speechEnabled: item.checked,
        });
        broadcastSettings(updated);
      },
    },
    { type: "separator" },
    {
      label: "Movement Frequency",
      submenu: movementItems.map((item) => ({
        label: item.label,
        type: "radio",
        checked: settings.movementFrequency === item.value,
        click: () => {
          if (!settingsStore) return;
          const updated = settingsStore.update({
            movementFrequency: item.value,
          });
          broadcastSettings(updated);
        },
      })),
    },
    {
      label: "Personality",
      submenu: personalityItems.map((item) => ({
        label: item.label,
        type: "radio",
        checked: settings.personality === item.value,
        click: () => {
          if (!settingsStore) return;
          const updated = settingsStore.update({ personality: item.value });
          broadcastSettings(updated);
        },
      })),
    },
    { type: "separator" },
    {
      label: "About",
      click: () => {
        void dialog.showMessageBox({
          type: "info",
          title: "About Squirrel Desktop Companion",
          message: "Squirrel Desktop Companion v0.4.0 (M4)",
          detail:
            "Offline pixel-art desktop companion built with Electron, React, TypeScript, and @squirrel/core.",
        });
      },
    },
    {
      label: "Quit",
      click: () => app.quit(),
    },
  ]);

  menu.popup({
    window: mainWindow,
    callback: () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("squirrel:menu-action", "menu-close");
      }
    },
  });
}

function startProximityPolling(): void {
  if (proximityTimer) return;
  let lastCursorX = Number.NaN;
  let lastCursorY = Number.NaN;
  let wasNear = false;

  proximityTimer = setInterval(() => {
    if (
      !mainWindow ||
      mainWindow.isDestroyed() ||
      !mainWindow.isVisible() ||
      !settingsStore?.get().proximityEnabled
    ) {
      return;
    }

    const cursor = screen.getCursorScreenPoint();
    if (cursor.x === lastCursorX && cursor.y === lastCursorY) {
      return;
    }
    lastCursorX = cursor.x;
    lastCursorY = cursor.y;

    const bounds = mainWindow.getBounds();
    const petCenterX = bounds.x + bounds.width / 2;
    const petCenterY = bounds.y + bounds.height / 2;
    const distancePx = Math.hypot(cursor.x - petCenterX, cursor.y - petCenterY);

    if (distancePx <= 220 || wasNear) {
      wasNear = distancePx <= 220;
      mainWindow.webContents.send("squirrel:proximity-event", {
        distancePx,
        cursorX: cursor.x,
        cursorY: cursor.y,
        petCenterX,
        petCenterY,
      });
    }
  }, 200);
}

function registerIpcHandlers(): void {
  ipcMain.handle("squirrel:get-platform-capabilities", () => {
    return detectPlatformCapabilities();
  });

  ipcMain.handle(
    "squirrel:move-window-by",
    (_event, rawDeltaX: unknown, rawDeltaY: unknown) => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (
        typeof rawDeltaX !== "number" ||
        typeof rawDeltaY !== "number" ||
        !Number.isFinite(rawDeltaX) ||
        !Number.isFinite(rawDeltaY)
      ) {
        throw new Error("Invalid move-window-by delta arguments.");
      }

      const deltaX = clamp(Math.round(rawDeltaX), -500, 500);
      const deltaY = clamp(Math.round(rawDeltaY), -500, 500);

      const bounds = mainWindow.getBounds();
      const display = screen.getDisplayMatching(bounds);
      const workArea = display.workArea;

      const minX = workArea.x;
      const minY = workArea.y;
      const maxX = workArea.x + Math.max(0, workArea.width - bounds.width);
      const maxY = workArea.y + Math.max(0, workArea.height - bounds.height);

      const nextX = clamp(bounds.x + deltaX, minX, maxX);
      const nextY = clamp(bounds.y + deltaY, minY, maxY);

      mainWindow.setPosition(nextX, nextY);
      syncSpeechWindowPosition();
    }
  );

  ipcMain.handle(
    "squirrel:set-window-position",
    (_event, rawX: unknown, rawY: unknown) => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (
        typeof rawX !== "number" ||
        typeof rawY !== "number" ||
        !Number.isFinite(rawX) ||
        !Number.isFinite(rawY)
      ) {
        throw new Error("Invalid set-window-position arguments.");
      }

      const bounds = mainWindow.getBounds();
      const targetPoint = { x: Math.round(rawX), y: Math.round(rawY) };
      const display = screen.getDisplayNearestPoint(targetPoint);
      const workArea = display.workArea;

      const minX = workArea.x;
      const minY = workArea.y;
      const maxX = workArea.x + Math.max(0, workArea.width - bounds.width);
      const maxY = workArea.y + Math.max(0, workArea.height - bounds.height);

      const nextX = clamp(targetPoint.x, minX, maxX);
      const nextY = clamp(targetPoint.y, minY, maxY);

      mainWindow.setPosition(nextX, nextY);
      syncSpeechWindowPosition();
    }
  );

  ipcMain.handle("squirrel:get-window-position", () => {
    if (!mainWindow || mainWindow.isDestroyed()) return null;
    const [x, y] = mainWindow.getPosition();
    return { x, y };
  });

  ipcMain.handle("squirrel:get-work-area", () => {
    if (!mainWindow || mainWindow.isDestroyed()) return null;
    const bounds = mainWindow.getBounds();
    const display = screen.getDisplayMatching(bounds);
    return display.workArea;
  });

  ipcMain.handle(
    "squirrel:set-always-on-top",
    (_event, rawEnabled: unknown) => {
      if (typeof rawEnabled !== "boolean") {
        throw new Error("Invalid set-always-on-top argument.");
      }
      if (!mainWindow || mainWindow.isDestroyed()) return false;
      if (process.platform === "darwin") {
        mainWindow.setAlwaysOnTop(rawEnabled, "status");
      } else {
        mainWindow.setAlwaysOnTop(rawEnabled);
      }
      return mainWindow.isAlwaysOnTop();
    }
  );

  ipcMain.handle(
    "squirrel:set-panel-expanded",
    (_event, rawExpanded: unknown) => {
      if (typeof rawExpanded !== "boolean") {
        throw new Error("Invalid set-panel-expanded argument.");
      }
      if (!mainWindow || mainWindow.isDestroyed()) return;
      const width = rawExpanded ? 240 : PET_WINDOW_SIZE;
      const height = rawExpanded ? 345 : PET_WINDOW_SIZE;
      mainWindow.setResizable(true);
      mainWindow.setSize(width, height);
      mainWindow.setResizable(false);
    }
  );

  ipcMain.handle("squirrel:close-app", () => {
    app.quit();
  });

  ipcMain.handle("squirrel:get-settings", () => {
    if (!settingsStore) {
      throw new Error("SettingsStore not initialized.");
    }
    return settingsStore.get();
  });

  ipcMain.handle("squirrel:update-settings", (_event, rawPatch: unknown) => {
    if (!settingsStore) {
      throw new Error("SettingsStore not initialized.");
    }
    const updated = settingsStore.update(
      rawPatch as Partial<Omit<SquirrelSettings, "schemaVersion">>
    );
    broadcastSettings(updated);
    return updated;
  });

  ipcMain.handle("squirrel:reset-settings", () => {
    if (!settingsStore) {
      throw new Error("SettingsStore not initialized.");
    }
    const reset = settingsStore.reset();
    broadcastSettings(reset);
    return reset;
  });

  ipcMain.handle("squirrel:get-settings-path", () => {
    return settingsStore?.getFilePath() ?? "";
  });

  ipcMain.handle("squirrel:show-context-menu", () => {
    showPetContextMenu();
  });

  ipcMain.handle("squirrel:open-settings-window", () => {
    openOrFocusSettingsWindow();
  });

  ipcMain.handle(
    "squirrel:update-speech-bubble",
    (_event, rawBubble: unknown) => {
      if (!speechWindow || speechWindow.isDestroyed()) return;
      const bubble = rawBubble as SpeechBubbleState | null;
      if (!bubble || !bubble.visible) {
        speechWindow.webContents.send("squirrel:speech-bubble-update", null);
        if (speechWindow.isVisible()) {
          speechWindow.hide();
        }
        return;
      }

      syncSpeechWindowPosition();
      speechWindow.webContents.send("squirrel:speech-bubble-update", bubble);
      if (!speechWindow.isVisible()) {
        speechWindow.showInactive();
      }
    }
  );
}

app.whenReady().then(() => {
  settingsStore = new SettingsStore(app.getPath("userData"));
  registerIpcHandlers();
  mainWindow = createPetWindow();
  speechWindow = createSpeechWindow();
  mainWindow.on("closed", () => {
    if (speechWindow && !speechWindow.isDestroyed()) {
      speechWindow.close();
    }
    if (settingsWindow && !settingsWindow.isDestroyed()) {
      settingsWindow.close();
    }
    mainWindow = null;
  });
  startProximityPolling();

  screen.on("display-added", clampPetWindowToDisplay);
  screen.on("display-removed", clampPetWindowToDisplay);
  screen.on("display-metrics-changed", clampPetWindowToDisplay);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createPetWindow();
      speechWindow = createSpeechWindow();
    }
  });
});

app.on("before-quit", () => {
  if (proximityTimer) {
    clearInterval(proximityTimer);
    proximityTimer = null;
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
