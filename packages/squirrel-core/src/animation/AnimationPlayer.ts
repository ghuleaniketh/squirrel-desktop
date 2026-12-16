import type { AnimationDefinition, Direction } from "@squirrel/shared-types";

export interface AnimationPlayerState {
  animationId: string;
  direction: Direction;
  frameIndex: number;
  isPlaying: boolean;
}

export interface AnimationFrameChange {
  animationId: string;
  direction: Direction;
  frameIndex: number;
  transitioned: boolean;
}

export interface FrameLoopRange {
  start: number;
  end: number;
}

/**
 * Framework-agnostic sprite animation controller.
 * Manages frame timing, looping, one-shot completion, and transitions
 * without triggering React re-renders on every frame.
 */
export class AnimationPlayer {
  private readonly registry = new Map<string, AnimationDefinition>();
  private currentAnimation: AnimationDefinition;
  private direction: Direction;
  private frameIndex = 0;
  private elapsedMs = 0;
  private isPlaying = true;
  private speedMultiplier = 1;
  private loopRange: FrameLoopRange | null = null;

  constructor(
    definitions: readonly AnimationDefinition[],
    initialAnimationId = "idle",
    initialDirection: Direction = "front"
  ) {
    if (definitions.length === 0) {
      throw new Error("AnimationPlayer requires at least one animation definition.");
    }

    for (const def of definitions) {
      this.registry.set(def.id, def);
    }

    const initial =
      this.registry.get(initialAnimationId) ?? definitions[0];
    this.currentAnimation = initial;
    this.direction = initial.directions.includes(initialDirection)
      ? initialDirection
      : initial.directions[0];
  }

  getState(): AnimationPlayerState {
    return {
      animationId: this.currentAnimation.id,
      direction: this.direction,
      frameIndex: this.frameIndex,
      isPlaying: this.isPlaying,
    };
  }

  getCurrentDefinition(): AnimationDefinition {
    return this.currentAnimation;
  }

  setAnimation(animationId: string, resetFrame = true): boolean {
    const next = this.registry.get(animationId);
    if (!next) {
      return false;
    }

    if (this.currentAnimation.id === next.id && !resetFrame) {
      return true;
    }

    this.currentAnimation = next;
    this.loopRange = null;
    if (!next.directions.includes(this.direction)) {
      this.direction = next.directions[0];
    }

    if (resetFrame) {
      this.frameIndex = 0;
      this.elapsedMs = 0;
    } else if (this.frameIndex >= next.frameCount) {
      this.frameIndex = 0;
    }

    this.isPlaying = true;
    return true;
  }

  setDirection(direction: Direction): boolean {
    if (!this.currentAnimation.directions.includes(direction)) {
      return false;
    }
    this.direction = direction;
    return true;
  }

  setPlaying(playing: boolean): void {
    this.isPlaying = playing;
  }

  setSpeedMultiplier(multiplier: number): void {
    if (Number.isFinite(multiplier) && multiplier > 0) {
      this.speedMultiplier = multiplier;
    }
  }

  setLoopRange(range: FrameLoopRange | null): void {
    if (!range) {
      this.loopRange = null;
      return;
    }
    const maxIdx = this.currentAnimation.frameCount - 1;
    const start = Math.max(0, Math.min(range.start, maxIdx));
    const end = Math.max(start, Math.min(range.end, maxIdx));
    this.loopRange = { start, end };
  }

  /**
   * Advances animation timing by deltaMs.
   * Returns an update descriptor when the visible frame or animation changes.
   */
  update(deltaMs: number): AnimationFrameChange | null {
    if (!this.isPlaying || deltaMs <= 0) {
      return null;
    }

    const frameDuration = Math.max(
      16,
      this.currentAnimation.frameDurationMs / this.speedMultiplier
    );

    // Clamp huge frame gaps (e.g. window hidden/suspended) to avoid fast-forwarding.
    const clampedDelta = Math.min(deltaMs, frameDuration * 2);
    this.elapsedMs += clampedDelta;

    if (this.elapsedMs < frameDuration) {
      return null;
    }

    this.elapsedMs -= frameDuration;
    const nextFrame = this.frameIndex + 1;

    if (this.loopRange) {
      if (nextFrame <= this.loopRange.end) {
        this.frameIndex = nextFrame;
      } else {
        this.frameIndex = this.loopRange.start;
      }
      return {
        animationId: this.currentAnimation.id,
        direction: this.direction,
        frameIndex: this.frameIndex,
        transitioned: false,
      };
    }

    if (nextFrame < this.currentAnimation.frameCount) {
      this.frameIndex = nextFrame;
      return {
        animationId: this.currentAnimation.id,
        direction: this.direction,
        frameIndex: this.frameIndex,
        transitioned: false,
      };
    }

    if (this.currentAnimation.loop) {
      this.frameIndex = 0;
      return {
        animationId: this.currentAnimation.id,
        direction: this.direction,
        frameIndex: this.frameIndex,
        transitioned: false,
      };
    }

    const fallbackId = this.currentAnimation.returnTo ?? "idle";
    const fallback = this.registry.get(fallbackId);
    if (fallback && fallback.id !== this.currentAnimation.id) {
      this.currentAnimation = fallback;
      if (!fallback.directions.includes(this.direction)) {
        this.direction = fallback.directions[0];
      }
      this.frameIndex = 0;
      this.elapsedMs = 0;
      return {
        animationId: this.currentAnimation.id,
        direction: this.direction,
        frameIndex: this.frameIndex,
        transitioned: true,
      };
    }

    // Stay on final frame if no transition target exists.
    this.frameIndex = this.currentAnimation.frameCount - 1;
    this.isPlaying = false;
    return null;
  }
}
