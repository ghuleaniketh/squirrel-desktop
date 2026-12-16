import type { AutonomousBehaviourId } from "@squirrel/shared-types";
import {
  DEFAULT_AUTONOMOUS_CONFIG,
  type BehaviourWeightConfig,
  type RandomFn,
} from "./BehaviourConfig.js";

export class BehaviourScheduler {
  private weights: readonly BehaviourWeightConfig[];
  private readonly rng: RandomFn;
  private readonly lastEndedAt = new Map<AutonomousBehaviourId, number>();
  private lastSelected: AutonomousBehaviourId | null = null;
  private consecutiveCount = 0;
  private paused = false;
  private forcedQueue: AutonomousBehaviourId[] = [];

  constructor(
    weights: readonly BehaviourWeightConfig[] = DEFAULT_AUTONOMOUS_CONFIG.weights,
    rng: RandomFn = Math.random
  ) {
    this.weights = weights;
    this.rng = rng;
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  isPaused(): boolean {
    return this.paused;
  }

  updateWeights(weights: readonly BehaviourWeightConfig[]): void {
    this.weights = weights;
  }

  forceNext(behaviour: AutonomousBehaviourId): void {
    this.forcedQueue.push(behaviour);
  }

  recordCompletion(behaviour: AutonomousBehaviourId, nowMs: number): void {
    this.lastEndedAt.set(behaviour, nowMs);
  }

  selectNext(nowMs: number): AutonomousBehaviourId | null {
    if (this.paused) {
      return null;
    }

    if (this.forcedQueue.length > 0) {
      const forced = this.forcedQueue.shift()!;
      this.recordSelection(forced);
      return forced;
    }

    const eligible = this.weights.filter((entry) => {
      if (entry.weight <= 0) return false;
      if (
        this.lastSelected === entry.id &&
        this.consecutiveCount >= entry.maxConsecutive
      ) {
        return false;
      }
      const lastEnded = this.lastEndedAt.get(entry.id);
      if (lastEnded !== undefined && nowMs - lastEnded < entry.cooldownMs) {
        return false;
      }
      return true;
    });

    const pool =
      eligible.length > 0
        ? eligible
        : this.weights.filter((entry) => entry.weight > 0);

    if (pool.length === 0) {
      return null;
    }

    const totalWeight = pool.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = this.rng() * totalWeight;
    let chosen = pool[pool.length - 1].id;

    for (const entry of pool) {
      roll -= entry.weight;
      if (roll <= 0) {
        chosen = entry.id;
        break;
      }
    }

    this.recordSelection(chosen);
    return chosen;
  }

  private recordSelection(chosen: AutonomousBehaviourId): void {
    if (this.lastSelected === chosen) {
      this.consecutiveCount += 1;
    } else {
      this.lastSelected = chosen;
      this.consecutiveCount = 1;
    }
  }
}
