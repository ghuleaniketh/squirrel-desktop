import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_SQUIRREL_SETTINGS,
  buildAutonomousConfig,
  isValidSettingPatch,
  validateSquirrelSettings,
} from "../src/behaviour/PersonalityConfig.js";
import { ProximityReactionController } from "../src/behaviour/ProximityReactionController.js";
import { SpeechBubbleController } from "../src/speech/SpeechBubbleController.js";

test("SpeechBubbleController handles context selection, cooldowns, global interval, repetition, disable, and expiration", () => {
  const speech = new SpeechBubbleController(
    { enabled: true, frequency: "frequent", messageDurationMs: 2_000 },
    () => 0.0 // always picks first non-recent candidate
  );

  // First contextual speech succeeds
  const b1 = speech.trySpeak("walk", 10_000);
  assert.ok(b1 && b1.visible && b1.context === "walk");

  // Global interval (4500ms for frequent) blocks immediate next speech
  assert.equal(speech.trySpeak("curious", 11_000), null);

  // After global interval passes, different category succeeds
  const b2 = speech.trySpeak("curious", 15_000);
  assert.ok(b2 && b2.visible && b2.context === "curious");

  // Category cooldown for walk (10_000ms) blocks walk at 19_600 (< 20_000)
  assert.equal(speech.trySpeak("walk", 19_600), null);

  // After walk cooldown passes, picks a different message (repetition prevention)
  const b3 = speech.trySpeak("walk", 21_000);
  assert.ok(b3 && b3.text !== b1.text);

  // Expiration clears bubble
  const expired = speech.update(23_000);
  assert.ok(expired && !expired.visible);

  // Frequency change to minimal enforces longer 18s global interval
  speech.setFrequency("minimal");
  assert.equal(speech.trySpeak("idle", 25_000), null);
  assert.ok(speech.trySpeak("idle", 40_000));

  // Disabling speech immediately clears active bubble and blocks new ones
  const cleared = speech.setEnabled(false);
  assert.ok(cleared && !cleared.visible);
  assert.equal(speech.trySpeak("grab", 45_000, true), null);
});

test("PersonalityConfig validates defaults, rejects invalid patches, and overrides behaviour weights", () => {
  assert.equal(DEFAULT_SQUIRREL_SETTINGS.movementFrequency, "high");
  assert.equal(DEFAULT_SQUIRREL_SETTINGS.personality, "balanced");
  assert.equal(DEFAULT_SQUIRREL_SETTINGS.speechFrequency, "frequent");
  assert.equal(DEFAULT_SQUIRREL_SETTINGS.speechEnabled, true);
  assert.equal(DEFAULT_SQUIRREL_SETTINGS.autonomousEnabled, true);

  assert.equal(isValidSettingPatch({ personality: "playful" }), true);
  assert.equal(isValidSettingPatch({ personality: "chaotic" }), false);
  assert.equal(isValidSettingPatch({ movementFrequency: "extreme" }), false);
  assert.equal(isValidSettingPatch({ speechEnabled: "yes" }), false);

  const sanitized = validateSquirrelSettings({
    schemaVersion: 99,
    personality: "invalid",
    movementFrequency: "low",
    speechEnabled: false,
  });
  assert.equal(sanitized.schemaVersion, 1);
  assert.equal(sanitized.personality, "balanced");
  assert.equal(sanitized.movementFrequency, "low");
  assert.equal(sanitized.speechEnabled, false);

  const sleepyCfg = buildAutonomousConfig({
    ...DEFAULT_SQUIRREL_SETTINGS,
    personality: "sleepy",
    movementFrequency: "low",
  });
  const sleepW = sleepyCfg.weights.find((w) => w.id === "sleep")!.weight;
  const runW = sleepyCfg.weights.find((w) => w.id === "run")!.weight;
  assert.ok(sleepW > runW);
  assert.deepEqual(sleepyCfg.waitRangeMs, [5_000, 9_500]);
});

test("ProximityReactionController enforces threshold, hysteresis, cooldowns, and interaction priority", () => {
  const prox = new ProximityReactionController(
    { enabled: true, triggerRadiusPx: 130, resetRadiusPx: 180, cooldownMs: 10_000 },
    () => 0.1 // look
  );

  // Too far
  assert.equal(
    prox.evaluate(
      { distancePx: 220, cursorX: 300, cursorY: 100, petCenterX: 100, petCenterY: 100 },
      1_000,
      "IDLE",
      "WAITING"
    ),
    null
  );

  // Blocked during M2 grab or non-interruptible EATING/SLEEPING
  assert.equal(
    prox.evaluate(
      { distancePx: 80, cursorX: 180, cursorY: 100, petCenterX: 100, petCenterY: 100 },
      1_000,
      "HANGING",
      "IDLE"
    ),
    null
  );
  assert.equal(
    prox.evaluate(
      { distancePx: 80, cursorX: 180, cursorY: 100, petCenterX: 100, petCenterY: 100 },
      1_000,
      "IDLE",
      "EATING"
    ),
    null
  );

  // Triggers when close in IDLE/WAITING
  const d1 = prox.evaluate(
    { distancePx: 80, cursorX: 180, cursorY: 100, petCenterX: 100, petCenterY: 100 },
    1_000,
    "IDLE",
    "WAITING"
  );
  assert.deepEqual(d1, { reaction: "look", direction: "right" });

  // Suppressed while still inside zone
  assert.equal(
    prox.evaluate(
      { distancePx: 90, cursorX: 190, cursorY: 100, petCenterX: 100, petCenterY: 100 },
      15_000,
      "IDLE",
      "WAITING"
    ),
    null
  );

  // Leave reset radius -> re-enter after cooldown -> triggers again
  prox.evaluate(
    { distancePx: 220, cursorX: 320, cursorY: 100, petCenterX: 100, petCenterY: 100 },
    16_000,
    "IDLE",
    "WAITING"
  );
  const d2 = prox.evaluate(
    { distancePx: 70, cursorX: 30, cursorY: 100, petCenterX: 100, petCenterY: 100 },
    17_000,
    "IDLE",
    "WAITING"
  );
  assert.deepEqual(d2, { reaction: "look", direction: "left" });
});
