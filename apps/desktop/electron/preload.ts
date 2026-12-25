import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import type {
  ProximityEventPayload,
  SpeechBubbleState,
  SquirrelIpcApi,
  SquirrelSettings,
  WorkAreaBounds,
} from "@squirrel/shared-types";

function subscribe<T>(
  channel: string,
  listener: (payload: T) => void
): () => void {
  const handler = (_event: IpcRendererEvent, payload: T) => listener(payload);
  ipcRenderer.on(channel, handler);
  return () => {
    ipcRenderer.removeListener(channel, handler);
  };
}

const api: SquirrelIpcApi = {
  getPlatformCapabilities: () =>
    ipcRenderer.invoke("squirrel:get-platform-capabilities"),
  moveWindowBy: (deltaX: number, deltaY: number) =>
    ipcRenderer.invoke("squirrel:move-window-by", deltaX, deltaY),
  setWindowPosition: (x: number, y: number) =>
    ipcRenderer.invoke("squirrel:set-window-position", x, y),
  getWindowPosition: () => ipcRenderer.invoke("squirrel:get-window-position"),
  getWorkArea: () => ipcRenderer.invoke("squirrel:get-work-area"),
  setAlwaysOnTop: (enabled: boolean) =>
    ipcRenderer.invoke("squirrel:set-always-on-top", enabled),
  setPanelExpanded: (expanded: boolean) =>
    ipcRenderer.invoke("squirrel:set-panel-expanded", expanded),
  closeApp: () => ipcRenderer.invoke("squirrel:close-app"),
  getSettings: () => ipcRenderer.invoke("squirrel:get-settings"),
  updateSettings: (patch) =>
    ipcRenderer.invoke("squirrel:update-settings", patch),
  resetSettings: () => ipcRenderer.invoke("squirrel:reset-settings"),
  getSettingsPath: () => ipcRenderer.invoke("squirrel:get-settings-path"),
  onSettingsChanged: (listener: (settings: SquirrelSettings) => void) =>
    subscribe("squirrel:settings-changed", listener),
  showContextMenu: () => ipcRenderer.invoke("squirrel:show-context-menu"),
  openSettingsWindow: () => ipcRenderer.invoke("squirrel:open-settings-window"),
  updateSpeechBubble: (bubble: SpeechBubbleState | null) =>
    ipcRenderer.invoke("squirrel:update-speech-bubble", bubble),
  onSpeechBubbleUpdate: (listener: (bubble: SpeechBubbleState | null) => void) =>
    subscribe("squirrel:speech-bubble-update", listener),
  onProximityEvent: (listener: (payload: ProximityEventPayload) => void) =>
    subscribe("squirrel:proximity-event", listener),
  onMenuAction: (listener: (action: string) => void) =>
    subscribe("squirrel:menu-action", listener),
  onWorkAreaChanged: (listener: (workArea: WorkAreaBounds) => void) =>
    subscribe("squirrel:work-area-changed", listener),
};

contextBridge.exposeInMainWorld("squirrelDesktop", api);
