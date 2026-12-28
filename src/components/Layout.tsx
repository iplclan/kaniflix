import { Component, type ReactNode } from "react";
import { Logo } from "./Logo";

export function EmptyState({ icon, heading, children, action }: { icon: ReactNode; heading: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
      <div className="mb-5 flex size-20 items-center justify-center rounded-full bg-white/5 text-zinc-400">{icon}</div>
      <h2 className="text-xl font-bold md:text-2xl">{heading}</h2>
      <div className="mt-2 text-sm leading-relaxed text-zinc-400">{children}</div>
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

export function Footer() {
  return (
    <footer className="gutter mt-12 border-t border-white/10 py-10 text-xs leading-relaxed text-zinc-500">
      <Logo className="mb-5 h-6" />
      <nav aria-label="Footer" className="mb-5 flex flex-wrap gap-6 text-sm text-zinc-400">
        <a href="#/" className="hover:text-white">Home</a>
        <a href="#/movies" className="hover:text-white">Movies</a>
        <a href="#/tv" className="hover:text-white">TV Shows</a>
        <a href="#/my-list" className="hover:text-white">My List</a>
      </nav>
      <p>Your list is saved only in this browser.</p>
      <p>This product uses the TMDB API but is not endorsed or certified by TMDB. Trailers are provided by YouTube.</p>
    </footer>
  );
}
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <Logo className="h-8" />
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="text-zinc-400">This screen hit an unexpected error.</p>
        <button
          className="btn btn-primary"
          onClick={() => {
            window.location.hash = "/";
            window.location.reload();
          }}
        >
          Reload Kaniflix
        </button>
      </div>
    );
  }
}
