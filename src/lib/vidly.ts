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
