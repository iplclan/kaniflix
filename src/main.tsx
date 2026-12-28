import { InstallPrompt } from "./components/InstallPrompt";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary><><App /><InstallPrompt /></></ErrorBoundary>
  </StrictMode>
);

window.addEventListener("keydown", (e) => {
  if (e.key !== "/" || e.ctrlKey || e.metaKey) return;
  if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
  e.preventDefault();
  window.location.hash = "#/search";
});