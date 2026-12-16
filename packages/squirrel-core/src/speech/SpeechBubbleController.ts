import type {
  SpeechBubbleState,
  SpeechContext,
  SpeechFrequency,
} from "@squirrel/shared-types";
import type { RandomFn } from "../behaviour/BehaviourConfig.js";
import { DIALOGUE_REGISTRY, type DialogueGroup } from "./DialogueRegistry.js";

export interface SpeechControllerOptions {
  enabled?: boolean;
  frequency?: SpeechFrequency;
  messageDurationMs?: number;
  recentHistoryLimit?: number;
}

const GLOBAL_MIN_INTERVAL_BY_FREQ: Readonly<Record<SpeechFrequency, number>> = {
  frequent: 4_500,
  normal: 9_500,
  minimal: 18_000,
};

const TRIGGER_PROBABILITY_BY_FREQ: Readonly<Record<SpeechFrequency, number>> = {
  frequent: 0.78,
  normal: 0.48,
  minimal: 0.25,
};

export class SpeechBubbleController {
  private readonly registry: Readonly<Record<SpeechContext, DialogueGroup>>;
  private readonly rng: RandomFn;
  private enabled: boolean;
  private frequency: SpeechFrequency;
  private readonly messageDurationMs: number;
  private readonly recentHistoryLimit: number;

  private lastGlobalSpokeAtMs = -Infinity;
  private readonly lastContextSpokeAt = new Map<SpeechContext, number>();
  private readonly recentMessages: string[] = [];
  private activeBubble: SpeechBubbleState = {
    visible: false,
    text: "",
    context: null,
    expiresAtMs: 0,
  };

  constructor(
    options: SpeechControllerOptions = {},
    rng: RandomFn = Math.random,
    registry: Readonly<Record<SpeechContext, DialogueGroup>> = DIALOGUE_REGISTRY
  ) {
    this.enabled = options.enabled ?? true;
    this.frequency = options.frequency ?? "frequent";
    this.messageDurationMs = options.messageDurationMs ?? 3_200;
    this.recentHistoryLimit = options.recentHistoryLimit ?? 6;
    this.rng = rng;
    this.registry = registry;
  }

  setEnabled(enabled: boolean): SpeechBubbleState | null {
    this.enabled = enabled;
    if (!enabled && this.activeBubble.visible) {
      return this.clear();
    }
    return null;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setFrequency(frequency: SpeechFrequency): void {
    this.frequency = frequency;
  }

  getFrequency(): SpeechFrequency {
    return this.frequency;
  }

  getActiveBubble(): SpeechBubbleState {
    return { ...this.activeBubble };
  }

  clear(): SpeechBubbleState {
    this.activeBubble = {
      visible: false,
      text: "",
      context: null,
      expiresAtMs: 0,
    };
    return this.getActiveBubble();
  }

  /**
   * Checks whether the current bubble has expired. Returns cleared state if changed.
   */
  update(nowMs: number): SpeechBubbleState | null {
    if (this.activeBubble.visible && nowMs >= this.activeBubble.expiresAtMs) {
      return this.clear();
    }
    return null;
  }

  /**
   * Attempts to show a contextual speech bubble.
   * Set force=true for direct user interactions (grab, click, dev preview).
   */
  trySpeak(
    context: SpeechContext,
    nowMs: number,
    force = false
  ): SpeechBubbleState | null {
    if (!this.enabled) {
      return null;
    }

    const group = this.registry[context];
    if (!group || group.messages.length === 0) {
      return null;
    }

    if (!force) {
      const globalInterval = GLOBAL_MIN_INTERVAL_BY_FREQ[this.frequency];
      if (nowMs - this.lastGlobalSpokeAtMs < globalInterval) {
        return null;
      }

      const lastCat = this.lastContextSpokeAt.get(context) ?? -Infinity;
      if (nowMs - lastCat < group.cooldownMs) {
        return null;
      }

      if (this.rng() > TRIGGER_PROBABILITY_BY_FREQ[this.frequency]) {
        return null;
      }
    }

    const candidates = group.messages.filter(
      (msg) => !this.recentMessages.includes(msg)
    );
    const pool = candidates.length > 0 ? candidates : group.messages;
    const text = pool[Math.floor(this.rng() * pool.length)] ?? pool[0];

    this.lastGlobalSpokeAtMs = nowMs;
    this.lastContextSpokeAt.set(context, nowMs);
    this.recentMessages.push(text);
    if (this.recentMessages.length > this.recentHistoryLimit) {
      this.recentMessages.shift();
    }

    this.activeBubble = {
      visible: true,
      text,
      context,
      expiresAtMs: nowMs + this.messageDurationMs,
    };
    return this.getActiveBubble();
  }
}
