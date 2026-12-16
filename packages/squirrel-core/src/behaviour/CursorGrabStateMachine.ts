import type { CursorGrabPhase } from "@squirrel/shared-types";
import type {
  AnimationFrameChange,
  AnimationPlayer,
} from "../animation/AnimationPlayer.js";

const HANG_LOOP_START_INDEX = 13; // frame_14
const HANG_LOOP_END_INDEX = 15;   // frame_16
const RECOVERY_START_INDEX = 9;   // floor-fall frame_10

/**
 * Coordinates the desktop cursor-grab interaction sequence:
 * IDLE -> GRABBING -> HANGING -> FALLING -> FLOOR_FALL -> RECOVERING -> IDLE
 */
export class CursorGrabStateMachine {
  private phase: CursorGrabPhase = "IDLE";

  getPhase(): CursorGrabPhase {
    return this.phase;
  }

  isActive(): boolean {
    return this.phase !== "IDLE";
  }

  isHolding(): boolean {
    return this.phase === "GRABBING" || this.phase === "HANGING";
  }

  startGrab(player: AnimationPlayer): CursorGrabPhase {
    this.phase = "GRABBING";
    player.setLoopRange(null);
    player.setAnimation("grab", true);
    return this.phase;
  }

  releaseGrab(player: AnimationPlayer): boolean {
    if (!this.isHolding()) {
      return false;
    }
    this.phase = "FALLING";
    player.setLoopRange(null);
    player.setAnimation("fall", true);
    return true;
  }

  cancel(player: AnimationPlayer): void {
    this.phase = "IDLE";
    player.setLoopRange(null);
  }

  onFrameUpdate(
    change: AnimationFrameChange,
    player: AnimationPlayer
  ): CursorGrabPhase {
    if (
      this.phase === "GRABBING" &&
      change.animationId === "grab" &&
      change.frameIndex >= HANG_LOOP_START_INDEX
    ) {
      this.phase = "HANGING";
      player.setLoopRange({
        start: HANG_LOOP_START_INDEX,
        end: HANG_LOOP_END_INDEX,
      });
    } else if (
      this.phase === "FALLING" &&
      change.transitioned &&
      change.animationId === "floor-fall"
    ) {
      this.phase = "FLOOR_FALL";
    } else if (
      this.phase === "FLOOR_FALL" &&
      change.animationId === "floor-fall" &&
      change.frameIndex >= RECOVERY_START_INDEX
    ) {
      this.phase = "RECOVERING";
    } else if (
      (this.phase === "FLOOR_FALL" || this.phase === "RECOVERING") &&
      change.transitioned &&
      change.animationId === "idle"
    ) {
      this.phase = "IDLE";
    }

    return this.phase;
  }
}
