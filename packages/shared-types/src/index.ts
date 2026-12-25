export const DIRECTIONS = ["front", "back", "left", "right"] as const;
export type Direction = (typeof DIRECTIONS)[number];

/**
 * Pixels between the squirrel's grounded feet (row 56 of 64, drawn at 2x)
 * and the bottom edge of the 128x128 pet window. Allowing this overlap at
 * the bottom of workArea lets the squirrel's feet rest on the Dock/taskbar.
 */
export const PET_FOOT_BOTTOM_OFFSET_PX = 14;

export type CoreAnimationId = "idle" | "walk" | "wave";

export interface AnimationDefinition {
  id: string;
  label: string;
  frameCount: number;
  frameDurationMs: number;
  loop: boolean;
  directions: readonly Direction[];
  /** Animation to transition to automatically when a one-shot animation completes. */
  returnTo?: string;
}

export type DisplayPlatform =
  | "linux-wayland"
  | "linux-x11"
  | "windows"
  | "macos"
  | "unknown";

export interface PlatformCapabilities {
  platform: DisplayPlatform;
  sessionType: string;
  supportsAlwaysOnTop: boolean;
  supportsWindowPositioning: boolean;
  supportsTransparency: boolean;
  supportsClickThrough: boolean;
  notes: string[];
}

export interface WindowPosition {
  x: number;
  y: number;
}

export interface WorkAreaBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GrabAnchor {
  x: number;
  y: number;
}

export type CursorGrabPhase =
  | "IDLE"
  | "GRABBING"
  | "HANGING"
  | "FALLING"
  | "FLOOR_FALL"
  | "RECOVERING";

export type AutonomousBehaviourId =
  | "explore"
  | "run"
  | "look"
  | "curious"
  | "sit"
  | "sleep"
  | "jump"
  | "playful"
  | "eat";

export type AutonomousState =
  | "IDLE"
  | "WAITING"
  | "EXPLORING"
  | "RUNNING"
  | "LOOKING"
  | "CURIOUS"
  | "PLAYING"
  | "RESTING"
  | "SLEEPING"
  | "EATING";

export interface AcornTrackFrame {
  x: number;
  y: number;
  visible: boolean;
}

export interface AutonomousStatusSnapshot {
  enabled: boolean;
  paused: boolean;
  state: AutonomousState;
  behaviour: AutonomousBehaviourId | null;
  animationId: string;
  direction: Direction;
  destination: WindowPosition | null;
}

export interface DragMovePayload {
  deltaX: number;
  deltaY: number;
}

export type MovementFrequency = "low" | "moderate" | "high";
export type PersonalityType = "balanced" | "playful" | "sleepy" | "curious";
export type SpeechFrequency = "minimal" | "normal" | "frequent";

export interface SquirrelSettings {
  schemaVersion: 1;
  autonomousEnabled: boolean;
  movementFrequency: MovementFrequency;
  personality: PersonalityType;
  speechEnabled: boolean;
  speechFrequency: SpeechFrequency;
  proximityEnabled: boolean;
}

export type SpeechContext =
  | "idle"
  | "walk"
  | "run"
  | "look"
  | "curious"
  | "jump"
  | "happy"
  | "laugh"
  | "wave"
  | "sit"
  | "sleep"
  | "eat"
  | "proximity"
  | "click"
  | "grab"
  | "hang"
  | "release"
  | "land"
  | "recovery";

export interface SpeechBubbleState {
  visible: boolean;
  text: string;
  context: SpeechContext | null;
  expiresAtMs: number;
}

export type ProximityReactionType = "look" | "curious" | "wave";

export interface ProximityEventPayload {
  distancePx: number;
  cursorX: number;
  cursorY: number;
  petCenterX: number;
  petCenterY: number;
}

export interface SquirrelIpcApi {
  getPlatformCapabilities: () => Promise<PlatformCapabilities>;
  moveWindowBy: (deltaX: number, deltaY: number) => Promise<void>;
  setWindowPosition: (x: number, y: number) => Promise<void>;
  getWindowPosition: () => Promise<WindowPosition | null>;
  getWorkArea: () => Promise<WorkAreaBounds | null>;
  setAlwaysOnTop: (enabled: boolean) => Promise<boolean>;
  setPanelExpanded: (expanded: boolean) => Promise<void>;
  closeApp: () => Promise<void>;
  getSettings: () => Promise<SquirrelSettings>;
  updateSettings: (
    patch: Partial<Omit<SquirrelSettings, "schemaVersion">>
  ) => Promise<SquirrelSettings>;
  resetSettings: () => Promise<SquirrelSettings>;
  getSettingsPath: () => Promise<string>;
  onSettingsChanged: (
    listener: (settings: SquirrelSettings) => void
  ) => () => void;
  showContextMenu: () => Promise<void>;
  openSettingsWindow: () => Promise<void>;
  updateSpeechBubble: (bubble: SpeechBubbleState | null) => Promise<void>;
  onSpeechBubbleUpdate: (
    listener: (bubble: SpeechBubbleState | null) => void
  ) => () => void;
  onProximityEvent: (
    listener: (payload: ProximityEventPayload) => void
  ) => () => void;
  onMenuAction: (
    listener: (action: string) => void
  ) => () => void;
  onWorkAreaChanged: (
    listener: (workArea: WorkAreaBounds) => void
  ) => () => void;
}
