import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type React from "react";
import {
  ACORN_ASSET_PATH,
  ANIMATION_REGISTRY,
  buildFrameRelativePath,
  getEatAcornFrame,
  SPRITE_SIZE,
} from "@squirrel/assets";
import {
  AnimationPlayer,
  AutonomousController,
  buildAutonomousConfig,
  CursorGrabStateMachine,
  DEFAULT_SQUIRREL_SETTINGS,
  ProximityReactionController,
  SpeechBubbleController,
} from "@squirrel/core";
import {
  PET_FOOT_BOTTOM_OFFSET_PX,
  type AutonomousBehaviourId,
  type AutonomousStatusSnapshot,
  CursorGrabPhase,
  Direction,
  ProximityReactionType,
  SpeechBubbleState,
  SpeechContext,
  SquirrelSettings,
} from "@squirrel/shared-types";
import { SpriteCache } from "../pet/spriteCache";

const FALL_DURATION_MS = 760;
const FALL_IPC_INTERVAL_MS = 32;
const MOVE_IPC_INTERVAL_MS = 32;

export interface SquirrelCanvasHandle {
  startGrab: () => void;
  releaseGrab: () => void;
  cancelGrab: () => void;
  playQuickWave: () => void;
  setAutonomousEnabled: (enabled: boolean) => void;
  setAutonomousPaused: (paused: boolean) => void;
  forceBehaviour: (behaviour: AutonomousBehaviourId) => void;
  applySettings: (settings: SquirrelSettings) => void;
  forceSpeech: (context?: SpeechContext) => void;
  triggerProximityReaction: (reaction?: ProximityReactionType) => void;
  setMenuOpen: (open: boolean) => void;
}

interface SquirrelCanvasProps {
  animationId: string;
  direction: Direction;
  settings: SquirrelSettings;
  isDragging: boolean;
  dragHandlers: {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLElement>) => void;
  };
  onAnimationChange?: (animationId: string) => void;
  onDirectionChange?: (direction: Direction) => void;
  onGrabPhaseChange?: (phase: CursorGrabPhase) => void;
  onAutonomousStatusChange?: (status: AutonomousStatusSnapshot) => void;
  onSpeechChange?: (bubble: SpeechBubbleState | null) => void;
  onProximityReactionChange?: (reaction: string) => void;
  onAssetsLoaded?: (stats: { loaded: number; failed: number }) => void;
}

function behaviourToSpeechContext(
  behaviour: AutonomousBehaviourId | null,
  animationId: string
): SpeechContext {
  switch (behaviour) {
    case "explore":
      return "walk";
    case "run":
      return "run";
    case "look":
      return "look";
    case "curious":
      return "curious";
    case "jump":
      return "jump";
    case "sit":
      return "sit";
    case "sleep":
      return "sleep";
    case "eat":
      return "eat";
    case "playful":
      if (animationId === "laugh") return "laugh";
      if (animationId === "wave") return "wave";
      return "happy";
    default:
      return "idle";
  }
}

export const SquirrelCanvas = forwardRef<
  SquirrelCanvasHandle,
  SquirrelCanvasProps
>(function SquirrelCanvas(
  {
    animationId,
    direction,
    settings,
    isDragging,
    dragHandlers,
    onAnimationChange,
    onDirectionChange,
    onGrabPhaseChange,
    onAutonomousStatusChange,
    onSpeechChange,
    onProximityReactionChange,
    onAssetsLoaded,
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cacheRef = useRef<SpriteCache | null>(null);
  const playerRef = useRef<AnimationPlayer | null>(null);
  const grabMachineRef = useRef<CursorGrabStateMachine | null>(null);
  const autonomousRef = useRef<AutonomousController | null>(null);
  const speechRef = useRef<SpeechBubbleController | null>(null);
  const proximityRef = useRef<ProximityReactionController | null>(null);

  const quickWaveActiveRef = useRef(false);
  const proximityActiveRef = useRef(false);
  const menuOpenRef = useRef(false);
  const lastMoveIpcRef = useRef<{ at: number; x: number; y: number }>({
    at: 0,
    x: Number.NaN,
    y: Number.NaN,
  });

  const onAnimationChangeRef = useRef(onAnimationChange);
  const onDirectionChangeRef = useRef(onDirectionChange);
  const onGrabPhaseChangeRef = useRef(onGrabPhaseChange);
  const onAutonomousStatusChangeRef = useRef(onAutonomousStatusChange);
  const onSpeechChangeRef = useRef(onSpeechChange);
  const onProximityReactionChangeRef = useRef(onProximityReactionChange);
  onAnimationChangeRef.current = onAnimationChange;
  onDirectionChangeRef.current = onDirectionChange;
  onGrabPhaseChangeRef.current = onGrabPhaseChange;
  onAutonomousStatusChangeRef.current = onAutonomousStatusChange;
  onSpeechChangeRef.current = onSpeechChange;
  onProximityReactionChangeRef.current = onProximityReactionChange;

  const fallMotionRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    targetY: number;
    startedAt: number;
    lastIpcAt: number;
  } | null>(null);

  const publishSpeech = (bubble: SpeechBubbleState | null) => {
    if (!bubble) return;
    onSpeechChangeRef.current?.(bubble);
    void window.squirrelDesktop?.updateSpeechBubble(bubble);
  };

  const emitStatus = () => {
    const player = playerRef.current;
    const auto = autonomousRef.current;
    if (player && auto) {
      onAutonomousStatusChangeRef.current?.(auto.getStatus(player));
    }
  };

  const syncSpatialContextAndResume = () => {
    const auto = autonomousRef.current;
    if (!auto || !auto.isEnabled()) return;
    void Promise.all([
      window.squirrelDesktop?.getWindowPosition(),
      window.squirrelDesktop?.getWorkArea(),
    ]).then(([pos, area]) => {
      auto.resumeAfterInteraction(pos ?? null, area ?? null);
      emitStatus();
    });
  };

  const drawCurrentFrame = () => {
    const canvas = canvasRef.current;
    const cache = cacheRef.current;
    const player = playerRef.current;
    if (!canvas || !cache || !player) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const state = player.getState();
    const relPath = buildFrameRelativePath(
      state.animationId,
      state.direction,
      state.frameIndex
    );
    const img = cache.getFrame(relPath);

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    if (img) {
      ctx.drawImage(img, 0, 0, SPRITE_SIZE, SPRITE_SIZE);
    }

    if (state.animationId === "eat") {
      const acorn = getEatAcornFrame(state.direction, state.frameIndex);
      if (acorn.visible) {
        const acornImg = cache.getFrame(ACORN_ASSET_PATH);
        if (acornImg) {
          ctx.drawImage(acornImg, acorn.x, acorn.y, SPRITE_SIZE, SPRITE_SIZE);
        }
      }
    }
  };

  const runProximityReaction = (
    reaction: ProximityReactionType,
    dir: Direction
  ) => {
    const player = playerRef.current;
    const auto = autonomousRef.current;
    const speech = speechRef.current;
    if (!player) return;

    auto?.interruptForInteraction(player);
    proximityActiveRef.current = true;
    player.setDirection(dir);
    player.setAnimation(reaction, true);
    onDirectionChangeRef.current?.(dir);
    onAnimationChangeRef.current?.(reaction);
    onProximityReactionChangeRef.current?.(`${reaction} (${dir})`);
    emitStatus();
    drawCurrentFrame();

    const bubble = speech?.trySpeak("proximity", performance.now(), false);
    publishSpeech(bubble ?? null);
  };

  useImperativeHandle(ref, () => ({
    startGrab() {
      const player = playerRef.current;
      const machine = grabMachineRef.current;
      const auto = autonomousRef.current;
      const speech = speechRef.current;
      if (!player || !machine) return;

      quickWaveActiveRef.current = false;
      proximityActiveRef.current = false;
      fallMotionRef.current = null;
      auto?.interruptForInteraction(player);

      const phase = machine.startGrab(player);
      onGrabPhaseChangeRef.current?.(phase);
      onAnimationChangeRef.current?.("grab");
      publishSpeech(speech?.trySpeak("grab", performance.now(), true) ?? null);
      emitStatus();
      drawCurrentFrame();
    },
    releaseGrab() {
      const player = playerRef.current;
      const machine = grabMachineRef.current;
      const speech = speechRef.current;
      if (!player || !machine) return;
      if (!machine.releaseGrab(player)) return;

      onGrabPhaseChangeRef.current?.("FALLING");
      onAnimationChangeRef.current?.("fall");
      publishSpeech(speech?.trySpeak("release", performance.now(), true) ?? null);
      drawCurrentFrame();

      void Promise.all([
        window.squirrelDesktop?.getWindowPosition(),
        window.squirrelDesktop?.getWorkArea(),
      ]).then(([pos, area]) => {
        if (!pos || !area || machine.getPhase() !== "FALLING") return;
        const floorY =
          area.y + Math.max(0, area.height - 128 + PET_FOOT_BOTTOM_OFFSET_PX);
        if (pos.y < floorY) {
          fallMotionRef.current = {
            active: true,
            startX: pos.x,
            startY: pos.y,
            targetY: floorY,
            startedAt: performance.now(),
            lastIpcAt: 0,
          };
        }
      });
    },
    cancelGrab() {
      const player = playerRef.current;
      const machine = grabMachineRef.current;
      if (!player || !machine) return;
      fallMotionRef.current = null;
      if (machine.isActive()) {
        machine.cancel(player);
        onGrabPhaseChangeRef.current?.("IDLE");
      }
    },
    playQuickWave() {
      const player = playerRef.current;
      const auto = autonomousRef.current;
      const speech = speechRef.current;
      if (!player) return;

      auto?.interruptForInteraction(player);
      proximityActiveRef.current = false;
      quickWaveActiveRef.current = true;
      player.setAnimation("wave", true);
      onAnimationChangeRef.current?.("wave");
      publishSpeech(speech?.trySpeak("click", performance.now(), true) ?? null);
      emitStatus();
      drawCurrentFrame();
    },
    setAutonomousEnabled(enabled: boolean) {
      const player = playerRef.current;
      const auto = autonomousRef.current;
      if (!player || !auto) return;
      auto.setEnabled(enabled, player);
      if (enabled) {
        void Promise.all([
          window.squirrelDesktop?.getWindowPosition(),
          window.squirrelDesktop?.getWorkArea(),
        ]).then(([pos, area]) => {
          if (pos && area) {
            auto.setSpatialContext(pos, area, 128);
          }
          emitStatus();
        });
      } else {
        onAnimationChangeRef.current?.(player.getState().animationId);
        emitStatus();
        drawCurrentFrame();
      }
    },
    setAutonomousPaused(paused: boolean) {
      const auto = autonomousRef.current;
      if (!auto) return;
      if (paused) auto.pause();
      else auto.resume(300);
      emitStatus();
    },
    forceBehaviour(behaviour: AutonomousBehaviourId) {
      const player = playerRef.current;
      const auto = autonomousRef.current;
      const speech = speechRef.current;
      if (!player || !auto) return;
      if (!auto.isEnabled()) auto.setEnabled(true, player);
      if (auto.isPaused()) auto.resume(0);
      const now = performance.now();
      auto.forceBehaviour(behaviour, player, now);
      const ps = player.getState();
      onAnimationChangeRef.current?.(ps.animationId);
      onDirectionChangeRef.current?.(ps.direction);
      const ctx = behaviourToSpeechContext(behaviour, ps.animationId);
      publishSpeech(speech?.trySpeak(ctx, now, false) ?? null);
      emitStatus();
      drawCurrentFrame();
    },
    applySettings(next: SquirrelSettings) {
      const player = playerRef.current;
      const auto = autonomousRef.current;
      const speech = speechRef.current;
      const prox = proximityRef.current;

      if (auto) {
        auto.updateConfig(buildAutonomousConfig(next));
        if (auto.isEnabled() !== next.autonomousEnabled) {
          auto.setEnabled(next.autonomousEnabled, player ?? undefined);
          if (next.autonomousEnabled) {
            syncSpatialContextAndResume();
          } else if (player) {
            onAnimationChangeRef.current?.(player.getState().animationId);
            drawCurrentFrame();
          }
        }
        emitStatus();
      }

      if (speech) {
        speech.setFrequency(next.speechFrequency);
        const cleared = speech.setEnabled(next.speechEnabled);
        if (cleared) {
          publishSpeech(cleared);
        }
      }

      if (prox) {
        prox.setEnabled(next.proximityEnabled);
      }
    },
    forceSpeech(context?: SpeechContext) {
      const player = playerRef.current;
      const speech = speechRef.current;
      const auto = autonomousRef.current;
      if (!speech || !player) return;
      const ctx =
        context ??
        behaviourToSpeechContext(
          auto?.getStatus(player).behaviour ?? null,
          player.getState().animationId
        );
      publishSpeech(speech.trySpeak(ctx, performance.now(), true));
    },
    triggerProximityReaction(reaction: ProximityReactionType = "curious") {
      const dir = playerRef.current?.getState().direction ?? "front";
      runProximityReaction(reaction, dir);
    },
    setMenuOpen(open: boolean) {
      menuOpenRef.current = open;
      const auto = autonomousRef.current;
      const player = playerRef.current;
      if (!auto) return;
      if (open) {
        auto.pause();
        emitStatus();
      } else if (auto.isEnabled() && player && !grabMachineRef.current?.isActive()) {
        syncSpatialContextAndResume();
      }
    },
  }));

  useEffect(() => {
    const initial = settings ?? DEFAULT_SQUIRREL_SETTINGS;
    const cache = new SpriteCache();
    const player = new AnimationPlayer(
      ANIMATION_REGISTRY,
      animationId,
      direction
    );
    const machine = new CursorGrabStateMachine();
    const auto = new AutonomousController(buildAutonomousConfig(initial));
    auto.setEnabled(initial.autonomousEnabled, player);
    const speech = new SpeechBubbleController({
      enabled: initial.speechEnabled,
      frequency: initial.speechFrequency,
    });
    const prox = new ProximityReactionController({
      enabled: initial.proximityEnabled,
    });

    cacheRef.current = cache;
    playerRef.current = player;
    grabMachineRef.current = machine;
    autonomousRef.current = auto;
    speechRef.current = speech;
    proximityRef.current = prox;

    void Promise.all([
      window.squirrelDesktop?.getWindowPosition(),
      window.squirrelDesktop?.getWorkArea(),
    ]).then(([pos, area]) => {
      if (pos && area) {
        auto.setSpatialContext(pos, area, 128);
      }
      emitStatus();
    });

    const unsubProximity = window.squirrelDesktop?.onProximityEvent(
      (payload) => {
        if (!proximityRef.current || !playerRef.current || !auto) return;
        const decision = proximityRef.current.evaluate(
          payload,
          performance.now(),
          machine.getPhase(),
          auto.getStatus(playerRef.current).state,
          menuOpenRef.current
        );
        if (decision) {
          runProximityReaction(decision.reaction, decision.direction);
        }
      }
    );

    const unsubWorkArea = window.squirrelDesktop?.onWorkAreaChanged(
      (workArea) => {
        auto.updateWorkArea(workArea);
      }
    );

    let rafId = 0;
    let lastTime = performance.now();
    let disposed = false;

    const tick = (now: number) => {
      if (disposed) return;

      const delta = now - lastTime;
      lastTime = now;

      const expiredBubble = speech.update(now);
      if (expiredBubble) {
        publishSpeech(expiredBubble);
      }

      const fallMotion = fallMotionRef.current;
      if (fallMotion?.active) {
        const elapsed = now - fallMotion.startedAt;
        const t = Math.min(1, elapsed / FALL_DURATION_MS);
        const eased = t * t;
        if (t >= 1 || now - fallMotion.lastIpcAt >= FALL_IPC_INTERVAL_MS) {
          fallMotion.lastIpcAt = now;
          const nextY = Math.round(
            fallMotion.startY + (fallMotion.targetY - fallMotion.startY) * eased
          );
          void window.squirrelDesktop?.setWindowPosition(
            fallMotion.startX,
            nextY
          );
          if (t >= 1) {
            fallMotionRef.current = null;
          }
        }
      }

      const prevPhase = machine.getPhase();
      const change = player.update(delta);
      let needsDraw = Boolean(change);

      if (change) {
        if (machine.isActive()) {
          const nextPhase = machine.onFrameUpdate(change, player);
          if (nextPhase !== prevPhase) {
            onGrabPhaseChangeRef.current?.(nextPhase);
            if (nextPhase === "HANGING") {
              publishSpeech(speech.trySpeak("hang", now, false));
            } else if (nextPhase === "FLOOR_FALL") {
              if (fallMotionRef.current) {
                const fm = fallMotionRef.current;
                fallMotionRef.current = null;
                void window.squirrelDesktop?.setWindowPosition(
                  fm.startX,
                  fm.targetY
                );
              }
              publishSpeech(speech.trySpeak("land", now, false));
            } else if (nextPhase === "RECOVERING") {
              publishSpeech(speech.trySpeak("recovery", now, false));
            } else if (nextPhase === "IDLE") {
              syncSpatialContextAndResume();
            }
          }
        } else if (
          (quickWaveActiveRef.current || proximityActiveRef.current) &&
          change.transitioned &&
          change.animationId === "idle"
        ) {
          quickWaveActiveRef.current = false;
          proximityActiveRef.current = false;
          syncSpatialContextAndResume();
        }

        if (change.transitioned) {
          onAnimationChangeRef.current?.(change.animationId);
        }
      }

      if (
        !machine.isActive() &&
        !quickWaveActiveRef.current &&
        !proximityActiveRef.current
      ) {
        const autoTick = auto.update(delta, now, player, change);
        if (autoTick.movedTo) {
          const { x, y } = autoTick.movedTo;
          const last = lastMoveIpcRef.current;
          if (
            (x !== last.x || y !== last.y) &&
            now - last.at >= MOVE_IPC_INTERVAL_MS
          ) {
            lastMoveIpcRef.current = { at: now, x, y };
            void window.squirrelDesktop?.setWindowPosition(x, y);
          }
        }
        if (autoTick.animationChanged) {
          const ps = player.getState();
          onAnimationChangeRef.current?.(ps.animationId);
          onDirectionChangeRef.current?.(ps.direction);
          needsDraw = true;

          const status = auto.getStatus(player);
          if (status.state !== "WAITING" && status.state !== "IDLE") {
            const ctx = behaviourToSpeechContext(
              status.behaviour,
              ps.animationId
            );
            publishSpeech(speech.trySpeak(ctx, now, false));
          }
        }
        if (autoTick.statusChanged) {
          emitStatus();
        }
      }

      if (needsDraw) {
        drawCurrentFrame();
      }

      if (!document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    void cache.preload(ANIMATION_REGISTRY).then((stats) => {
      if (disposed) return;
      onAssetsLoaded?.(stats);
      drawCurrentFrame();
      if (!document.hidden) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    });

    return () => {
      disposed = true;
      unsubProximity?.();
      unsubWorkArea?.();
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const state = player.getState();
    let changed = false;
    if (state.animationId !== animationId) {
      player.setAnimation(animationId, true);
      changed = true;
    }
    if (state.direction !== direction) {
      player.setDirection(direction);
      changed = true;
    }
    if (changed) {
      drawCurrentFrame();
    }
  }, [animationId, direction]);

  return (
    <canvas
      ref={canvasRef}
      width={SPRITE_SIZE}
      height={SPRITE_SIZE}
      className={`pet-canvas${isDragging ? " dragging" : ""}`}
      title="Hold & drag to grab • Click to wave • Right-click for menu • D for DevPanel"
      {...dragHandlers}
    />
  );
});
