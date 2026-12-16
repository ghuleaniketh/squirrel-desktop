import type {
  AutonomousBehaviourId,
  AutonomousState,
  AutonomousStatusSnapshot,
  Direction,
  WindowPosition,
  WorkAreaBounds,
} from "@squirrel/shared-types";
import type {
  AnimationFrameChange,
  AnimationPlayer,
} from "../animation/AnimationPlayer.js";
import {
  chooseSafeDestination,
  clampPositionToWorkArea,
  stepTowardDestination,
} from "../movement/MovementController.js";
import {
  DEFAULT_AUTONOMOUS_CONFIG,
  randomInRange,
  type AutonomousConfig,
  type RandomFn,
} from "./BehaviourConfig.js";
import { BehaviourScheduler } from "./BehaviourScheduler.js";

export interface AutonomousTickResult {
  movedTo?: WindowPosition;
  statusChanged: boolean;
  animationChanged: boolean;
}

const PLAYFUL_ANIMATIONS = ["happy", "laugh", "wave"] as const;

export class AutonomousController {
  private config: AutonomousConfig;
  private readonly rng: RandomFn;
  private readonly scheduler: BehaviourScheduler;

  private enabled = false;
  private paused = false;
  private state: AutonomousState = "IDLE";
  private currentBehaviour: AutonomousBehaviourId | null = null;
  private destination: WindowPosition | null = null;
  private currentPos: { x: number; y: number } | null = null;
  private workArea: WorkAreaBounds | null = null;
  private windowSize = 128;
  private stateTimerMs = 0;
  private exploreEarlyStopMs: number | null = null;

  constructor(
    config: AutonomousConfig = DEFAULT_AUTONOMOUS_CONFIG,
    rng: RandomFn = Math.random
  ) {
    this.config = config;
    this.rng = rng;
    this.scheduler = new BehaviourScheduler(config.weights, rng);
  }

  setEnabled(enabled: boolean, player?: AnimationPlayer): void {
    this.enabled = enabled;
    if (!enabled) {
      this.resetToIdle(player);
    } else if (!this.paused && this.state === "IDLE") {
      this.state = "WAITING";
      this.stateTimerMs = 400;
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  pause(): void {
    this.paused = true;
    this.scheduler.pause();
  }

  resume(delayMs = 0): void {
    this.paused = false;
    this.scheduler.resume();
    if (this.enabled && (this.state === "IDLE" || this.state === "WAITING")) {
      this.state = "WAITING";
      this.stateTimerMs = Math.max(0, delayMs);
    }
  }

  isPaused(): boolean {
    return this.paused;
  }

  updateConfig(config: AutonomousConfig): void {
    this.config = config;
    this.scheduler.updateWeights(config.weights);
  }

  setSpatialContext(
    position: WindowPosition,
    workArea: WorkAreaBounds,
    windowSize = 128
  ): void {
    this.windowSize = windowSize;
    this.workArea = workArea;
    this.currentPos = clampPositionToWorkArea(position, workArea, windowSize);
  }

  updateWorkArea(workArea: WorkAreaBounds): void {
    this.workArea = workArea;
    if (this.currentPos) {
      this.currentPos = clampPositionToWorkArea(
        this.currentPos,
        workArea,
        this.windowSize
      );
    }
    if (this.destination) {
      this.destination = clampPositionToWorkArea(
        this.destination,
        workArea,
        this.windowSize
      );
    }
  }

  forceBehaviour(
    behaviour: AutonomousBehaviourId,
    player: AnimationPlayer,
    nowMs: number
  ): void {
    this.scheduler.forceNext(behaviour);
    if (this.enabled && !this.paused) {
      this.beginNextBehaviour(player, nowMs);
    }
  }

  /**
   * Immediately yields control to user interaction (M2 grab, drag, or quick-click wave).
   */
  interruptForInteraction(player?: AnimationPlayer): void {
    this.pause();
    this.destination = null;
    this.exploreEarlyStopMs = null;
    if (this.currentBehaviour !== null) {
      this.currentBehaviour = null;
    }
    this.state = "IDLE";
    if (player) {
      player.setLoopRange(null);
    }
  }

  resumeAfterInteraction(
    position: WindowPosition | null,
    workArea: WorkAreaBounds | null
  ): void {
    if (position && workArea) {
      this.setSpatialContext(position, workArea, this.windowSize);
    }
    this.resume(this.config.resumeDelayAfterInteractionMs);
  }

  getStatus(player: AnimationPlayer): AutonomousStatusSnapshot {
    const pState = player.getState();
    return {
      enabled: this.enabled,
      paused: this.paused,
      state: this.state,
      behaviour: this.currentBehaviour,
      animationId: pState.animationId,
      direction: pState.direction,
      destination: this.destination,
    };
  }

  update(
    deltaMs: number,
    nowMs: number,
    player: AnimationPlayer,
    frameChange: AnimationFrameChange | null
  ): AutonomousTickResult {
    if (!this.enabled || this.paused) {
      return { statusChanged: false, animationChanged: false };
    }

    let statusChanged = false;
    let animationChanged = false;
    let movedTo: WindowPosition | undefined;

    // 1. Waiting between actions
    if (this.state === "WAITING") {
      this.stateTimerMs -= deltaMs;
      if (this.stateTimerMs <= 0) {
        this.beginNextBehaviour(player, nowMs);
        statusChanged = true;
        animationChanged = true;
      }
      return { movedTo, statusChanged, animationChanged };
    }

    // 2. Movement states (EXPLORING / RUNNING)
    if (this.state === "EXPLORING" || this.state === "RUNNING") {
      if (this.exploreEarlyStopMs !== null) {
        this.exploreEarlyStopMs -= deltaMs;
        if (this.exploreEarlyStopMs <= 0) {
          this.completeCurrentBehaviour(player, nowMs);
          return { statusChanged: true, animationChanged: true };
        }
      }

      if (this.currentPos && this.destination && this.workArea) {
        const speed =
          this.state === "RUNNING"
            ? this.config.runSpeedPxPerSec
            : this.config.walkSpeedPxPerSec;
        const step = stepTowardDestination(
          this.currentPos,
          this.destination,
          speed,
          deltaMs,
          this.workArea,
          this.windowSize,
          player.getState().direction
        );
        this.currentPos = step.rawPosition;
        player.setDirection(step.direction);
        movedTo = step.position;

        if (step.arrived) {
          this.completeCurrentBehaviour(player, nowMs);
          statusChanged = true;
          animationChanged = true;
        }
      } else {
        this.stateTimerMs -= deltaMs;
        if (this.stateTimerMs <= 0) {
          this.completeCurrentBehaviour(player, nowMs);
          statusChanged = true;
          animationChanged = true;
        }
      }
      return { movedTo, statusChanged, animationChanged };
    }

    // 3. Timed looping states (RESTING / SLEEPING)
    if (this.state === "RESTING" || this.state === "SLEEPING") {
      this.stateTimerMs -= deltaMs;
      if (this.stateTimerMs <= 0) {
        this.completeCurrentBehaviour(player, nowMs);
        statusChanged = true;
        animationChanged = true;
      }
      return { statusChanged, animationChanged };
    }

    // 4. One-shot animation states (LOOKING, CURIOUS, PLAYING, EATING)
    if (
      (this.state === "LOOKING" ||
        this.state === "CURIOUS" ||
        this.state === "PLAYING" ||
        this.state === "EATING") &&
      frameChange?.transitioned &&
      frameChange.animationId === "idle"
    ) {
      this.completeCurrentBehaviour(player, nowMs);
      statusChanged = true;
      animationChanged = true;
    }

    return { movedTo, statusChanged, animationChanged };
  }

  private resetToIdle(player?: AnimationPlayer): void {
    this.state = "IDLE";
    this.currentBehaviour = null;
    this.destination = null;
    this.exploreEarlyStopMs = null;
    this.stateTimerMs = 0;
    if (player) {
      player.setLoopRange(null);
      player.setAnimation("idle", true);
    }
  }

  private completeCurrentBehaviour(
    player: AnimationPlayer,
    nowMs: number
  ): void {
    if (this.currentBehaviour) {
      this.scheduler.recordCompletion(this.currentBehaviour, nowMs);
    }
    this.currentBehaviour = null;
    this.destination = null;
    this.exploreEarlyStopMs = null;
    this.state = "WAITING";
    this.stateTimerMs = randomInRange(
      this.config.waitRangeMs[0],
      this.config.waitRangeMs[1],
      this.rng
    );
    player.setAnimation("idle", true);
  }

  private beginNextBehaviour(player: AnimationPlayer, nowMs: number): void {
    const chosen = this.scheduler.selectNext(nowMs);
    if (!chosen) {
      this.resetToIdle(player);
      return;
    }

    this.currentBehaviour = chosen;
    this.destination = null;
    this.exploreEarlyStopMs = null;

    switch (chosen) {
      case "explore": {
        this.state = "EXPLORING";
        if (this.currentPos && this.workArea) {
          this.destination = chooseSafeDestination(
            this.currentPos,
            this.workArea,
            this.windowSize,
            {
              minDistancePx: this.config.walkDistanceRangePx[0],
              maxDistancePx: this.config.walkDistanceRangePx[1],
            },
            this.rng
          );
          if (this.rng() < 0.25) {
            this.exploreEarlyStopMs = randomInRange(1_200, 2_400, this.rng);
          }
        } else {
          this.stateTimerMs = randomInRange(1_600, 3_200, this.rng);
        }
        player.setAnimation("walk", true);
        break;
      }

      case "run": {
        this.state = "RUNNING";
        if (this.currentPos && this.workArea) {
          this.destination = chooseSafeDestination(
            this.currentPos,
            this.workArea,
            this.windowSize,
            {
              minDistancePx: this.config.runDistanceRangePx[0],
              maxDistancePx: this.config.runDistanceRangePx[1],
            },
            this.rng
          );
        } else {
          this.stateTimerMs = randomInRange(900, 1_600, this.rng);
        }
        player.setAnimation("run", true);
        break;
      }

      case "look": {
        this.state = "LOOKING";
        this.pickLookDirection(player);
        player.setAnimation("look", true);
        break;
      }

      case "curious": {
        this.state = "CURIOUS";
        this.pickLookDirection(player);
        player.setAnimation("curious", true);
        break;
      }

      case "jump": {
        this.state = "PLAYING";
        player.setAnimation("jump", true);
        break;
      }

      case "playful": {
        this.state = "PLAYING";
        const idx = Math.floor(this.rng() * PLAYFUL_ANIMATIONS.length);
        player.setAnimation(PLAYFUL_ANIMATIONS[idx] ?? "happy", true);
        break;
      }

      case "sit": {
        this.state = "RESTING";
        this.stateTimerMs = randomInRange(
          this.config.restDurationRangeMs[0],
          this.config.restDurationRangeMs[1],
          this.rng
        );
        player.setAnimation("sit", true);
        break;
      }

      case "sleep": {
        this.state = "SLEEPING";
        this.stateTimerMs = randomInRange(
          this.config.sleepDurationRangeMs[0],
          this.config.sleepDurationRangeMs[1],
          this.rng
        );
        player.setAnimation("sleep", true);
        break;
      }

      case "eat": {
        this.state = "EATING";
        player.setAnimation("eat", true);
        break;
      }
    }
  }

  private pickLookDirection(player: AnimationPlayer): void {
    const dirs: readonly Direction[] = ["front", "left", "right"];
    const picked = dirs[Math.floor(this.rng() * dirs.length)] ?? "front";
    player.setDirection(picked);
  }
}
