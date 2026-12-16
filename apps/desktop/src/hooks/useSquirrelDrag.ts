import { useCallback, useEffect, useRef, useState } from "react";
import type React from "react";
import { getGrabAnchor } from "@squirrel/assets";
import type { Direction } from "@squirrel/shared-types";

const DRAG_THRESHOLD_PX = 4;
const HOLD_DELAY_MS = 140;

interface UseSquirrelDragOptions {
  direction: Direction;
  spriteScale?: number;
  onQuickClick?: () => void;
  onGrabStart?: () => void;
  onGrabEnd?: () => void;
}

export function useSquirrelDrag({
  direction,
  spriteScale = 2,
  onQuickClick,
  onGrabStart,
  onGrabEnd,
}: UseSquirrelDragOptions) {
  const [isDragging, setIsDragging] = useState(false);

  const pointerActiveRef = useRef(false);
  const grabActiveRef = useRef(false);
  const holdTimerRef = useRef<number | null>(null);
  const startScreenXRef = useRef(0);
  const startScreenYRef = useRef(0);
  const lastScreenXRef = useRef(0);
  const lastScreenYRef = useRef(0);
  const pendingTargetRef = useRef<{ x: number; y: number } | null>(null);
  const rafMoveScheduledRef = useRef(false);
  const directionRef = useRef(direction);
  directionRef.current = direction;

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearHoldTimer, [clearHoldTimer]);

  const flushPosition = useCallback(() => {
    rafMoveScheduledRef.current = false;
    const target = pendingTargetRef.current;
    pendingTargetRef.current = null;
    if (target) {
      void window.squirrelDesktop?.setWindowPosition(target.x, target.y);
    }
  }, []);

  const scheduleCursorAlign = useCallback(
    (screenX: number, screenY: number) => {
      const anchor = getGrabAnchor(directionRef.current);
      const targetX = Math.round(screenX - anchor.x * spriteScale);
      const targetY = Math.round(screenY - anchor.y * spriteScale);
      pendingTargetRef.current = { x: targetX, y: targetY };

      if (!rafMoveScheduledRef.current) {
        rafMoveScheduledRef.current = true;
        requestAnimationFrame(flushPosition);
      }
    },
    [flushPosition, spriteScale]
  );

  const beginGrab = useCallback(
    (screenX: number, screenY: number) => {
      if (grabActiveRef.current) return;
      clearHoldTimer();
      grabActiveRef.current = true;
      setIsDragging(true);
      onGrabStart?.();
      scheduleCursorAlign(screenX, screenY);
    },
    [clearHoldTimer, onGrabStart, scheduleCursorAlign]
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;

      pointerActiveRef.current = true;
      grabActiveRef.current = false;
      startScreenXRef.current = e.screenX;
      startScreenYRef.current = e.screenY;
      lastScreenXRef.current = e.screenX;
      lastScreenYRef.current = e.screenY;

      e.currentTarget.setPointerCapture(e.pointerId);

      clearHoldTimer();
      holdTimerRef.current = window.setTimeout(() => {
        if (pointerActiveRef.current && !grabActiveRef.current) {
          beginGrab(lastScreenXRef.current, lastScreenYRef.current);
        }
      }, HOLD_DELAY_MS);
    },
    [beginGrab, clearHoldTimer]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!pointerActiveRef.current) return;

      lastScreenXRef.current = e.screenX;
      lastScreenYRef.current = e.screenY;

      if (!grabActiveRef.current) {
        const totalDx = e.screenX - startScreenXRef.current;
        const totalDy = e.screenY - startScreenYRef.current;
        if (Math.hypot(totalDx, totalDy) < DRAG_THRESHOLD_PX) {
          return;
        }
        beginGrab(e.screenX, e.screenY);
        return;
      }

      scheduleCursorAlign(e.screenX, e.screenY);
    },
    [beginGrab, scheduleCursorAlign]
  );

  const finishPointer = useCallback(
    (e: React.PointerEvent<HTMLElement>, cancelled: boolean) => {
      if (!pointerActiveRef.current) return;

      clearHoldTimer();
      const wasGrabbing = grabActiveRef.current;
      pointerActiveRef.current = false;
      grabActiveRef.current = false;
      setIsDragging(false);

      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      if (wasGrabbing) {
        onGrabEnd?.();
      } else if (!cancelled) {
        onQuickClick?.();
      }
    },
    [clearHoldTimer, onGrabEnd, onQuickClick]
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      finishPointer(e, false);
    },
    [finishPointer]
  );

  const onPointerCancel = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      finishPointer(e, true);
    },
    [finishPointer]
  );

  return {
    isDragging,
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
    },
  };
}
