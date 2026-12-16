import type {
  Direction,
  WindowPosition,
  WorkAreaBounds,
} from "@squirrel/shared-types";
import type { RandomFn } from "../behaviour/BehaviourConfig.js";

export interface DestinationOptions {
  minDistancePx: number;
  maxDistancePx: number;
  marginPx?: number;
}

export interface MovementStepResult {
  rawPosition: { x: number; y: number };
  position: WindowPosition;
  direction: Direction;
  arrived: boolean;
}

export function clampPositionToWorkArea(
  pos: WindowPosition,
  workArea: WorkAreaBounds,
  windowSize: number
): WindowPosition {
  const minX = workArea.x;
  const minY = workArea.y;
  const maxX = workArea.x + Math.max(0, workArea.width - windowSize);
  const maxY = workArea.y + Math.max(0, workArea.height - windowSize);

  return {
    x: Math.round(Math.min(Math.max(pos.x, minX), maxX)),
    y: Math.round(Math.min(Math.max(pos.y, minY), maxY)),
  };
}

export function pickDirectionForDelta(
  dx: number,
  dy: number,
  fallback: Direction = "front"
): Direction {
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
    return fallback;
  }
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? "right" : "left";
  }
  return dy >= 0 ? "front" : "back";
}

export function chooseSafeDestination(
  current: WindowPosition,
  workArea: WorkAreaBounds,
  windowSize: number,
  options: DestinationOptions,
  rng: RandomFn = Math.random
): WindowPosition {
  const margin = options.marginPx ?? 16;
  const minX = workArea.x + margin;
  const minY = workArea.y + margin;
  const maxX = Math.max(minX, workArea.x + workArea.width - windowSize - margin);
  const maxY = Math.max(minY, workArea.y + workArea.height - windowSize - margin);

  if (maxX === minX && maxY === minY) {
    return clampPositionToWorkArea(current, workArea, windowSize);
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    const angle = rng() * Math.PI * 2;
    const distance =
      options.minDistancePx +
      rng() * Math.max(0, options.maxDistancePx - options.minDistancePx);
    const rawX = current.x + Math.cos(angle) * distance;
    const rawY = current.y + Math.sin(angle) * distance;
    const clamped = {
      x: Math.round(Math.min(Math.max(rawX, minX), maxX)),
      y: Math.round(Math.min(Math.max(rawY, minY), maxY)),
    };
    if (Math.hypot(clamped.x - current.x, clamped.y - current.y) >= 16) {
      return clamped;
    }
  }

  return {
    x: Math.round(minX + rng() * (maxX - minX)),
    y: Math.round(minY + rng() * (maxY - minY)),
  };
}

export function stepTowardDestination(
  current: { x: number; y: number },
  destination: WindowPosition,
  speedPxPerSec: number,
  deltaMs: number,
  workArea: WorkAreaBounds,
  windowSize: number,
  fallbackDirection: Direction = "front"
): MovementStepResult {
  const dx = destination.x - current.x;
  const dy = destination.y - current.y;
  const dist = Math.hypot(dx, dy);

  if (dist <= 1) {
    const pos = clampPositionToWorkArea(destination, workArea, windowSize);
    return {
      rawPosition: pos,
      position: pos,
      direction: pickDirectionForDelta(dx, dy, fallbackDirection),
      arrived: true,
    };
  }

  const maxStep = (speedPxPerSec * Math.max(0, deltaMs)) / 1000;
  if (maxStep >= dist) {
    const pos = clampPositionToWorkArea(destination, workArea, windowSize);
    return {
      rawPosition: pos,
      position: pos,
      direction: pickDirectionForDelta(dx, dy, fallbackDirection),
      arrived: true,
    };
  }

  const ratio = maxStep / dist;
  const minX = workArea.x;
  const minY = workArea.y;
  const maxX = workArea.x + Math.max(0, workArea.width - windowSize);
  const maxY = workArea.y + Math.max(0, workArea.height - windowSize);
  const rawPosition = {
    x: Math.min(Math.max(current.x + dx * ratio, minX), maxX),
    y: Math.min(Math.max(current.y + dy * ratio, minY), maxY),
  };
  const clamped = {
    x: Math.round(rawPosition.x),
    y: Math.round(rawPosition.y),
  };
  return {
    rawPosition,
    position: clamped,
    direction: pickDirectionForDelta(dx, dy, fallbackDirection),
    arrived: false,
  };
}
