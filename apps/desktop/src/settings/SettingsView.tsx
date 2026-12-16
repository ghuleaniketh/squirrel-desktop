import { useEffect, useState } from "react";
import type {
  MovementFrequency,
  PersonalityType,
  SpeechFrequency,
  SquirrelSettings,
} from "@squirrel/shared-types";

const MOVEMENT_OPTIONS: { value: MovementFrequency; label: string }[] = [
  { value: "high", label: "High" },
  { value: "moderate", label: "Moderate" },
  { value: "low", label: "Low" },
];

const PERSONALITY_OPTIONS: { value: PersonalityType; label: string }[] = [
  { value: "balanced", label: "Balanced" },
  { value: "playful", label: "Playful" },
  { value: "sleepy", label: "Sleepy" },
  { value: "curious", label: "Curious" },
];

const SPEECH_OPTIONS: { value: SpeechFrequency; label: string }[] = [
  { value: "frequent", label: "Frequent" },
  { value: "normal", label: "Normal" },
  { value: "minimal", label: "Minimal" },
];

export function SettingsView() {
  const [settings, setSettings] = useState<SquirrelSettings | null>(null);
  const [settingsPath, setSettingsPath] = useState("");
  const [statusNote, setStatusNote] = useState("");

  useEffect(() => {
    void window.squirrelDesktop?.getSettings().then(setSettings);
    void window.squirrelDesktop?.getSettingsPath().then(setSettingsPath);
    const unsub = window.squirrelDesktop?.onSettingsChanged((next) => {
      setSettings(next);
    });
    return () => unsub?.();
  }, []);

  const update = (patch: Partial<Omit<SquirrelSettings, "schemaVersion">>) => {
    void window.squirrelDesktop?.updateSettings(patch).then((saved) => {
      setSettings(saved);
      setStatusNote("Saved");
      window.setTimeout(() => setStatusNote(""), 1200);
    });
  };

  const handleReset = () => {
    void window.squirrelDesktop?.resetSettings().then((reset) => {
      setSettings(reset);
      setStatusNote("Reset to defaults");
      window.setTimeout(() => setStatusNote(""), 1500);
    });
  };

  const handlePreviewSpeech = () => {
    void window.squirrelDesktop?.updateSpeechBubble({
      visible: true,
      text: "Hello! Previewing my speech bubble!",
      context: "wave",
      expiresAtMs: Date.now() + 3_000,
    });
  };

  if (!settings) {
    return <div className="settings-page">Loading settings…</div>;
  }

  return (
    <div className="settings-page">
      <header className="settings-header">
        <div>
          <h1>Squirrel Companion</h1>
          <p className="settings-sub">Personality &amp; Desktop Preferences</p>
        </div>
        {statusNote && <span className="settings-saved">{statusNote}</span>}
      </header>

      <section className="settings-card">
        <h2>Behaviour</h2>
        <label className="settings-row">
          <span>Autonomous Behaviour</span>
          <input
            type="checkbox"
            checked={settings.autonomousEnabled}
            onChange={(e) => update({ autonomousEnabled: e.target.checked })}
          />
        </label>

        <div className="settings-field">
          <span>Movement Frequency</span>
          <div className="settings-pills">
            {MOVEMENT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`s-pill${settings.movementFrequency === opt.value ? " active" : ""}`}
                onClick={() => update({ movementFrequency: opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-field">
          <span>Personality</span>
          <div className="settings-pills">
            {PERSONALITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`s-pill${settings.personality === opt.value ? " active" : ""}`}
                onClick={() => update({ personality: opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="settings-card">
        <h2>Speech</h2>
        <label className="settings-row">
          <span>Speech Bubbles</span>
          <input
            type="checkbox"
            checked={settings.speechEnabled}
            onChange={(e) => update({ speechEnabled: e.target.checked })}
          />
        </label>

        <div className="settings-field">
          <span>Speech Frequency</span>
          <div className="settings-pills">
            {SPEECH_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`s-pill${settings.speechFrequency === opt.value ? " active" : ""}`}
                onClick={() => update({ speechFrequency: opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-actions">
          <button
            type="button"
            className="s-btn"
            onClick={handlePreviewSpeech}
            disabled={!settings.speechEnabled}
          >
            Preview Speech Bubble
          </button>
        </div>
      </section>

      <section className="settings-card">
        <h2>Interaction</h2>
        <label className="settings-row">
          <span>Cursor Proximity Reactions</span>
          <input
            type="checkbox"
            checked={settings.proximityEnabled}
            onChange={(e) => update({ proximityEnabled: e.target.checked })}
          />
        </label>
      </section>

      <section className="settings-card">
        <h2>General</h2>
        <div className="settings-actions">
          <button type="button" className="s-btn" onClick={handleReset}>
            Reset to Defaults
          </button>
        </div>
        <p className="settings-meta">
          Version 0.4.0 (M4) • Offline Pixel Companion
          <br />
          Config: {settingsPath || "userData/squirrel-settings.json"}
        </p>
      </section>
    </div>
  );
}
