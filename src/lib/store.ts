import { useSyncExternalStore } from "react";
import type { PlayerTheme } from "./vidly";

export type Progress = {
  id: string;
  season?: number;
  episode?: number;
  time: number;
  duration: number;
  updatedAt: number;
  completed?: boolean;
  title?: string;
  poster?: string;
  tmdbId?: string;
  mediaType?: string;
  watchedRaw?: unknown;
  progressPercent?: number;
  embedUrl?: string;
};

export type Prefs = {
  name: string;
  avatar: number;
  autoplay: boolean;
  autoNext: boolean;
  theme: PlayerTheme;
};

type State = {
  myList: string[];
  /** Keyed by "id" (movies) or "id:season:episode". */
  progress: Record<string, Progress>;
  searches: string[];
  prefs: Prefs;
};

const KEY = "kaniflix:v1";
const defaults: State = {
  myList: [],
  progress: {},
  searches: [],
  prefs: { name: "You", avatar: 0, autoplay: true, autoNext: true, theme: "aurora" },
};

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Accepts anything (corrupt storage, imported files) and returns a safe state. */
function sanitize(raw: unknown): State {
  if (!isObject(raw)) return defaults;
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  const progress: State["progress"] = {};
  if (isObject(raw.progress)) {
    for (const [k, v] of Object.entries(raw.progress)) {
      if (isObject(v) && typeof v.id === "string" && Number.isFinite(v.time) && Number.isFinite(v.duration) && Number.isFinite(v.updatedAt)) {
        progress[k] = v as unknown as Progress;
      }
    }
  }
  const p = isObject(raw.prefs) ? raw.prefs : {};
  const d = defaults.prefs;
  return {
    myList: strings(raw.myList),
    searches: strings(raw.searches),
    progress,
    prefs: {
      name: typeof p.name === "string" ? p.name.slice(0, 20) : d.name,
      avatar: typeof p.avatar === "number" ? p.avatar : d.avatar,
      autoplay: typeof p.autoplay === "boolean" ? p.autoplay : d.autoplay,
      autoNext: typeof p.autoNext === "boolean" ? p.autoNext : d.autoNext,
      theme: p.theme === "slate" || p.theme === "retro" ? p.theme : "aurora",
    },
  };
}

function load(): State {
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return defaults;
  }
}

let state = load();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function set(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked (private mode): keep working in memory.
  }
  emit();
}

window.addEventListener("storage", (e) => {
  if (e.key === KEY || e.key === null) {
    state = load();
    emit();
  }
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useStore = () => useSyncExternalStore(subscribe, () => state);
export const getState = () => state;

export const progressKey = (id: string, season?: number, episode?: number) => (season ? `${id}:${season}:${episode}` : id);

export function toggleMyList(id: string) {
  const has = state.myList.includes(id);
  set({ ...state, myList: has ? state.myList.filter((x) => x !== id) : [id, ...state.myList] });
}

export function saveProgress(p: Omit<Progress, "updatedAt">) {
  const all = { ...state.progress, [progressKey(p.id, p.season, p.episode)]: { ...p, updatedAt: Date.now() } };
  // Keep the newest 200 records so history can never grow without limit.
  const newest = Object.entries(all).sort((a, b) => b[1].updatedAt - a[1].updatedAt).slice(0, 200);
  set({ ...state, progress: Object.fromEntries(newest) });
}

export function removeFromHistory(id: string) {
  set({ ...state, progress: Object.fromEntries(Object.entries(state.progress).filter(([, p]) => p.id !== id)) });
}

export function removeRecord(key: string) {
  set({ ...state, progress: Object.fromEntries(Object.entries(state.progress).filter(([k]) => k !== key)) });
}
export function addSearch(q: string) {
  const term = q.trim();
  if (term.length < 2) return;
  set({ ...state, searches: [term, ...state.searches.filter((s) => s.toLowerCase() !== term.toLowerCase())].slice(0, 6) });
}

export const clearSearches = () => set({ ...state, searches: [] });
export const updatePrefs = (patch: Partial<Prefs>) => set({ ...state, prefs: { ...state.prefs, ...patch } });
export const clearHistory = () => set({ ...state, progress: {} });
export const resetAll = () => set(defaults);
export const exportData = () => JSON.stringify(state, null, 2);

export function importData(json: string): boolean {
  try {
    const raw = JSON.parse(json);
    if (!isObject(raw) || !("myList" in raw)) return false;
    set(sanitize(raw));
    return true;
  } catch {
    return false;
  }
}

/** Most recent entry per title, newest first. */
export function latestPerTitle(progress: State["progress"]): Progress[] {
  const seen = new Set<string>();
  return Object.values(progress)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .filter((p) => !seen.has(p.id) && !!seen.add(p.id));
}

export const percent = (p?: Progress) => (p?.completed ? 100 : p && p.duration > 0 ? Math.min(100, (p.time / p.duration) * 100) : 0);
