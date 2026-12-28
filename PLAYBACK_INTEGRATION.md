# Previous playback integration (Vidly.pro)

Status: disconnected from the site. The code is kept for reference.

## Flow
1. src/data/movies.json and series.json held the titles, each with an optional tmdbId.
2. Route #/watch/{id}?s={season}&e={episode} opened src/pages/Watch.tsx.
3. src/lib/vidly.ts built the iframe address:
   - Movie: https://vidly.pro/movie/{tmdbId}
   - Episode: https://vidly.pro/tv/{tmdbId}/{season}/{episode}
4. Availability was checked at https://vidly.pro/api/available
5. The player sent VIDLY_PLAYER_EVENT and VIDLY_EXIT messages, used to save progress, play the next episode and go back.
6. src/lib/play.ts chose where to resume; src/lib/store.ts saved progress in the browser.

## src/lib/vidly.ts

~~~ts
/**
 * Vidly.pro integration, following the documentation at https://vidly.pro
 *   Movie:        https://vidly.pro/movie/{tmdbId}
 *   Episode:      https://vidly.pro/tv/{tmdbId}/{season}/{episode}
 *   Availability: https://vidly.pro/api/available?type=…&tmdb=…  (CORS open, no key)
 *   Events:       window "message" VIDLY_PLAYER_EVENT / VIDLY_EXIT
 */
export const VIDLY_ORIGIN = "https://vidly.pro";

export type PlayerTheme = "aurora" | "slate" | "retro";

type EmbedOptions = {
  tmdbId: number;
  season?: number;
  episode?: number;
  startAt?: number;
  autoplay: boolean;
  theme: PlayerTheme;
};

export function embedUrl({ tmdbId, season, episode, startAt, autoplay, theme }: EmbedOptions): string {
  const path = season && episode ? `/tv/${tmdbId}/${season}/${episode}` : `/movie/${tmdbId}`;
  const params = new URLSearchParams({
    color: "e50914",
    theme,
    autoplay: autoplay ? "1" : "0",
    exit: "1",
    // Kaniflix provides its own Next Episode control, limited to the curated catalog.
    nextEpisode: "0",
  });
  if (startAt && startAt > 0) params.set("t", String(Math.floor(startAt)));
  return `${VIDLY_ORIGIN}${path}?${params}`;
}

export type Availability =
  | { status: "available" }
  | { status: "unavailable"; reason: string }
  /** The lookup itself failed. Per Vidly's docs this is not a "no", so the player is still loaded. */
  | { status: "unknown" };

export async function checkAvailability(tmdbId: number, season?: number, episode?: number, signal?: AbortSignal): Promise<Availability> {
  const params = new URLSearchParams({ type: season ? "tv" : "movie", tmdb: String(tmdbId) });
  if (season && episode) {
    params.set("season", String(season));
    params.set("episode", String(episode));
  }
  const timeout = new AbortController();
  const timer = window.setTimeout(() => timeout.abort(), 6000);
  signal?.addEventListener("abort", () => timeout.abort());
  try {
    const res = await fetch(`${VIDLY_ORIGIN}/api/available?${params}`, { signal: timeout.signal });
    if (!res.ok) return { status: "unknown" };
    const data = await res.json();
    if (data.available === true) return { status: "available" };
    if (data.available === false) return { status: "unavailable", reason: String(data.reason ?? "not_found") };
    return { status: "unknown" };
  } catch {
    return { status: "unknown" };
  } finally {
    window.clearTimeout(timer);
  }
}

export type PlayerEvent = {
  event: "play" | "pause" | "timeupdate" | "ended";
  currentTime: number;
  duration: number;
  tmdbId: string | null;
  mediaType: "movie" | "tv" | "anime";
  season: number | null;
  episode: number | null;
};

~~~

## src/lib/play.ts

~~~ts
import type { Title } from "../types";
import { nextEpisode } from "./catalog";
import { latestPerTitle, type Progress } from "./store";
import { watchPath } from "./router";

/** What the Play button should open: resume where the viewer left off, or start from the beginning. */
export function resumeTarget(title: Title, progress: Record<string, Progress>) {
  const last = latestPerTitle(progress).find((p) => p.id === title.id);
  if (title.type === "movie") {
    const resuming = !!last && !last.completed && last.time > 30;
    return { path: watchPath(title.id), label: resuming ? "Resume" : "Play", entry: last };
  }
  const first = title.seasons?.[0];
  let season = last?.season ?? first?.number ?? 1;
  let episode = last?.episode ?? first?.episodes[0]?.number ?? 1;
  if (last?.completed) {
    const next = nextEpisode(title, season, episode);
    season = next?.season ?? first?.number ?? 1;
    episode = next?.episode ?? first?.episodes[0]?.number ?? 1;
  }
  return {
    path: watchPath(title.id, season, episode),
    label: last ? `${last.completed ? "Play" : "Resume"} S${season}:E${episode}` : "Play",
    season,
    episode,
    entry: last,
  };
}

~~~

## Removed titles

- Metropolis | id: metropolis | tmdbId: 19
- The Cabinet of Dr. Caligari | id: the-cabinet-of-dr-caligari | tmdbId: 234
- Nosferatu | id: nosferatu | tmdbId: 653
- Our Hospitality | id: our-hospitality | tmdbId: 701
- A Trip to the Moon | id: a-trip-to-the-moon | tmdbId: 775
- The General | id: the-general | tmdbId: 961
- The Gold Rush | id: the-gold-rush | tmdbId: 962
- The Phantom of the Opera | id: the-phantom-of-the-opera | tmdbId: 964
- Sherlock Jr. | id: sherlock-jr | tmdbId: 992
- The Lost World | id: the-lost-world | tmdbId: 2981
- His Girl Friday | id: his-girl-friday | tmdbId: 3085
- Charade | id: charade | tmdbId: 4808
- Elephants Dream | id: elephants-dream | tmdbId: 9761
- The Kid | id: the-kid | tmdbId: 10098
- Night of the Living Dead | id: night-of-the-living-dead | tmdbId: 10331
- Big Buck Bunny | id: big-buck-bunny | tmdbId: 10378
- Plan 9 from Outer Space | id: plan-9-from-outer-space | tmdbId: 10513
- House on Haunted Hill | id: house-on-haunted-hill | tmdbId: 15856
- Carnival of Souls | id: carnival-of-souls | tmdbId: 16093
- Scarlet Street | id: scarlet-street | tmdbId: 17058
- The Stranger | id: the-stranger | tmdbId: 20246
- Detour | id: detour | tmdbId: 20367
- The Last Man on Earth | id: the-last-man-on-earth | tmdbId: 21159
- Safety Last! | id: safety-last | tmdbId: 22596
- The Little Shop of Horrors | id: the-little-shop-of-horrors | tmdbId: 24452
- Steamboat Bill, Jr. | id: steamboat-bill-jr | tmdbId: 25768
- The Brain That Wouldn't Die | id: the-brain-that-wouldnt-die | tmdbId: 33468
- Sintel | id: sintel | tmdbId: 45745
- Tears of Steel | id: tears-of-steel | tmdbId: 133701
- Agent 327: Operation Barbershop | id: agent-327-operation-barbershop | tmdbId: 457784
- Spring | id: spring | tmdbId: 593048
- Sprite Fright | id: sprite-fright | tmdbId: 891761
- Pioneer One | id: pioneer-one | tmdbId: 33050
- Sherlock Holmes | id: sherlock-holmes | tmdbId: 6560
- The Adventures of Robin Hood | id: the-adventures-of-robin-hood | tmdbId: 10393
- Flash Gordon | id: flash-gordon | tmdbId: 15116
- The Beverly Hillbillies | id: the-beverly-hillbillies | tmdbId: 1930
- The Cisco Kid | id: the-cisco-kid | tmdbId: 18010