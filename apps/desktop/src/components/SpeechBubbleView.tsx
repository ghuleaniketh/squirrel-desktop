import { useEffect, useState } from "react";
import type { SpeechBubbleState } from "@squirrel/shared-types";

export function SpeechBubbleView() {
  const [bubble, setBubble] = useState<SpeechBubbleState | null>(null);

  useEffect(() => {
    const unsub = window.squirrelDesktop?.onSpeechBubbleUpdate((next) => {
      setBubble(next);
    });
    return () => {
      unsub?.();
    };
  }, []);

  if (!bubble || !bubble.visible || !bubble.text) {
    return null;
  }

  return (
    <div className="speech-overlay">
      <div className="speech-bubble" role="status" aria-live="polite">
        <span className="speech-text">{bubble.text}</span>
        <span className="speech-tail" aria-hidden="true" />
      </div>
    </div>
  );
}
