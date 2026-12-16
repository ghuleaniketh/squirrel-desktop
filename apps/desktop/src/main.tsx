import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { SpeechBubbleView } from "./components/SpeechBubbleView";
import { SettingsView } from "./settings/SettingsView";
import "./styles/app.css";

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("Root container #root not found.");
}

const view = new URLSearchParams(window.location.search).get("view");

createRoot(rootEl).render(
  <StrictMode>
    {view === "speech" ? (
      <SpeechBubbleView />
    ) : view === "settings" ? (
      <SettingsView />
    ) : (
      <App />
    )}
  </StrictMode>
);
