import { Bookmark, Check, ChevronRight, Download, Trash2, Upload } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Avatar, AVATAR_COLORS } from "../components/Avatar";
import { exportData, importData, resetAll, updatePrefs, useStore } from "../lib/store";

const card = "rounded-2xl border border-white/10 bg-zinc-900/60 p-5 md:p-7";
const row = "flex w-full cursor-pointer items-center gap-4 rounded-xl p-3 text-left transition hover:bg-white/5 focus-within:bg-white/5";

export default function Settings() {
  const { prefs, myList } = useStore();
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const saved = myList.filter((k) => /^(movie|tv)-\d+$/.test(k)).length;
  const name = prefs.name.trim() || "Viewer";

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportData()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "kaniflix-backup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Backup downloaded.");
  };
  const upload = async (file?: File) => {
    if (!file) return;
    setMessage(importData(await file.text()) ? "Backup restored." : "That file is not a Kaniflix backup.");
  };
  const reset = () => {
    resetAll();
    setConfirming(false);
    setMessage("Kaniflix has been reset.");
  };

  return (
    <div className="min-h-screen pb-12">
      <header className="relative overflow-hidden bg-gradient-to-br from-brand/35 via-zinc-900 to-ink pb-10 pt-28">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="gutter mx-auto flex max-w-5xl flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          <Avatar index={prefs.avatar} className="size-28 shrink-0 shadow-2xl shadow-black md:size-36" />
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-zinc-400">Profile</p>
            <h1 className="break-all font-display text-5xl tracking-wide md:text-7xl">{name}</h1>
            <p className="mt-1 text-sm text-zinc-300">{saved} title{saved === 1 ? "" : "s"} in My List</p>
          </div>
        </motion.div>
      </header>

      <div className="gutter mx-auto mt-6 grid max-w-5xl items-start gap-5 lg:grid-cols-[3fr_2fr]">
        <section className={card}>
          <h2 className="mb-5 text-xl font-bold">Edit profile</h2>
          <div className="flex justify-between text-xs text-zinc-500">
            <label htmlFor="name">Display name</label>
            <span>{prefs.name.length}/20</span>
          </div>
          <input id="name" value={prefs.name} maxLength={20} placeholder="Viewer" onChange={(e) => updatePrefs({ name: e.target.value })} className="mt-2 w-full rounded-lg border border-white/15 bg-black/50 px-4 py-3 transition focus:border-white" />
          <p className="mb-3 mt-6 text-xs text-zinc-500">Choose your avatar</p>
          <div className="flex flex-wrap gap-4" role="group" aria-label="Avatar color">
            {AVATAR_COLORS.map((c, i) => (
              <button key={c} onClick={() => updatePrefs({ avatar: i })} aria-label={`Avatar ${i + 1}`} aria-pressed={prefs.avatar === i} className={`relative rounded-md transition hover:scale-110 ${prefs.avatar === i ? "ring-2 ring-white ring-offset-4 ring-offset-zinc-900" : "opacity-60 hover:opacity-100"}`}>
                <Avatar index={i} className="size-14" />
                {prefs.avatar === i && (
                  <span className="absolute -bottom-2 -right-2 flex size-5 items-center justify-center rounded-full bg-white text-black">
                    <Check className="size-3.5" />
                  </span>
                )}
              </button>
            ))}
          </div>
          <p className="mt-6 text-xs text-zinc-500">Changes save automatically.</p>
        </section>

        <div className="space-y-5">
          <section className={card}>
            <a href="#/my-list" className={row}>
              <Bookmark className="size-5 text-brand" />
              <span className="flex-1 font-semibold">My List</span>
              <span className="text-sm text-zinc-400">{saved}</span>
              <ChevronRight className="size-4 text-zinc-500" />
            </a>
          </section>
          <section className={card}>
            <h2 className="mb-1 text-xl font-bold">Your data</h2>
            <p className="mb-3 text-sm text-zinc-400">Stored only in this browser.</p>
            <button onClick={download} className={row}>
              <Download className="size-5" />
              <span><span className="block text-sm font-semibold">Export backup</span><span className="block text-xs text-zinc-500">Save your profile and list to a file</span></span>
            </button>
            <label className={row}>
              <Upload className="size-5" />
              <span><span className="block text-sm font-semibold">Import backup</span><span className="block text-xs text-zinc-500">Restore from a saved file</span></span>
              <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
            </label>
            {confirming ? (
              <div className="mt-2 rounded-xl border border-red-500/40 bg-red-500/10 p-4" role="alert">
                <p className="text-sm">Erase your list and profile settings?</p>
                <div className="mt-3 flex gap-3">
                  <button onClick={reset} className="rounded-md bg-red-600 px-4 py-2 text-sm font-bold hover:bg-red-500">Yes, erase</button>
                  <button onClick={() => setConfirming(false)} className="rounded-md bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/20">Cancel</button>
                </div>
              </div>
            ) : (
              <button onClick={() => setConfirming(true)} className={`${row} text-red-400`}>
                <Trash2 className="size-5" />
                <span className="text-sm font-semibold">Reset everything</span>
              </button>
            )}
            <p className="mt-2 min-h-5 px-3 text-sm text-green-400" role="status">{message}</p>
          </section>
        </div>
      </div>
    </div>
  );
}