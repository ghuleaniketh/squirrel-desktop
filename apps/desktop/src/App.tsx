import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_SQUIRREL_SETTINGS } from "@squirrel/core";
import type {
  AutonomousBehaviourId,
  AutonomousStatusSnapshot,
  CursorGrabPhase,
  Direction,
  PlatformCapabilities,
  SpeechBubbleState,
  SquirrelSettings,
} from "@squirrel/shared-types";
import { DevPanel } from "./components/DevPanel";
import {
  SquirrelCanvas,
  type SquirrelCanvasHandle,
} from "./components/SquirrelCanvas";
import { useSquirrelDrag } from "./hooks/useSquirrelDrag";

export function App() {
  const [animationId, setAnimationId] = useState<string>("idle");
  const [direction, setDirection] = useState<Direction>("front");
  const [grabPhase, setGrabPhase] = useState<CursorGrabPhase>("IDLE");
  const [settings, setSettings] = useState<SquirrelSettings>(
    DEFAULT_SQUIRREL_SETTINGS
  );
  const [autonomousStatus, setAutonomousStatus] =
    useState<AutonomousStatusSnapshot | null>(null);
  const [speechBubble, setSpeechBubble] = useState<SpeechBubbleState | null>(
    null
  );
  const [lastProximityReaction, setLastProximityReaction] = useState("");
  const [devPanelOpen, setDevPanelOpen] = useState(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [capabilities, setCapabilities] = useState<PlatformCapabilities | null>(
    null
  );
  const [assetStats, setAssetStats] = useState<{
    loaded: number;
    failed: number;
  } | null>(null);

  const canvasHandleRef = useRef<SquirrelCanvasHandle | null>(null);

  useEffect(() => {
    void window.squirrelDesktop
      ?.getPlatformCapabilities()
      .then((caps) => setCapabilities(caps));

    void window.squirrelDesktop?.getSettings().then((loaded) => {
      if (loaded) {
        setSettings(loaded);
        canvasHandleRef.current?.applySettings(loaded);
      }
    });

    const unsubSettings = window.squirrelDesktop?.onSettingsChanged((next) => {
      setSettings(next);
      canvasHandleRef.current?.applySettings(next);
    });

    const unsubMenu = window.squirrelDesktop?.onMenuAction((action) => {
      if (action === "menu-open") {
        canvasHandleRef.current?.setMenuOpen(true);
      } else if (action === "menu-close") {
        canvasHandleRef.current?.setMenuOpen(false);
      }
    });

    return () => {
      unsubSettings?.();
      unsubMenu?.();
    };
  }, []);

  const selectManualAnimation = useCallback((id: string) => {
    canvasHandleRef.current?.cancelGrab();
    canvasHandleRef.current?.setAutonomousEnabled(false);
    setAnimationId(id);
  }, []);

  const toggleAutonomous = useCallback(() => {
    const next = !settings.autonomousEnabled;
    void window.squirrelDesktop?.updateSettings({ autonomousEnabled: next });
  }, [settings.autonomousEnabled]);

  const togglePauseAutonomous = useCallback(() => {
    const currentlyPaused = autonomousStatus?.paused ?? false;
    canvasHandleRef.current?.setAutonomousPaused(!currentlyPaused);
  }, [autonomousStatus?.paused]);

  const handleForceBehaviour = useCallback((behaviour: AutonomousBehaviourId) => {
    canvasHandleRef.current?.forceBehaviour(behaviour);
  }, []);

  const devPanelOpenRef = useRef(devPanelOpen);
  devPanelOpenRef.current = devPanelOpen;

  const handleAutonomousStatusChange = useCallback(
    (status: AutonomousStatusSnapshot) => {
      if (devPanelOpenRef.current) {
        setAutonomousStatus(status);
      }
    },
    []
  );

  const handleSpeechChange = useCallback((bubble: SpeechBubbleState | null) => {
    if (devPanelOpenRef.current) {
      setSpeechBubble(bubble);
    }
  }, []);
  const toggleDevPanel = useCallback(() => {
    setDevPanelOpen((prev) => {
      const next = !prev;
      void window.squirrelDesktop?.setPanelExpanded(next);
      return next;
    });
  }, []);

  const toggleAlwaysOnTop = useCallback(() => {
    setAlwaysOnTop((prev) => {
      const next = !prev;
      void window.squirrelDesktop?.setAlwaysOnTop(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      switch (e.key.toLowerCase()) {
        case "1":
          selectManualAnimation("idle");
          break;
        case "2":
          selectManualAnimation("walk");
          break;
        case "3":
          selectManualAnimation("wave");
          break;
        case "4":
          selectManualAnimation("run");
          break;
        case "arrowdown":
        case "s":
          setDirection("front");
          break;
        case "arrowup":
        case "w":
          setDirection("back");
          break;
        case "arrowleft":
        case "a":
          setDirection("left");
          break;
        case "arrowright":
        case "d":
          if (e.key.toLowerCase() === "d" && !e.shiftKey) {
            toggleDevPanel();
          } else {
            setDirection("right");
          }
          break;
        case "t":
          toggleAlwaysOnTop();
          break;
        case "q":
        case "escape":
          void window.squirrelDesktop?.closeApp();
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectManualAnimation, toggleAlwaysOnTop, toggleDevPanel]);

  const handleQuickClick = useCallback(() => {
    canvasHandleRef.current?.playQuickWave();
  }, []);

  const handleGrabStart = useCallback(() => {
    canvasHandleRef.current?.startGrab();
  }, []);

  const handleGrabEnd = useCallback(() => {
    canvasHandleRef.current?.releaseGrab();
  }, []);

  const { isDragging, dragHandlers } = useSquirrelDrag({
    direction,
    spriteScale: 2,
    onQuickClick: handleQuickClick,
    onGrabStart: handleGrabStart,
    onGrabEnd: handleGrabEnd,
  });

  return (
    <main
      className="pet-stage"
      onContextMenu={(e) => {
        e.preventDefault();
        void window.squirrelDesktop?.showContextMenu();
      }}
    >
      <SquirrelCanvas
        ref={canvasHandleRef}
        animationId={animationId}
        direction={direction}
        settings={settings}
        isDragging={isDragging}
        dragHandlers={dragHandlers}
        onAnimationChange={setAnimationId}
        onDirectionChange={setDirection}
        onGrabPhaseChange={setGrabPhase}
        onAutonomousStatusChange={handleAutonomousStatusChange}
        onSpeechChange={handleSpeechChange}
        onProximityReactionChange={setLastProximityReaction}
        onAssetsLoaded={setAssetStats}
      />

      {devPanelOpen && (
        <DevPanel
          animationId={animationId}
          direction={direction}
          grabPhase={grabPhase}
          autonomousStatus={autonomousStatus}
          settings={settings}
          speechBubble={speechBubble}
          lastProximityReaction={lastProximityReaction}
          alwaysOnTop={alwaysOnTop}
          capabilities={capabilities}
          assetStats={assetStats}
          onSelectAnimation={selectManualAnimation}
          onSelectDirection={setDirection}
          onToggleAutonomous={toggleAutonomous}
          onTogglePauseAutonomous={togglePauseAutonomous}
          onForceBehaviour={handleForceBehaviour}
          onForceSpeech={() => canvasHandleRef.current?.forceSpeech()}
          onTriggerProximity={() =>
            canvasHandleRef.current?.triggerProximityReaction()
          }
          onOpenSettings={() =>
            void window.squirrelDesktop?.openSettingsWindow()
          }
          onToggleAlwaysOnTop={toggleAlwaysOnTop}
          onCloseApp={() => void window.squirrelDesktop?.closeApp()}
        />
      )}
    </main>
  );
}
