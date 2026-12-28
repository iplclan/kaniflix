import { useEffect, useState } from "react";
import { useRoute } from "../lib/router";

type InstallEvent = Event & { prompt: () => Promise<void> };
const KEY = "kaniflix-install-seen";
let saved: InstallEvent | null = null;

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  saved = e as InstallEvent;
});

const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const isMobile = isIOS || /Android|Mobile|Tablet/.test(ua);

export function InstallPrompt() {
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const { parts } = useRoute();

  useEffect(() => {
    const installed =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (!isMobile || installed || localStorage.getItem(KEY)) return;
    const timer = setTimeout(() => setOpen(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!open || parts[0] === "watch") return null;

  const close = () => {
    localStorage.setItem(KEY, "1");
    setOpen(false);
  };
  const add = async () => {
    if (!saved) return setHelp(true);
    await saved.prompt();
    saved = null;
    close();
  };

  return (
    <div
      role="dialog"
      aria-label="Add KANIFLIX to your home screen"
      className="fixed inset-x-3 z-[100] mx-auto max-w-md rounded-2xl border border-white/10 bg-zinc-900 p-4 text-white shadow-2xl"
      style={{ bottom: "calc(5rem + env(safe-area-inset-bottom))" }}
    >
      <div className="flex items-center gap-3">
        <img src="/icon-192.png" alt="" className="h-12 w-12 rounded-xl" />
        <div>
          <p className="font-semibold">Add KANIFLIX to your home screen</p>
          <p className="text-sm text-zinc-400">Open it like an app.</p>
        </div>
      </div>
      {help && (
        <p className="mt-3 text-sm text-zinc-300">
          {isIOS
            ? "Tap the Share button in your browser, then choose Add to Home Screen."
            : "Open your browser menu, then choose Add to Home screen or Install app."}
        </p>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <button onClick={close} className="rounded-full px-4 py-2 text-sm text-zinc-300">
          {help ? "Got it" : "Not now"}
        </button>
        {!help && (
          <button onClick={add} className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black">
            Add
          </button>
        )}
      </div>
    </div>
  );
}