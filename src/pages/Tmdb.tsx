import { Dropdown } from "../components/Dropdown";
import { Check, ChevronLeft, ChevronRight, Clapperboard, Info, Play, Plus, Square, Trash2, Volume2, VolumeX } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Img } from "../components/Img";
import { navigate, titleHref, watchPath } from "../lib/router";
import { clearHistory, latestPerTitle, percent, removeRecord, toggleMyList, useStore, type Progress } from "../lib/store";

type Item = {
  id: number; media_type?: string; title?: string; name?: string; overview?: string;
  poster_path?: string | null; backdrop_path?: string | null;
  release_date?: string; first_air_date?: string; vote_average?: number; runtime?: number;
  genre_ids?: number[]; genres?: { id: number; name: string }[];
  seasons?: { season_number: number; name: string }[];
  credits?: { cast: { name: string }[] };
  recommendations?: { results: Item[] };
  images?: { logos: { file_path: string; iso_639_1: string | null }[] };
  videos?: { results: { key: string; site: string; type: string; official: boolean }[] };
};
type List = { results: Item[] };
type Genres = { genres: { id: number; name: string }[] };
type Season = { episodes: { id: number; episode_number: number; name: string; overview: string; still_path: string | null }[] };
type Result<T> = { data?: T; error?: string };
type Look = "wide" | "rank";
type Spec = { heading: string; path: string; type?: string; genre?: number; look?: Look };

const image = (path: string | null | undefined, size: string) => (path ? `https://image.tmdb.org/t/p/${size}${path}` : undefined);
const nameOf = (i: Item) => i.title ?? i.name ?? "Untitled";
const yearOf = (i: Item) => (i.release_date ?? i.first_air_date ?? "").slice(0, 4);
const keyOf = (i: Item, type?: string) => `${type ?? i.media_type}-${i.id}`;
const toQuery = (path: string, extra: Record<string, string> = {}) => new URLSearchParams({ path, ...extra }).toString();

/* Cached requests, at most four at a time */
const cache = new Map<string, Promise<unknown>>();
const waiting: (() => void)[] = [];
let active = 0;

function get<T>(query: string): Promise<T> {
  let request = cache.get(query);
  if (!request) {
    request = (async () => {
      if (active >= 4) await new Promise<void>((go) => waiting.push(go));
      else active++;
      try {
        const res = await fetch(`/api/tmdb?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        return data;
      } finally {
        const next = waiting.shift();
        if (next) next();
        else active--;
      }
    })();
    cache.set(query, request);
    request.catch(() => cache.delete(query));
  }
  return request as Promise<T>;
}

function useQueries<T>(queries: string[]) {
  const [found, setFound] = useState<Record<string, Result<T>>>({});
  const [tick, setTick] = useState(0);
  const joined = queries.join("|");
  useEffect(() => {
    let live = true;
    joined.split("|").filter(Boolean).forEach((q) => {
      get<T>(q)
        .then((data) => { if (live) setFound((f) => ({ ...f, [q]: { data } })); })
        .catch((e: Error) => { if (live) setFound((f) => ({ ...f, [q]: { error: e.message } })); });
    });
    return () => { live = false; };
  }, [joined, tick]);
  const retry = () => {
    setFound((f) => Object.fromEntries(Object.entries(f).filter(([, v]) => v.data)));
    setTick((t) => t + 1);
  };
  return { results: queries.map((q): Result<T> => found[q] ?? {}), retry };
}

function useOne<T>(query: string) {
  const { results, retry } = useQueries<T>([query]);
  return { ...results[0], retry };
}

function Problem({ text, retry }: { text: string; retry: () => void }) {
  return (
    <div className="gutter flex flex-wrap items-center gap-4 py-6 text-sm text-zinc-400" role="alert">
      <span>{text}</span>
      <button onClick={retry} className="btn btn-secondary">Try again</button>
    </div>
  );
}

function Card({ item, type, wide }: { item: Item; type?: string; wide?: boolean }) {
  const art = wide ? image(item.backdrop_path, "w780") : image(item.poster_path, "w342");
  return (
    <a href={titleHref(keyOf(item, type))} aria-label={nameOf(item)} className={`group relative block overflow-hidden rounded-lg ring-1 ring-white/10 transition duration-300 hover:z-10 hover:-translate-y-1 hover:scale-105 hover:shadow-2xl hover:shadow-black hover:ring-white/60 ${wide ? "aspect-video" : "aspect-[2/3]"}`}>
      <Img src={art} alt="" label={nameOf(item)} className="h-full" />
      <div className={`absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black via-black/30 to-transparent p-3 transition ${wide ? "" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}>
        <p className="line-clamp-2 text-xs font-bold md:text-sm">{nameOf(item)}</p>
        <p className="text-[11px] text-zinc-300">{yearOf(item)} <span className="ml-2 text-amber-300">&#9733; {item.vote_average?.toFixed(1)}</span></p>
      </div>
    </a>
  );
}

function Row({ heading, items, type, look }: { heading: string; items?: Item[]; type?: string; look?: Look }) {
  const list = useRef<HTMLUListElement>(null);
  const scroll = (d: number) => list.current?.scrollBy({ left: d * list.current.clientWidth * 0.85, behavior: "smooth" });
  const arrow = "absolute top-1/2 z-20 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white opacity-0 shadow-xl backdrop-blur-md transition duration-300 hover:scale-110 hover:bg-white hover:text-black group-hover/row:opacity-100 focus-visible:opacity-100 md:flex";
  if (items && !items.length) return null;
  const size = look === "wide" ? "w-[72vw] shrink-0 sm:w-[42vw] lg:w-[23vw]" : "poster-width shrink-0";
  return (
    <section className="group/row">
      <h2 className="gutter flex items-center gap-3 text-lg font-bold tracking-tight md:text-2xl"><span className="h-6 w-1 rounded bg-brand" />{heading}</h2>
      <div className="relative">
        <button onClick={() => scroll(-1)} aria-label={`Scroll ${heading} left`} className={`${arrow} left-3`}><ChevronLeft className="size-6" /></button>
        <ul ref={list} className="no-scrollbar gutter flex snap-x gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain py-5" style={{ scrollPaddingInline: "var(--gutter)" }}>
          {!items && [1, 2, 3, 4, 5, 6, 7, 8].map((n) => <li key={n} className={`skeleton rounded-lg ${size} ${look === "wide" ? "aspect-video" : "aspect-[2/3]"}`} />)}
          {items?.map((i, n) => (
            <li key={keyOf(i, type)} className={look === "rank" ? "flex shrink-0 snap-start items-end" : `${size} snap-start`}>
              {look === "rank" && <span aria-hidden className="rank-number -mr-3 font-display text-[7.5rem] leading-[0.75] md:text-[12rem]">{n + 1}</span>}
              <div className={look === "rank" ? "relative w-28 md:w-44" : ""}><Card item={i} type={type} wide={look === "wide"} /></div>
            </li>
          ))}
        </ul>
        <button onClick={() => scroll(1)} aria-label={`Scroll ${heading} right`} className={`${arrow} right-3`}><ChevronRight className="size-6" /></button>
      </div>
    </section>
  );
}
/* Rows fill in order, so a title already shown is not repeated lower down */
function Rows({ specs, exclude = [] }: { specs: Spec[]; exclude?: string[] }) {
  const queries = specs.flatMap((s) => ["1", "2"].map((page) => toQuery(s.path, s.genre ? { page, with_genres: String(s.genre) } : { page })));
  const { results, retry } = useQueries<List>(queries);
  const seen = new Set(exclude);
  const rows = [];
  let failed = "";
  for (let n = 0; n < specs.length; n++) {
    const spec = specs[n];
    const first = results[n * 2];
    const second = results[n * 2 + 1];
    if (first.error) { failed = first.error; continue; }
    if (!first.data || (!second.data && !second.error)) {
      rows.push(<Row key={spec.heading} heading={spec.heading} look={spec.look} />);
      break;
    }
    const inRow = new Set<string>();
    const items = [...first.data.results, ...(second.data?.results ?? [])]
      .filter((i) => {
        const key = keyOf(i, spec.type);
        if ((spec.type ?? i.media_type) === "person" || !i.poster_path || !i.backdrop_path) return false;
        if (inRow.has(key) || (spec.look !== "rank" && seen.has(key))) return false;
        inRow.add(key);
        return true;
      })
      .slice(0, spec.look === "rank" ? 10 : 20);
    if (items.length < 10) continue;
    items.forEach((i) => seen.add(keyOf(i, spec.type)));
    rows.push(<Row key={spec.heading} heading={spec.heading} items={items} type={spec.type} look={spec.look} />);
  }
  return (
    <div className="space-y-6 md:space-y-8">
      {rows}
      {failed && <Problem text={`Some rows did not load. ${failed}`} retry={retry} />}
    </div>
  );
}
function Hero({ items, type, info, genres }: { items: Item[]; type?: string; info?: boolean; genres?: Genres["genres"] }) {
  const { myList, progress } = useStore();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [playing, setPlaying] = useState("");
  const [muted, setMuted] = useState(true);
  const frame = useRef<HTMLIFrameElement>(null);
  const current = index % items.length;
  const item = items[current];
  const key = keyOf(item, type);
  const last = latestPerTitle(progress).find((p) => p.id === key);
  const isTv = key.startsWith("tv-");
  const playSeason = isTv ? (last?.season ?? 1) : undefined;
  const playEpisode = isTv ? (last ? (last.completed ? (last.episode ?? 0) + 1 : (last.episode ?? 1)) : 1) : undefined;
  const resuming = !!last && (isTv || (!last.completed && percent(last) >= 5));
  const playLabel = resuming ? (isTv ? `Resume S${playSeason}:E${playEpisode}` : "Resume") : "Play";
  const detail = useOne<Item>(toQuery(`${type ?? item.media_type}/${item.id}`));
  const logos = detail.data?.images?.logos ?? [];
  const logo = logos.find((l) => l.iso_639_1 === "en") ?? logos.find((l) => !l.iso_639_1);
  const videos = detail.data?.videos?.results.filter((v) => v.site === "YouTube") ?? [];
  const trailer = videos.find((v) => v.type === "Trailer" && v.official) ?? videos.find((v) => v.type === "Trailer") ?? videos.find((v) => v.type === "Teaser");
  const showTrailer = playing === key && !!trailer;
  const stage = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!showTrailer || !stage.current) return;
    const watch = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) setPlaying(""); }, { threshold: 0.2 });
    watch.observe(stage.current);
    const hidden = () => { if (document.hidden) setPlaying(""); };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      watch.disconnect();
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [showTrailer]);


  useEffect(() => {
    if (paused || playing === key || items.length < 2) return;
    const id = window.setTimeout(() => setIndex((i) => i + 1), 8000);
    return () => window.clearTimeout(id);
  }, [index, paused, playing, key, items.length]);

  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    if (!showTrailer) return;
    let reveal = 0;
    const send = (data: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(data), "https://www.youtube-nocookie.com");
    const captionsOff = () => ["captions", "cc"].forEach((m) => send({ event: "command", func: "unloadModule", args: [m] }));
    const hello = window.setInterval(() => send({ event: "listening", id: 1 }), 500);
    const fallback = window.setTimeout(() => setReady(true), 8000);
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      let state: number | undefined;
      try { state = JSON.parse(e.data).info?.playerState; } catch { return; }
      window.clearInterval(hello);
      if (state === 1) {
        captionsOff();
        if (!reveal) reveal = window.setTimeout(() => { captionsOff(); setReady(true); }, 500);
      }
      if (state === 0) setPlaying("");
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearInterval(hello);
      window.clearTimeout(fallback);
      window.clearTimeout(reveal);
    };
  }, [showTrailer, trailer?.key]);

  const choose = (n: number) => { setPlaying(""); setIndex(n); };
  const toggleSound = () => {
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: muted ? "unMute" : "mute", args: [] }), "https://www.youtube-nocookie.com");
    setMuted(!muted);
  };
  const tags = item.genres?.map((g) => g.name) ?? genres?.filter((g) => item.genre_ids?.includes(g.id)).map((g) => g.name) ?? [];
  const length = nameOf(item).length;
  const size = length > 34 ? "text-3xl md:text-5xl" : length > 18 ? "text-4xl md:text-6xl" : "text-5xl md:text-7xl";

  return (
    <section ref={stage} className="relative overflow-hidden bg-ink md:flex md:min-h-[max(600px,min(56.25vw,100svh))] md:items-end" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="relative aspect-[4/5] w-full overflow-hidden [container-type:size] sm:aspect-video md:absolute md:inset-0 md:aspect-auto">
        <AnimatePresence initial={false}>
<motion.div key={key} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1 }}>
          <Img src={image(item.backdrop_path, "w1280")} alt="" className="h-full" imgClassName="object-top" eager />
        </motion.div>
</AnimatePresence>
        {showTrailer && (
          <iframe
            ref={frame}
            key={trailer.key}
            title={`${nameOf(item)} trailer`}
            src={`https://www.youtube-nocookie.com/embed/${trailer.key}?autoplay=1&mute=1&controls=0&rel=0&playsinline=1&cc_load_policy=0&iv_load_policy=3&disablekb=1&enablejsapi=1`}
            allow="autoplay; encrypted-media"
            className={`pointer-events-none absolute left-1/2 top-1/2 h-[max(100cqh,56.25cqw)] w-[max(100cqw,177.78cqh)] max-w-none -translate-x-1/2 -translate-y-1/2 scale-[1.35] border-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
          />
        )}
        <div className="absolute inset-0 hidden bg-gradient-to-r from-black/80 via-black/25 to-transparent md:block" />
        <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-ink via-ink/60 to-transparent md:h-3/5" />
      </div>

      <div className="gutter relative z-10 w-full py-6 md:pb-28 md:pt-24">
        <motion.div key={`${key}-text`} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="md:max-w-2xl">
          <h1 className={`break-words font-display leading-tight tracking-wide drop-shadow-2xl ${size}`}>
            {logo ? (
              <img src={image(logo.file_path, "w500")} alt={nameOf(item)} className="max-h-28 max-w-[80%] object-contain object-left drop-shadow-2xl md:max-h-36" />
            ) : (
              <span className={detail.data || detail.error ? "" : "invisible"}>{nameOf(item)}</span>
            )}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-semibold">
            <span className="text-amber-300">&#9733; {item.vote_average?.toFixed(1)}</span>
            <span>{yearOf(item)}</span>
            {!!item.runtime && <span>{item.runtime} min</span>}
            {tags.slice(0, 3).map((g) => <span key={g} className="rounded-full border border-white/30 bg-white/10 px-3 py-0.5 text-xs">{g}</span>)}
          </div>
          <p className="mt-4 line-clamp-3 max-w-xl text-sm leading-relaxed text-zinc-200 md:text-base">{item.overview || "No description available."}</p>
          <div className="mt-6 flex items-center gap-3">
            <a href={`#${watchPath(key, playSeason, playEpisode)}`} className="btn btn-primary mr-1 h-10 md:h-12">
              <Play className="size-5 fill-current" /> {playLabel}
            </a>
            {trailer && (
              <button type="button" onClick={() => { setMuted(true); setPlaying(showTrailer ? "" : key); }} className="btn-icon" aria-label={showTrailer ? "Stop trailer" : "Watch trailer"} title={showTrailer ? "Stop trailer" : "Watch trailer"}>
                {showTrailer ? <Square className="size-4 fill-current" /> : <Clapperboard className="size-5" />}
              </button>
            )}
            <button type="button" onClick={() => toggleMyList(key)} className="btn-icon" aria-label={myList.includes(key) ? "Remove from My List" : "Add to My List"} title={myList.includes(key) ? "Remove from My List" : "Add to My List"}>
              {myList.includes(key) ? <Check className="size-5" /> : <Plus className="size-5" />}
            </button>
            {info && (
              <a href={titleHref(key)} className="btn-icon" aria-label="More info" title="More info">
                <Info className="size-5" />
              </a>
            )}
            {showTrailer && (
              <button type="button" onClick={toggleSound} className="btn-icon" aria-label={muted ? "Unmute" : "Mute"} title={muted ? "Unmute" : "Mute"}>
                {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
              </button>
            )}
          </div>
        </motion.div>
        {items.length > 1 && (
          <div className="mt-6 flex gap-2 xl:absolute xl:bottom-28 xl:right-[var(--gutter)] xl:mt-0">
            {items.map((i, n) => (
              <button key={i.id} onClick={() => choose(n)} aria-label={`Show ${nameOf(i)}`} className={`relative h-2 w-8 overflow-hidden rounded bg-white/30 md:aspect-video md:h-auto md:w-20 ${n === current ? "ring-2 ring-white" : "opacity-60 hover:opacity-100"}`}>
                <span className="hidden h-full md:block"><Img src={image(i.backdrop_path, "w300")} alt="" className="h-full" /></span>
                {n === current && <span className="absolute inset-x-0 bottom-0 h-1 bg-brand" />}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
const clock = (seconds: number) => {
  const t = Math.max(0, Math.round(seconds));
  return `${Math.floor(t / 3600)}:${String(Math.floor((t % 3600) / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

function ContinueCard({ entry }: { entry: Progress }) {
  const [type, id] = entry.id.split("-");
  const { data } = useOne<Item>(toQuery(`${type}/${id}`));
  const name = entry.title ?? (data ? nameOf(data) : "Loading");
  const left = Math.max(0, entry.duration - entry.time);
  return (
    <li className="w-[72vw] shrink-0 snap-start sm:w-[42vw] lg:w-[23vw]">
      <a href={`#${watchPath(entry.id, entry.season, entry.episode)}`} aria-label={`Continue ${name}`} className="group relative block aspect-video overflow-hidden rounded-lg ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:ring-white/60">
        <Img src={image(data?.backdrop_path, "w780")} alt="" label={name} className="h-full" />
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black via-black/30 to-transparent p-3 pb-4">
          <p className="line-clamp-1 text-sm font-bold">{name}</p>
          <p className="text-[11px] text-zinc-300">{entry.season ? `S${entry.season} E${entry.episode} · ` : ""}{clock(left)} left</p>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20"><div className="h-full bg-brand" style={{ width: `${percent(entry)}%` }} /></div>
      </a>
    </li>
  );
}

function Continue() {
  const { progress } = useStore();
  const entries = latestPerTitle(progress).filter((p) => /^(movie|tv)-\d+$/.test(p.id) && !p.completed && percent(p) < 95).slice(0, 10);
  if (!entries.length) return null;
  return (
    <section className="mb-6 md:mb-8">
      <h2 className="gutter flex items-center gap-3 text-lg font-bold tracking-tight md:text-2xl">
        <span className="h-6 w-1 rounded bg-brand" />Continue Watching
      </h2>
      <ul className="no-scrollbar gutter flex snap-x gap-3 overflow-x-auto overflow-y-hidden py-5" style={{ scrollPaddingInline: "var(--gutter)" }}>
        {entries.map((p) => <ContinueCard key={p.id} entry={p} />)}
      </ul>
    </section>
  );
}

export function WatchHistory() {
  const { progress } = useStore();
  const [confirming, setConfirming] = useState(false);
  const entries = Object.entries(progress)
    .filter(([, p]) => /^(movie|tv)-\d+$/.test(p.id))
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt);
  return (
    <div className="gutter min-h-screen pb-10 pt-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-5xl tracking-wide">History</h1>
        {!!entries.length && (confirming ? (
          <div className="flex items-center gap-3" role="alert">
            <span className="text-sm">Clear all history?</span>
            <button onClick={() => { clearHistory(); setConfirming(false); }} className="rounded-md bg-red-600 px-4 py-2 text-sm font-bold hover:bg-red-500">Yes, clear</button>
            <button onClick={() => setConfirming(false)} className="rounded-md bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/20">Cancel</button>
          </div>
        ) : (
          <button onClick={() => setConfirming(true)} className="btn btn-secondary">Clear all</button>
        ))}
      </div>
      {!entries.length && (
        <div className="flex flex-col items-center gap-4 py-24 text-center">
          <p className="text-xl font-bold">Nothing watched yet</p>
          <p className="max-w-sm text-sm text-zinc-400">Titles you play will appear here.</p>
          <a href="#/" className="btn btn-primary">Browse titles</a>
        </div>
      )}
      <ul className="mt-6 divide-y divide-white/10">
        {entries.map(([k, p]) => {
          const done = !!p.completed || percent(p) >= 95;
          const name = p.title ?? p.id;
          return (
            <li key={k} className="flex items-center gap-3 py-4 md:gap-5">
              <a href={`#${watchPath(p.id, p.season, p.episode)}`} className="flex min-w-0 flex-1 items-center gap-3 md:gap-5">
                <div className="aspect-[2/3] w-12 shrink-0 overflow-hidden rounded-md bg-zinc-800 md:w-16"><Img src={p.poster} alt="" label={name} className="h-full" /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold md:text-base">{name}</p>
                  <p className="text-xs text-zinc-400">{p.season ? `S${p.season} E${p.episode} \u00B7 ` : ""}{done ? "Watched" : `${clock(p.duration - p.time)} left`}</p>
                  <div className="mt-2 h-1 w-full max-w-xs rounded bg-white/20"><div className="h-full rounded bg-brand" style={{ width: `${percent(p)}%` }} /></div>
                </div>
              </a>
              <button type="button" onClick={() => removeRecord(k)} className="btn-icon" aria-label={`Remove ${name} from history`} title="Remove from history"><Trash2 className="size-4" /></button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Home() {
  const trending = useOne<List>(toQuery("trending/all/week"));
  const genres = useOne<Genres>(toQuery("genre/movie/list"));
  const tvGenres = useOne<Genres>(toQuery("genre/tv/list"));
  const featured = trending.data?.results.filter((i) => i.media_type !== "person" && i.backdrop_path && i.overview).slice(0, 6) ?? [];
  const specs: Spec[] = [
    { heading: "Top 10 Trending This Week", path: "trending/all/week", look: "rank" },
    { heading: "Trending Now", path: "trending/all/week", look: "wide" },
    { heading: "Popular TV Shows", path: "tv/popular", type: "tv" },
    { heading: "In Theatres", path: "movie/now_playing", type: "movie" },
    { heading: "Popular Movies", path: "movie/popular", type: "movie" },
    { heading: "Critically Acclaimed Series", path: "tv/top_rated", type: "tv", look: "wide" },
    { heading: "All-Time Great Movies", path: "movie/top_rated", type: "movie" },
    { heading: "Coming Up", path: "movie/upcoming", type: "movie" },
    ...(genres.data?.genres.slice(0, 6).map((g): Spec => ({ heading: `${g.name} Movies`, path: "discover/movie", type: "movie", genre: g.id })) ?? []),
  ];
  return (
    <>
      {featured.length ? (
        <Hero items={featured} info genres={[...(genres.data?.genres ?? []), ...(tvGenres.data?.genres ?? [])]} />
      ) : trending.error ? (
        <div className="pt-24"><Problem text={trending.error} retry={trending.retry} /></div>
      ) : (
        <div className="skeleton h-[85svh]" />
      )}
      <div className="relative z-10 -mt-4 pb-8 md:-mt-12">
        {featured.length > 0 && <Continue />}
        {(featured.length > 0 || trending.error) && <Rows specs={specs} exclude={featured.map((i) => keyOf(i))} />}
      </div>
    </>
  );
}

function Grid({ items, type }: { items: Item[]; type?: string }) {
  return (
    <ul className="gutter grid grid-cols-3 gap-3 md:grid-cols-4 lg:grid-cols-6">
      {items.map((i) => <li key={keyOf(i, type)}><Card item={i} type={type} /></li>)}
    </ul>
  );
}

function GenreGrid({ type, genre }: { type: string; genre: string }) {
  const { results, retry } = useQueries<List>(["1", "2"].map((page) => toQuery(`discover/${type}`, { page, with_genres: genre })));
  const error = results[0].error ?? results[1].error;
  if (error) return <Problem text={error} retry={retry} />;
  if (!results[0].data || !results[1].data) return <Row heading="Loading" />;
  const all = results.flatMap((r) => r.data?.results ?? []).filter((i) => i.poster_path);
  const items = [...new Map(all.map((i) => [i.id, i])).values()].slice(0, 36);
  return <Grid items={items} type={type} />;
}

export function Browse({ type, genre }: { type: "movie" | "tv"; genre: string }) {
  const { data, error, retry } = useOne<Genres>(toQuery(`genre/${type}/list`));
  const base = type === "movie" ? "/movies" : "/tv";
  const specs: Spec[] = [
    { heading: "Trending", path: `trending/${type}/week`, type, look: "wide" },
    { heading: "Popular", path: `${type}/popular`, type },
    { heading: "Top Rated", path: `${type}/top_rated`, type },
    ...(data?.genres.slice(0, 7).map((g): Spec => ({ heading: g.name, path: `discover/${type}`, type, genre: g.id })) ?? []),
  ];
  return (
    <div className="space-y-6 pb-8 pt-24">
      <div className="gutter flex flex-wrap items-center gap-4">
        <h1 className="font-display text-5xl tracking-wide">{type === "movie" ? "Movies" : "TV Shows"}</h1>
        <Dropdown label="Genre" value={genre} options={[{ value: "", label: "All genres" }, ...(data?.genres.map((g) => ({ value: String(g.id), label: g.name })) ?? [])]} onChange={(v) => navigate(v ? `${base}?genre=${v}` : base)} />
      </div>
      {error && <Problem text={error} retry={retry} />}
      {genre ? <GenreGrid key={`${type}-${genre}`} type={type} genre={genre} /> : <Rows key={type} specs={specs} />}
    </div>
  );
}
const wideGrid = "gutter grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5";

export function Search({ query }: { query: string }) {
  const [term, setTerm] = useState(query.trim());
  const [filter, setFilter] = useState("all");
  useEffect(() => {
    const id = window.setTimeout(() => setTerm(query.trim()), 400);
    return () => window.clearTimeout(id);
  }, [query]);
  const { results, retry } = useQueries<List>(["1", "2"].map((page) => (term ? toQuery("search/multi", { query: term, page }) : "")));
  const popular = useOne<List>(toQuery("trending/all/week"));
  const error = results[0].error;
  const loading = !!term && !error && (!results[0].data || (!results[1].data && !results[1].error));
  const all = results.flatMap((r) => r.data?.results ?? []).filter((i) => i.media_type !== "person" && (i.backdrop_path || i.poster_path));
  const items = [...new Map(all.map((i) => [keyOf(i), i])).values()].filter((i) => filter === "all" || i.media_type === filter);
  const suggest = !term || (!loading && !error && !items.length);
  return (
    <div className="min-h-screen space-y-6 pb-10 pt-24">
      {term && (
        <div className="gutter flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-lg text-zinc-400 md:text-2xl">Results for <span className="font-bold text-white">{term}</span></h1>
          <div className="flex gap-2">
            {[["all", "All"], ["movie", "Movies"], ["tv", "TV Shows"]].map(([value, label]) => (
              <button key={value} onClick={() => setFilter(value)} aria-pressed={filter === value} className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${filter === value ? "border-white bg-white text-black" : "border-white/25 text-zinc-300 hover:border-white"}`}>{label}</button>
            ))}
          </div>
        </div>
      )}
      {error && <Problem text={error} retry={retry} />}
      {loading && <ul className={wideGrid}>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <li key={n} className="skeleton aspect-video rounded-lg" />)}</ul>}
      {term && !loading && !error && !items.length && <p className="gutter text-zinc-400">No matches. Try another title.</p>}
      {!loading && !!items.length && <ul className={wideGrid}>{items.map((i) => <li key={keyOf(i)}><Card item={i} wide /></li>)}</ul>}
      {suggest && (
        <>
          <h2 className="gutter text-lg font-bold md:text-2xl">Trending searches</h2>
          {popular.error && <Problem text={popular.error} retry={popular.retry} />}
          <ul className={wideGrid}>{popular.data?.results.filter((i) => i.backdrop_path).map((i) => <li key={keyOf(i)}><Card item={i} wide /></li>)}</ul>
        </>
      )}
    </div>
  );
}

type Person = { id: number; name: string; character?: string; profile_path?: string | null };
type Full = Omit<Item, "credits"> & {
  credits?: { cast: Person[]; crew: { name: string; job: string }[] };
  created_by?: { name: string }[];
  status?: string;
  original_language?: string;
};

function Episodes({ id, seasons }: { id: string; seasons: NonNullable<Item["seasons"]> }) {
  const [season, setSeason] = useState((seasons.find((s) => s.season_number > 0) ?? seasons[0]).season_number);
  const { data, error, retry } = useOne<Season>(toQuery(`tv/${id}/season/${season}`));
  return (
    <section className="gutter mx-auto max-w-6xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold md:text-2xl">Episodes</h2>
        <Dropdown label="Season" alignRight value={String(season)} options={seasons.map((s) => ({ value: String(s.season_number), label: s.name }))} onChange={(v) => setSeason(Number(v))} />
      </div>
      {error && <Problem text={error} retry={retry} />}
      {!data && !error && <div className="skeleton h-40 rounded-lg" />}
      <ol className="divide-y divide-white/10">
        {data?.episodes.map((e) => (
          <li key={e.id}><a href={season > 0 ? "#" + watchPath("tv-" + id, season, e.episode_number) : undefined} className="flex items-center gap-3 rounded-lg px-2 py-4 transition hover:bg-white/5 md:gap-5 md:px-4">
            <span className="w-6 shrink-0 text-center text-lg text-zinc-500 md:text-2xl">{e.episode_number}</span>
            <div className="aspect-video w-28 shrink-0 overflow-hidden rounded-md md:w-44"><Img src={image(e.still_path, "w300")} alt="" label={`Episode ${e.episode_number}`} className="h-full" /></div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold md:text-base">{e.name}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-zinc-400 md:text-sm">{e.overview || "No description available."}</p>
            </div>
          </a></li>
        ))}
      </ol>
    </section>
  );
}

export function Details({ itemKey }: { itemKey: string }) {
  const [type, id] = itemKey.split("-");
  const { data, error, retry } = useOne<Full>(toQuery(`${type}/${id}`));
  useEffect(() => {
    if (data) document.title = `${data.title ?? data.name} | Kaniflix`;
  }, [data]);
  if (!data) return <div className="pt-24">{error ? <Problem text={error} retry={retry} /> : <div className="skeleton h-[70svh]" />}</div>;
  const cast = data.credits?.cast.slice(0, 12) ?? [];
  const makers = type === "tv" ? data.created_by : data.credits?.crew.filter((c) => c.job === "Director");
  const similar = data.recommendations?.results.filter((i) => i.backdrop_path).slice(0, 12) ?? [];
  const facts = [
    [type === "tv" ? "Created by" : "Director", makers?.map((m) => m.name).join(", ")],
    ["Genres", data.genres?.map((g) => g.name).join(", ")],
    ["Released", data.release_date ?? data.first_air_date],
    ["Language", data.original_language?.toUpperCase()],
    ["Status", data.status],
  ];
  return (
    <div className="space-y-12 pb-10">
      <Hero items={[data as unknown as Item]} type={type} />
      {type === "tv" && !!data.seasons?.length && <Episodes id={id} seasons={data.seasons} />}
      <section className="gutter mx-auto grid max-w-6xl gap-8 md:grid-cols-[2fr_1fr]">
        <div>
          <h2 className="mb-3 text-xl font-bold md:text-2xl">About {data.title ?? data.name}</h2>
          <p className="leading-relaxed text-zinc-300">{data.overview || "No description available."}</p>
        </div>
        <dl className="space-y-3 rounded-xl bg-white/5 p-5 text-sm">
          {facts.filter(([, value]) => value).map(([label, value]) => (
            <div key={label}>
              <dt className="text-zinc-500">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {!!cast.length && (
        <section className="gutter mx-auto max-w-6xl">
          <h2 className="mb-4 text-xl font-bold md:text-2xl">Cast</h2>
          <ul className="no-scrollbar flex gap-5 overflow-x-auto overflow-y-hidden pb-2">
            {cast.map((p) => (
              <li key={p.id} className="w-24 shrink-0 text-center">
                <div className="mx-auto size-24 overflow-hidden rounded-full bg-zinc-800"><Img src={image(p.profile_path, "w185")} alt="" label={p.name} className="h-full" /></div>
                <p className="mt-2 text-xs font-bold">{p.name}</p>
                <p className="line-clamp-1 text-[11px] text-zinc-500">{p.character}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!!similar.length && (
        <section className="gutter mx-auto max-w-6xl">
          <h2 className="mb-4 text-xl font-bold md:text-2xl">More Like This</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((i) => (
              <li key={i.id} className="overflow-hidden rounded-lg bg-zinc-900">
                <Card item={i} type={type} wide />
                <div className="px-4 pb-5 pt-4"><p className="line-clamp-3 text-sm leading-relaxed text-zinc-400">{i.overview || "No description available."}</p></div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
function Saved({ itemKey }: { itemKey: string }) {
  const [type, id] = itemKey.split("-");
  const { data, error } = useOne<Item>(toQuery(`${type}/${id}`));
  return <li>{data ? <Card item={data} type={type} /> : <p>{error ?? "Loading..."}</p>}</li>;
}

export function MyList() {
  const { myList } = useStore();
  const keys = myList.filter((k) => /^(movie|tv)-\d+$/.test(k));
  return (
    <div className="gutter min-h-screen pb-10 pt-24">
      <h1 className="font-display text-5xl tracking-wide">My List</h1>
      {!keys.length && (
        <div className="flex flex-col items-center gap-4 py-24 text-center">
          <p className="text-xl font-bold">Your list is empty</p>
          <p className="max-w-sm text-sm text-zinc-400">Add movies and shows with the + button and they will appear here.</p>
          <a href="#/" className="btn btn-primary">Browse titles</a>
        </div>
      )}
      <ul className="mt-4 grid grid-cols-3 gap-3 md:grid-cols-4 lg:grid-cols-6">
        {keys.map((k) => <Saved key={k} itemKey={k} />)}
      </ul>
    </div>
  );
}