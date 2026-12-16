import type { AutonomousBehaviourId } from "@squirrel/shared-types";

export type RandomFn = () => number;

export interface BehaviourWeightConfig {
  id: AutonomousBehaviourId;
  weight: number;
  cooldownMs: number;
  maxConsecutive: number;
}

export interface AutonomousConfig {
  weights: readonly BehaviourWeightConfig[];
  waitRangeMs: readonly [number, number];
  restDurationRangeMs: readonly [number, number];
  sleepDurationRangeMs: readonly [number, number];
  walkSpeedPxPerSec: number;
  runSpeedPxPerSec: number;
  walkDistanceRangePx: readonly [number, number];
  runDistanceRangePx: readonly [number, number];
  resumeDelayAfterInteractionMs: number;
}

export const DEFAULT_AUTONOMOUS_CONFIG: AutonomousConfig = {
  weights: [
    { id: "explore", weight: 35, cooldownMs: 0, maxConsecutive: 2 },
    { id: "run", weight: 10, cooldownMs: 8_000, maxConsecutive: 1 },
    { id: "look", weight: 15, cooldownMs: 3_000, maxConsecutive: 1 },
    { id: "curious", weight: 10, cooldownMs: 10_000, maxConsecutive: 1 },
    { id: "sit", weight: 10, cooldownMs: 12_000, maxConsecutive: 1 },
    { id: "sleep", weight: 5, cooldownMs: 30_000, maxConsecutive: 1 },
    { id: "jump", weight: 5, cooldownMs: 9_000, maxConsecutive: 1 },
    { id: "playful", weight: 5, cooldownMs: 12_000, maxConsecutive: 1 },
    { id: "eat", weight: 5, cooldownMs: 22_000, maxConsecutive: 1 },
  ],
  waitRangeMs: [900, 2_500],
  restDurationRangeMs: [3_000, 6_000],
  sleepDurationRangeMs: [6_000, 10_500],
  walkSpeedPxPerSec: 72,
  runSpeedPxPerSec: 150,
  walkDistanceRangePx: [90, 320],
  runDistanceRangePx: [120, 260],
  resumeDelayAfterInteractionMs: 1_500,
};

export function randomInRange(
  min: number,
  max: number,
  rng: RandomFn
): number {
  return min + rng() * (max - min);
}
