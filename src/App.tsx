import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { ErrorBoundary, Footer } from "./components/Layout";
import { Navbar } from "./components/Navbar";
import { useRoute } from "./lib/router";
import Settings from "./pages/Settings";
import Watch from "./pages/Watch";
import { Browse, Details, Home, MyList, Search, WatchHistory } from "./pages/Tmdb";

export default function App() {
  const { path, parts, query } = useRoute();
  const [section, id] = parts;
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  useEffect(() => {
    const names: Record<string, string> = { movies: "Movies", tv: "TV Shows", search: "Search", "my-list": "My List", settings: "Settings", history: "History" };
    if (section !== "title") document.title = names[section] ? `${names[section]} | Kaniflix` : "Kaniflix | Movies & TV Shows";
  }, [section]);

  if (section === "watch" && /^(movie|tv)-\d+$/.test(id ?? "")) {
    const season = Math.max(1, parseInt(query.get("s") ?? "1", 10) || 1);
    const episode = Math.max(1, parseInt(query.get("e") ?? "1", 10) || 1);
    return <ErrorBoundary key={path}><Watch itemKey={id} season={season} episode={episode} /></ErrorBoundary>;
  }
  if (section === "watch" && /^(movie|tv)-\d+$/.test(id ?? "")) {
    const season = Math.max(1, parseInt(query.get("s") ?? "1", 10) || 1);
    const episode = Math.max(1, parseInt(query.get("e") ?? "1", 10) || 1);
    return <ErrorBoundary key={path}><Watch itemKey={id} season={season} episode={episode} /></ErrorBoundary>;
  }
  let page = <div className="gutter pt-24">Page not found. <a href="#/" className="underline">Go home</a></div>;
  if (!section) page = <Home />;
  else if (section === "movies") page = <Browse type="movie" genre={query.get("genre") ?? ""} />;
  else if (section === "tv") page = <Browse type="tv" genre={query.get("genre") ?? ""} />;
  else if (section === "search") page = <Search query={query.get("q") ?? ""} />;
  else if (section === "my-list") page = <MyList />;
  else if (section === "settings") page = <Settings />;
  else if (section === "history") page = <WatchHistory />;
  else if (section === "title" && /^(movie|tv)-\d+$/.test(id ?? "")) page = <Details itemKey={id} />;

  return (
    <MotionConfig reducedMotion="user">
      <Navbar />
      <ErrorBoundary key={path}>
        <main className="min-h-screen">{page}</main>
      </ErrorBoundary>
      <div className="pb-16 md:pb-0">
        <Footer />
      </div>
    </MotionConfig>
  );
}