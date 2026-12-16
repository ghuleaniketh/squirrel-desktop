import {
  M1_ANIMATION_IDS,
  M2_GRAB_ANIMATION_IDS,
  getAnimationDefinition,
} from "@squirrel/assets";
import { DIRECTIONS } from "@squirrel/shared-types";
import type {
  AutonomousBehaviourId,
  AutonomousStatusSnapshot,
  CursorGrabPhase,
  Direction,
  PlatformCapabilities,
  SpeechBubbleState,
  SquirrelSettings,
} from "@squirrel/shared-types";

interface DevPanelProps {
  animationId: string;
  direction: Direction;
  grabPhase: CursorGrabPhase;
  autonomousStatus: AutonomousStatusSnapshot | null;
  settings: SquirrelSettings;
  speechBubble: SpeechBubbleState | null;
  lastProximityReaction: string;
  alwaysOnTop: boolean;
  capabilities: PlatformCapabilities | null;
  assetStats: { loaded: number; failed: number } | null;
  onSelectAnimation: (id: string) => void;
  onSelectDirection: (dir: Direction) => void;
  onToggleAutonomous: () => void;
  onTogglePauseAutonomous: () => void;
  onForceBehaviour: (behaviour: AutonomousBehaviourId) => void;
  onForceSpeech: () => void;
  onTriggerProximity: () => void;
  onOpenSettings: () => void;
  onToggleAlwaysOnTop: () => void;
  onCloseApp: () => void;
}

const DEV_ANIM_IDS = [...M1_ANIMATION_IDS, "run", ...M2_GRAB_ANIMATION_IDS];
const FORCE_BEHAVIOURS: readonly AutonomousBehaviourId[] = [
  "explore",
  "run",
  "look",
  "curious",
  "sit",
  "sleep",
  "jump",
  "playful",
  "eat",
];

export function DevPanel({
  animationId,
  direction,
  grabPhase,
  autonomousStatus,
  settings,
  speechBubble,
  lastProximityReaction,
  alwaysOnTop,
  capabilities,
  assetStats,
  onSelectAnimation,
  onSelectDirection,
  onToggleAutonomous,
  onTogglePauseAutonomous,
  onForceBehaviour,
  onForceSpeech,
  onTriggerProximity,
  onOpenSettings,
  onToggleAlwaysOnTop,
  onCloseApp,
}: DevPanelProps) {
  const autoOn = autonomousStatus?.enabled ?? settings.autonomousEnabled;
  const autoPaused = autonomousStatus?.paused ?? false;

  return (
    <div className="dev-hud">
      <div className="dev-hud-row">
        <button
          type="button"
          className={`dev-btn${autoOn ? " active" : ""}`}
          onClick={onToggleAutonomous}
        >
          Auto: {autoOn ? "ON" : "OFF"}
        </button>
        <button
          type="button"
          className={`dev-btn${autoPaused ? " active" : ""}`}
          onClick={onTogglePauseAutonomous}
          disabled={!autoOn}
        >
          {autoPaused ? "Resume" : "Pause"}
        </button>
        <button type="button" className="dev-btn" onClick={onForceSpeech}>
          Speak
        </button>
        <button type="button" className="dev-btn" onClick={onTriggerProximity}>
          Prox
        </button>
      </div>

      <div className="dev-hud-row">
        <button type="button" className="dev-btn" onClick={onOpenSettings}>
          Settings
        </button>
        <button
          type="button"
          className={`dev-btn${alwaysOnTop ? " active" : ""}`}
          onClick={onToggleAlwaysOnTop}
        >
          Top: {alwaysOnTop ? "ON" : "OFF"}
        </button>
        <button type="button" className="dev-btn" onClick={onCloseApp}>
          Quit
        </button>
      </div>

      <div className="dev-hud-row">
        {DEV_ANIM_IDS.map((id) => {
          const def = getAnimationDefinition(id);
          return (
            <button
              key={id}
              type="button"
              className={`dev-btn${animationId === id ? " active" : ""}`}
              onClick={() => onSelectAnimation(id)}
            >
              {def?.label ?? id}
            </button>
          );
        })}
      </div>

      <div className="dev-hud-row">
        {DIRECTIONS.map((dir) => (
          <button
            key={dir}
            type="button"
            className={`dev-btn${direction === dir ? " active" : ""}`}
            onClick={() => onSelectDirection(dir)}
          >
            {dir}
          </button>
        ))}
      </div>

      <div className="dev-hud-row">
        {FORCE_BEHAVIOURS.map((b) => (
          <button
            key={b}
            type="button"
            className={`dev-btn${autonomousStatus?.behaviour === b ? " active" : ""}`}
            onClick={() => onForceBehaviour(b)}
          >
            {b}
          </button>
        ))}
      </div>

      <div className="dev-meta">
        {autonomousStatus?.state ?? "IDLE"} ({autonomousStatus?.behaviour ?? "-"}) •{" "}
        {grabPhase}
        <br />
        {settings.personality}/{settings.movementFrequency} • speech:{" "}
        {settings.speechEnabled ? settings.speechFrequency : "OFF"}
        <br />
        bubble: {speechBubble?.visible ? `"${speechBubble.text}"` : "none"}
        <br />
        prox: {lastProximityReaction || "none"} •{" "}
        {capabilities ? capabilities.platform : "web"} •{" "}
        {assetStats ? `${assetStats.loaded}` : "..."}
      </div>
    </div>
  );
}
