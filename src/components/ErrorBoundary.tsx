import { Component, type ReactNode } from "react";

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-black px-6 text-center text-white">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="text-zinc-400">Please reload the page.</p>
        <button
          className="rounded-full bg-white px-6 py-2 font-semibold text-black"
          onClick={() => { window.location.hash = "#/"; window.location.reload(); }}
        >
          Reload
        </button>
      </div>
    );
  }
}