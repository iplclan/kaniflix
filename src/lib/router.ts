/**
 * Small hash router. Hash URLs work on any static host (Vercel included)
 * with no rewrite rules or server, and survive page refreshes.
 */
import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
window.addEventListener("hashchange", notify);

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

const current = () => window.location.hash.slice(1) || "/";

export function useRoute() {
  const raw = useSyncExternalStore(subscribe, current);
  const [path, query = ""] = raw.split("?");
  return { path, parts: path.split("/").filter(Boolean), query: new URLSearchParams(query) };
}

let depth = 0;
window.addEventListener("hashchange", () => depth++);

export function navigate(to: string, { replace = false } = {}) {
  if (replace) {
    window.history.replaceState(window.history.state, "", `#${to}`);
    notify();
  } else {
    window.location.hash = to;
    // hashchange is asynchronous; update now so URL-bound inputs never lose keystrokes.
    notify();
  }
}

/** Go back if the visitor got here from inside the app, otherwise to the fallback. */
export function goBack(fallback: string) {
  if (depth > 0) window.history.back();
  else navigate(fallback, { replace: true });
}

export const titleHref = (id: string) => `#/title/${id}`;

export function watchPath(id: string, season?: number, episode?: number) {
  return `/watch/${id}${season ? `?s=${season}&e=${episode}` : ""}`;
}
