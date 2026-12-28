import { useEffect, useRef } from "react";
import { goBack, navigate, watchPath } from "../lib/router";
import { getState, progressKey, saveProgress, useStore, type Progress } from "../lib/store";
import { embedUrl, VIDLY_ORIGIN } from "../lib/vidly";

// The message logger only runs on a local machine.
const DEV = ["localhost", "127.0.0.1"].includes(window.location.hostname);

/** Finds the episode after this one using TMDB, or null when the show has no more. */
async function findNext(id: string, season: number, episode: number) {
  const ask = async (path: string) => {
    const res = await fetch(`/api/tmdb?${new URLSearchParams({ path })}`);
    return res.ok ? await res.json() : null;
  };
  const current = await ask(`tv/${id}/season/${season}`);
  const last = Math.max(0, ...((current?.episodes ?? []) as { episode_number: number }[]).map((x) => x.episode_number));
  if (episode < last) return { season, episode: episode + 1 };
  const show = await ask(`tv/${id}`);
  const more = ((show?.seasons ?? []) as { season_number: number }[]).some((x) => x.season_number === season + 1);
  return more ? { season: season + 1, episode: 1 } : null;
}

/** Messages may arrive as an object or a JSON string, with the payload under "data". */
function unpack(raw: unknown): { type?: string; data?: Record<string, unknown> } {
  let msg = raw;
  if (typeof msg === "string") {
    try { msg = JSON.parse(msg); } catch { return {}; }
  }
  if (!msg || typeof msg !== "object") return {};
  const o = msg as Record<string, unknown>;
  const data = o.data && typeof o.data === "object" ? (o.data as Record<string, unknown>) : o;
  return { type: typeof o.type === "string" ? o.type : undefined, data };
}

/** Under 5% watched, or finished: start from the beginning. Otherwise 2 seconds before where they stopped. */
function resumeAt(rec?: Progress) {
  if (!rec || rec.completed || !(rec.duration > 0)) return undefined;
  if ((rec.time / rec.duration) * 100 < 5) return undefined;
  return Math.max(0, Math.floor(rec.time) - 2);
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

/** The watch page is only the embedded vidly.pro player, full screen. No sandbox attribute. */
export default function Watch({ itemKey, season, episode }: { itemKey: string; season: number; episode: number }) {
  const { prefs } = useStore();
  const [type, id] = itemKey.split("-");
  const isTv = type === "tv";
  const se = isTv ? season : undefined;
  const ep = isTv ? episode : undefined;
  const key = progressKey(itemKey, se, ep);

  // Decided once per episode, so saving progress never changes the address and reloads the player.
  const start = useRef<{ key: string; at?: number }>({ key: "" });
  if (start.current.key !== key) start.current = { key, at: resumeAt(getState().progress[key]) };

  const base = { tmdbId: Number(id), season: se, episode: ep, autoplay: prefs.autoplay, theme: prefs.theme };
  const src = embedUrl({ ...base, startAt: start.current.at });
  const cleanUrl = useRef("");
  cleanUrl.current = embedUrl(base);

  useEffect(() => {
    // What this page knows, from messages. Identity (key, season, episode) always comes from the app, never from a message.
    const c = { time: 0, duration: 0, watchedRaw: undefined as unknown, ended: false, fromEvent: false, title: undefined as string | undefined, poster: undefined as string | undefined };
    let lastSave = 0;
    let advancing = false;
    let alive = true;

    const persist = () => {
      if (!(c.duration > 0) || !Number.isFinite(c.time)) return;
      const prev = getState().progress[key];
      const time = Math.min(Math.max(0, c.time), c.duration);
      saveProgress({
        id: itemKey,
        season: se,
        episode: ep,
        time,
        duration: c.duration,
        completed: c.ended || time / c.duration >= 0.95,
        title: c.title ?? prev?.title,
        poster: c.poster ?? prev?.poster,
        tmdbId: id,
        mediaType: type,
        watchedRaw: c.watchedRaw ?? prev?.watchedRaw,
        progressPercent: (time / c.duration) * 100,
        embedUrl: cleanUrl.current,
      });
      lastSave = Date.now();
    };

    fetch(`/api/tmdb?${new URLSearchParams({ path: `${type}/${id}` })}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { const t = d?.title ?? d?.name; if (alive && typeof t === "string") c.title = t; })
      .catch(() => {});

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== VIDLY_ORIGIN) return;
      try {
        if (DEV) console.log("[vidly]", e.origin, e.data);
        const { type: kind, data } = unpack(e.data);
        if (!kind || !data) return;

        if (kind === "VIDLY_EXIT") {
          const t = num(data.currentTime);
          if (c.duration > 0 && t !== undefined && t >= 0) c.time = t;
          persist();
          goBack(`/title/${itemKey}`);
          return;
        }

        if (kind === "SYNC_HISTORY") {
          c.watchedRaw = data.watched;
          if (typeof data.title === "string" && data.title && !c.title) c.title = data.title;
          if (typeof data.poster === "string" && data.poster) c.poster = data.poster;
          const w = num(data.watched);
          const d = num(data.duration);
          if (!c.fromEvent && w !== undefined && d !== undefined && d > 0 && w >= 0) { c.time = w; c.duration = d; }
          persist();
          return;
        }

        if (kind !== "VIDLY_PLAYER_EVENT") return;
        const time = num(data.currentTime);
        const duration = num(data.duration);
        if (time === undefined || duration === undefined || duration <= 0) return;
        c.time = time;
        c.duration = duration;
        c.fromEvent = true;
        const ev = data.event;
        if (ev === "ended") c.ended = true;
        else if (time / duration < 0.95) c.ended = false;

        if (ev === "pause" || ev === "ended") persist();
        else if (ev === "timeupdate" && Date.now() - lastSave >= 5000) persist();

        if (ev === "ended" && isTv && prefs.autoNext && !advancing) {
          advancing = true;
          findNext(id, season, episode)
            .then((next) => { if (next) navigate(watchPath(itemKey, next.season, next.episode), { replace: true }); else advancing = false; })
            .catch(() => { advancing = false; });
        }
      } catch {
        // An unexpected message must never break the player page.
      }
    };
    const onHide = () => { if (document.visibilityState === "hidden") persist(); };

    window.addEventListener("message", onMessage);
    window.addEventListener("pagehide", persist);
    window.addEventListener("beforeunload", persist);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      alive = false;
      window.removeEventListener("message", onMessage);
      window.removeEventListener("pagehide", persist);
      window.removeEventListener("beforeunload", persist);
      document.removeEventListener("visibilitychange", onHide);
      persist();
    };
  }, [itemKey, id, type, isTv, se, ep, key, season, episode, prefs.autoNext]);

  return (
    <iframe
      key={src}
      title="Player"
      src={src}
      allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
      allowFullScreen
      className="fixed inset-0 z-50 size-full border-0 bg-black"
    />
  );
}