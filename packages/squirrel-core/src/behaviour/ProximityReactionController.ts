import type {
  AutonomousState,
  CursorGrabPhase,
  Direction,
  ProximityEventPayload,
  ProximityReactionType,
} from "@squirrel/shared-types";
import type { RandomFn } from "../behaviour/BehaviourConfig.js";

export interface ProximityReactionDecision {
  reaction: ProximityReactionType;
  direction: Direction;
}

export interface ProximityOptions {
  enabled?: boolean;
  triggerRadiusPx?: number;
  resetRadiusPx?: number;
  cooldownMs?: number;
}

const NON_INTERRUPTIBLE_STATES = new Set<AutonomousState>([
  "EATING",
  "SLEEPING",
]);

export class ProximityReactionController {
  private enabled: boolean;
  private readonly triggerRadiusPx: number;
  private readonly resetRadiusPx: number;
  private readonly cooldownMs: number;
  private readonly rng: RandomFn;

  private lastReactedAtMs = -Infinity;
  private insideZone = false;

  constructor(
    options: ProximityOptions = {},
    rng: RandomFn = Math.random
  ) {
    this.enabled = options.enabled ?? true;
    this.triggerRadiusPx = options.triggerRadiusPx ?? 135;
    this.resetRadiusPx = options.resetRadiusPx ?? 185;
    this.cooldownMs = options.cooldownMs ?? 12_000;
    this.rng = rng;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.insideZone = false;
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  evaluate(
    payload: ProximityEventPayload,
    nowMs: number,
    grabPhase: CursorGrabPhase,
    autonomousState: AutonomousState,
    menuOpen = false
  ): ProximityReactionDecision | null {
    if (!this.enabled || menuOpen || grabPhase !== "IDLE") {
      return null;
    }

    if (NON_INTERRUPTIBLE_STATES.has(autonomousState)) {
      return null;
    }

    if (payload.distancePx > this.resetRadiusPx) {
      this.insideZone = false;
      return null;
    }

    if (payload.distancePx > this.triggerRadiusPx) {
      return null;
    }

    if (this.insideZone) {
      return null;
    }

    if (nowMs - this.lastReactedAtMs < this.cooldownMs) {
      return null;
    }

    this.insideZone = true;
    this.lastReactedAtMs = nowMs;

    const dx = payload.cursorX - payload.petCenterX;
    const dy = payload.cursorY - payload.petCenterY;
    let direction: Direction = "front";
    if (Math.abs(dx) >= Math.abs(dy)) {
      direction = dx >= 0 ? "right" : "left";
    } else {
      direction = dy >= 0 ? "front" : "back";
    }

    const roll = this.rng();
    let reaction: ProximityReactionType = "look";
    if (roll < 0.45) reaction = "look";
    else if (roll < 0.8) reaction = "curious";
    else reaction = "wave";

    return { reaction, direction };
  }
}
