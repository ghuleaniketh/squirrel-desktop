import type {
  AutonomousBehaviourId,
  MovementFrequency,
  PersonalityType,
  SpeechFrequency,
  SquirrelSettings,
} from "@squirrel/shared-types";
import {
  DEFAULT_AUTONOMOUS_CONFIG,
  type AutonomousConfig,
  type BehaviourWeightConfig,
} from "./BehaviourConfig.js";

export const DEFAULT_SQUIRREL_SETTINGS: SquirrelSettings = {
  schemaVersion: 1,
  autonomousEnabled: true,
  movementFrequency: "high",
  personality: "balanced",
  speechEnabled: true,
  speechFrequency: "frequent",
  proximityEnabled: true,
};

const VALID_MOVEMENT = new Set<MovementFrequency>(["low", "moderate", "high"]);
const VALID_PERSONALITY = new Set<PersonalityType>([
  "balanced",
  "playful",
  "sleepy",
  "curious",
]);
const VALID_SPEECH = new Set<SpeechFrequency>(["minimal", "normal", "frequent"]);

export function validateSquirrelSettings(raw: unknown): SquirrelSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_SQUIRREL_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    schemaVersion: 1,
    autonomousEnabled:
      typeof obj.autonomousEnabled === "boolean"
        ? obj.autonomousEnabled
        : DEFAULT_SQUIRREL_SETTINGS.autonomousEnabled,
    movementFrequency: VALID_MOVEMENT.has(
      obj.movementFrequency as MovementFrequency
    )
      ? (obj.movementFrequency as MovementFrequency)
      : DEFAULT_SQUIRREL_SETTINGS.movementFrequency,
    personality: VALID_PERSONALITY.has(obj.personality as PersonalityType)
      ? (obj.personality as PersonalityType)
      : DEFAULT_SQUIRREL_SETTINGS.personality,
    speechEnabled:
      typeof obj.speechEnabled === "boolean"
        ? obj.speechEnabled
        : DEFAULT_SQUIRREL_SETTINGS.speechEnabled,
    speechFrequency: VALID_SPEECH.has(obj.speechFrequency as SpeechFrequency)
      ? (obj.speechFrequency as SpeechFrequency)
      : DEFAULT_SQUIRREL_SETTINGS.speechFrequency,
    proximityEnabled:
      typeof obj.proximityEnabled === "boolean"
        ? obj.proximityEnabled
        : DEFAULT_SQUIRREL_SETTINGS.proximityEnabled,
  };
}

export function isValidSettingPatch(
  patch: unknown
): patch is Partial<Omit<SquirrelSettings, "schemaVersion">> {
  if (!patch || typeof patch !== "object") return false;
  const obj = patch as Record<string, unknown>;
  if (
    "autonomousEnabled" in obj &&
    typeof obj.autonomousEnabled !== "boolean"
  ) {
    return false;
  }
  if (
    "movementFrequency" in obj &&
    !VALID_MOVEMENT.has(obj.movementFrequency as MovementFrequency)
  ) {
    return false;
  }
  if (
    "personality" in obj &&
    !VALID_PERSONALITY.has(obj.personality as PersonalityType)
  ) {
    return false;
  }
  if ("speechEnabled" in obj && typeof obj.speechEnabled !== "boolean") {
    return false;
  }
  if (
    "speechFrequency" in obj &&
    !VALID_SPEECH.has(obj.speechFrequency as SpeechFrequency)
  ) {
    return false;
  }
  if ("proximityEnabled" in obj && typeof obj.proximityEnabled !== "boolean") {
    return false;
  }
  return true;
}

const PERSONALITY_WEIGHT_MULTIPLIERS: Readonly<
  Record<PersonalityType, Partial<Record<AutonomousBehaviourId, number>>>
> = {
  balanced: {},
  playful: {
    jump: 2.6,
    playful: 3.0,
    run: 1.6,
    sleep: 0.5,
  },
  sleepy: {
    sit: 2.2,
    sleep: 3.2,
    eat: 1.4,
    run: 0.4,
    jump: 0.4,
  },
  curious: {
    look: 2.0,
    curious: 2.8,
    explore: 1.3,
    sleep: 0.6,
  },
};

const MOVEMENT_WAIT_RANGES: Readonly<
  Record<MovementFrequency, readonly [number, number]>
> = {
  high: [900, 2_500],
  moderate: [2_400, 5_000],
  low: [5_000, 9_500],
};

const MOVEMENT_EXPLORE_MULTIPLIER: Readonly<Record<MovementFrequency, number>> =
  {
    high: 1.0,
    moderate: 0.75,
    low: 0.45,
  };

export function buildAutonomousConfig(
  settings: SquirrelSettings
): AutonomousConfig {
  const personalityMults =
    PERSONALITY_WEIGHT_MULTIPLIERS[settings.personality] ?? {};
  const moveMult = MOVEMENT_EXPLORE_MULTIPLIER[settings.movementFrequency];

  const weights: BehaviourWeightConfig[] = DEFAULT_AUTONOMOUS_CONFIG.weights.map(
    (entry) => {
      let mult = personalityMults[entry.id] ?? 1.0;
      if (entry.id === "explore" || entry.id === "run") {
        mult *= moveMult;
      }
      return {
        ...entry,
        weight: Math.max(1, Math.round(entry.weight * mult)),
      };
    }
  );

  return {
    ...DEFAULT_AUTONOMOUS_CONFIG,
    weights,
    waitRangeMs:
      MOVEMENT_WAIT_RANGES[settings.movementFrequency] ??
      DEFAULT_AUTONOMOUS_CONFIG.waitRangeMs,
  };
}
