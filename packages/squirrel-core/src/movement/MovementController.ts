import {
  PET_FOOT_BOTTOM_OFFSET_PX,
  type Direction,
  type WindowPosition,
  type WorkAreaBounds,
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
  const maxY =
    workArea.y +
    Math.max(0, workArea.height - windowSize + PET_FOOT_BOTTOM_OFFSET_PX);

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
  const maxX = Math.max(minX, workArea.x + workArea.width - windowSize - margin);
  const floorY = Math.round(
    workArea.y +
      Math.max(0, workArea.height - windowSize + PET_FOOT_BOTTOM_OFFSET_PX)
  );

  if (maxX === minX) {
    return { x: Math.round(minX), y: floorY };
  }

  const distance =
    options.minDistancePx +
    rng() * Math.max(0, options.maxDistancePx - options.minDistancePx);
  const primaryDir = rng() < 0.5 ? -1 : 1;

  for (const dir of [primaryDir, -primaryDir]) {
    const clampedX = Math.round(
      Math.min(Math.max(current.x + dir * distance, minX), maxX)
    );
    if (Math.abs(clampedX - current.x) >= 16) {
      return { x: clampedX, y: floorY };
    }
  }

  const fallbackX =
    Math.abs(maxX - current.x) >= Math.abs(current.x - minX) ? maxX : minX;
  return {
    x: Math.round(fallbackX),
    y: floorY,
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
  const maxY =
    workArea.y +
    Math.max(0, workArea.height - windowSize + PET_FOOT_BOTTOM_OFFSET_PX);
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
