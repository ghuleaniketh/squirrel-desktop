import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { AnimationPlayer } from "../src/animation/AnimationPlayer.js";
import { AutonomousController } from "../src/behaviour/AutonomousController.js";
import { DEFAULT_AUTONOMOUS_CONFIG } from "../src/behaviour/BehaviourConfig.js";
import { BehaviourScheduler } from "../src/behaviour/BehaviourScheduler.js";
import { CursorGrabStateMachine } from "../src/behaviour/CursorGrabStateMachine.js";
import {
  chooseSafeDestination,
  clampPositionToWorkArea,
  pickDirectionForDelta,
} from "../src/movement/MovementController.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const registryPath = path.resolve(__dirname, "../../../squirrel-assets/registry.json");
const ANIMATION_REGISTRY = JSON.parse(fs.readFileSync(registryPath, "utf8")).animations;

function makeSeededRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test("BehaviourScheduler respects weights, cooldowns, and maxConsecutive", () => {
  const scheduler = new BehaviourScheduler(
    [
      { id: "eat", weight: 50, cooldownMs: 10_000, maxConsecutive: 1 },
      { id: "explore", weight: 50, cooldownMs: 0, maxConsecutive: 2 },
    ],
    () => 0.1 // always picks first eligible entry
  );

  const first = scheduler.selectNext(1_000);
  assert.equal(first, "eat");
  scheduler.recordCompletion("eat", 1_500);

  // Immediately after, eat is both maxConsecutive=1 and on 10s cooldown -> must pick explore
  const second = scheduler.selectNext(2_000);
  assert.equal(second, "explore");

  // Even after explore, eat is still on cooldown until 11_500
  const third = scheduler.selectNext(5_000);
  assert.equal(third, "explore");

  // Now explore hit maxConsecutive=2, and eat cooldown expired at 12_000 -> picks eat
  const fourth = scheduler.selectNext(12_000);
  assert.equal(fourth, "eat");
});

test("BehaviourScheduler pause and resume control selection", () => {
  const scheduler = new BehaviourScheduler(
    DEFAULT_AUTONOMOUS_CONFIG.weights,
    makeSeededRng(7)
  );
  scheduler.pause();
  assert.equal(scheduler.isPaused(), true);
  assert.equal(scheduler.selectNext(1000), null);

  scheduler.resume();
  assert.equal(scheduler.isPaused(), false);
  assert.notEqual(scheduler.selectNext(1000), null);
});

test("MovementController selects safe destinations on the floor and picks horizontal directions", () => {
  const workArea = { x: 100, y: 50, width: 1000, height: 600 };
  const expectedFloorY = 50 + 600 - 128 + 14;
  const rng = makeSeededRng(99);

  for (let i = 0; i < 20; i++) {
    const dest = chooseSafeDestination(
      { x: 120, y: expectedFloorY },
      workArea,
      128,
      { minDistancePx: 80, maxDistancePx: 300 },
      rng
    );
    assert.ok(dest.x >= workArea.x && dest.x <= workArea.x + workArea.width - 128);
    assert.equal(dest.y, expectedFloorY);
  }

  const clamped = clampPositionToWorkArea({ x: -50, y: 9999 }, workArea, 128);
  assert.deepEqual(clamped, { x: 100, y: expectedFloorY });

  assert.equal(pickDirectionForDelta(20, 5), "right");
  assert.equal(pickDirectionForDelta(-20, 5), "left");
  assert.equal(pickDirectionForDelta(3, 18), "front");
  assert.equal(pickDirectionForDelta(3, -18), "back");
});

test("AutonomousController completes Eating and Sleeping cleanly without premature interruption", () => {
  const player = new AnimationPlayer(ANIMATION_REGISTRY, "idle", "front");
  const controller = new AutonomousController(
    DEFAULT_AUTONOMOUS_CONFIG,
    makeSeededRng(123)
  );
  controller.setEnabled(true, player);

  // Force Eat (16 frames * 130ms = 2080ms)
  controller.forceBehaviour("eat", player, 0);
  assert.equal(controller.getStatus(player).state, "EATING");
  assert.equal(player.getState().animationId, "eat");

  let t = 0;
  for (let step = 0; step < 30; step++) {
    t += 100;
    const change = player.update(100);
    controller.update(100, t, player, change);
  }
  // After eat completes, transitions to WAITING -> idle
  assert.equal(controller.getStatus(player).state, "WAITING");
  assert.equal(player.getState().animationId, "idle");

  // Force Sleep (configurable duration 6000..10500ms)
  controller.resume(0);
  controller.forceBehaviour("sleep", player, t);
  assert.equal(controller.getStatus(player).state, "SLEEPING");
  assert.equal(player.getState().animationId, "sleep");

  for (let step = 0; step < 120; step++) {
    t += 100;
    const change = player.update(100);
    controller.update(100, t, player, change);
    if (controller.getStatus(player).state === "WAITING") break;
  }
  assert.equal(controller.getStatus(player).state, "WAITING");
  assert.equal(player.getState().animationId, "idle");
});

test("Interaction priority interrupts autonomous movement and resumes after M2 recovery", () => {
  const player = new AnimationPlayer(ANIMATION_REGISTRY, "idle", "front");
  const controller = new AutonomousController(
    DEFAULT_AUTONOMOUS_CONFIG,
    makeSeededRng(55)
  );
  const grabMachine = new CursorGrabStateMachine();
  const workArea = { x: 0, y: 0, width: 1280, height: 720 };

  controller.setSpatialContext({ x: 400, y: 400 }, workArea, 128);
  controller.setEnabled(true, player);
  controller.forceBehaviour("explore", player, 1_000);
  assert.equal(controller.getStatus(player).state, "EXPLORING");
  assert.notEqual(controller.getStatus(player).destination, null);

  // User grabs squirrel -> autonomous pauses & cancels destination immediately
  controller.interruptForInteraction(player);
  assert.equal(controller.isPaused(), true);
  assert.equal(controller.getStatus(player).destination, null);

  grabMachine.startGrab(player);
  assert.equal(grabMachine.getPhase(), "GRABBING");

  // Advance through grab -> hang -> release -> fall -> floor-fall -> idle
  for (let i = 0; i < 16; i++) {
    const ch = player.update(95);
    if (ch) grabMachine.onFrameUpdate(ch, player);
  }
  assert.equal(grabMachine.getPhase(), "HANGING");

  grabMachine.releaseGrab(player);
  assert.equal(grabMachine.getPhase(), "FALLING");

  for (let i = 0; i < 40; i++) {
    const ch = player.update(100);
    if (ch) grabMachine.onFrameUpdate(ch, player);
    if (grabMachine.getPhase() === "IDLE") break;
  }
  assert.equal(grabMachine.getPhase(), "IDLE");
  assert.equal(player.getState().animationId, "idle");

  // Resume autonomous after M2 recovery
  controller.resumeAfterInteraction({ x: 400, y: 592 }, workArea);
  assert.equal(controller.isPaused(), false);
  assert.equal(controller.getStatus(player).state, "WAITING");

  // Wait past resumeDelayAfterInteractionMs (1500ms) -> begins next autonomous action
  const ch = player.update(1_600);
  controller.update(1_600, 10_000, player, ch);
  assert.notEqual(controller.getStatus(player).state, "WAITING");
});
