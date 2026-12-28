import { Bookmark, ChevronDown, Clapperboard, History as HistoryIcon, Home, Search, Settings, Tv, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { navigate, useRoute } from "../lib/router";
import { addSearch, useStore } from "../lib/store";
import { cn } from "../utils/cn";
import { Avatar } from "./Avatar";
import { Logo } from "./Logo";

const links = [
  { path: "/", label: "Home", icon: Home },
  { path: "/movies", label: "Movies", icon: Clapperboard },
  { path: "/tv", label: "TV Shows", icon: Tv },
  { path: "/my-list", label: "My List", icon: Bookmark },
];

function SearchBox() {
  const { path, query } = useRoute();
  const onSearch = path === "/search";
  const q = onSearch ? (query.get("q") ?? "") : "";
  const [open, setOpen] = useState(onSearch);
  const input = useRef<HTMLInputElement>(null);
  const expanded = open || onSearch;
  useEffect(() => {
    if (!onSearch) setOpen(false);
  }, [onSearch]);
  const change = (value: string) => navigate(`/search?q=${encodeURIComponent(value)}`, { replace: onSearch });
  const close = () => {
    setOpen(false);
    input.current?.blur();
    if (onSearch) navigate("/");
  };
  return (
    <div className={cn("relative", expanded && "max-sm:absolute max-sm:inset-x-3 max-sm:top-2.5 max-sm:z-10")}>
      <div className={cn("flex h-11 items-center rounded-full border transition-all duration-300", expanded ? "border-white/20 bg-black/80 px-1 shadow-xl backdrop-blur-md focus-within:border-white/70" : "border-transparent")}>
        <button onClick={() => { setOpen(true); input.current?.focus(); }} className="flex size-9 shrink-0 items-center justify-center rounded-full" aria-label="Open search">
          <Search className="size-5" />
        </button>
        <input
          ref={input}
          value={q}
          onChange={(e) => change(e.target.value)}
          onBlur={() => { addSearch(q); if (!q) setOpen(false); }}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
            if (e.key === "Enter") input.current?.blur();
          }}
          placeholder="Movies and TV shows"
          aria-label="Search titles"
          tabIndex={expanded ? 0 : -1}
          className={cn("min-w-0 bg-transparent text-base text-white transition-all duration-300 placeholder:text-zinc-500 focus-visible:outline-none sm:text-sm", expanded ? "w-full px-1 sm:w-64" : "w-0")}
        />
        {expanded && (
          <button onMouseDown={(e) => e.preventDefault()} onClick={() => { if (q) { change(""); input.current?.focus(); } else close(); }} className="flex size-9 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white" aria-label={q ? "Clear search" : "Close search"}>
            <X className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}
function ProfileMenu() {
  const { prefs } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e.type === "keydown" ? (e as KeyboardEvent).key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  const item = "flex items-center gap-3 rounded-lg px-3 py-2.5 transition hover:bg-white/10";
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-1.5" aria-expanded={open} aria-label="Profile menu">
        <Avatar index={prefs.avatar} className="size-8" />
        <ChevronDown className={cn("hidden size-4 transition sm:block", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }} transition={{ duration: 0.18 }} className="absolute right-0 top-full mt-3 w-64 origin-top-right rounded-xl border border-white/10 bg-zinc-950/95 p-2 text-sm shadow-2xl shadow-black backdrop-blur-xl">
            <div className="mb-2 flex items-center gap-3 border-b border-white/10 px-3 pb-3 pt-2">
              <Avatar index={prefs.avatar} className="size-11" />
              <span className="truncate font-bold">{prefs.name.trim() || "Viewer"}</span>
            </div>
            <a href="#/settings" onClick={() => setOpen(false)} className={item}>
              <Settings className="size-4" /> Profile & settings
            </a>
            <a href="#/my-list" onClick={() => setOpen(false)} className={item}>
              <Bookmark className="size-4" /> My List
            </a>
            <a href="#/history" onClick={() => setOpen(false)} className={item}>
              <HistoryIcon className="size-4" /> History
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
export function Navbar() {
  const { path } = useRoute();
  const [solid, setSolid] = useState(window.scrollY > 20);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-500", solid ? "bg-ink shadow-lg shadow-black/40" : "bg-gradient-to-b from-black/80 to-transparent")}>
        <div className="gutter flex h-16 items-center gap-8">
          <a href="#/" aria-label="Kaniflix home" className="shrink-0">
            <Logo className="h-6 md:h-7" />
          </a>
          <nav aria-label="Main" className="hidden gap-5 text-sm md:flex">
            {links.map((l) => (
              <a key={l.path} href={`#${l.path}`} aria-current={path === l.path ? "page" : undefined} className={cn("transition", path === l.path ? "font-bold text-white" : "text-zinc-300 hover:text-zinc-500")}>
                {l.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <SearchBox />
            <ProfileMenu />
          </div>
        </div>
      </header>

      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t border-white/10 bg-ink/97 pb-[env(safe-area-inset-bottom)] md:hidden">
        {links.map((l) => (
          <a key={l.path} href={`#${l.path}`} aria-current={path === l.path ? "page" : undefined} className={cn("flex flex-col items-center gap-1 py-2 text-[10px] font-semibold", path === l.path ? "text-white" : "text-zinc-500")}>
            <l.icon className={cn("size-5", path === l.path && "text-brand")} />
            {l.label}
          </a>
        ))}
      </nav>
    </>
  );
}

