import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

type Props = { label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void; alignRight?: boolean };

export function Dropdown({ label, value, options, onChange, alignRight }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === "Escape") return close();
    if (e.key === "Tab") return setOpen(false);
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (!open) return setOpen(true);
    const items = [...box.current!.querySelectorAll<HTMLElement>('[role="option"]')];
    const at = items.indexOf(document.activeElement as HTMLElement);
    items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  };

  return (
    <div ref={box} className="relative" onKeyDown={keys}>
      <button ref={button} type="button" onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open} aria-label={label} className="flex min-w-40 items-center justify-between gap-3 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold backdrop-blur transition hover:border-white/60 hover:bg-white/15">
        {options.find((o) => o.value === value)?.label ?? label}
        <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className={`absolute left-0 top-full z-40 mt-2 max-h-72 w-60 overflow-y-auto rounded-xl border border-white/10 bg-zinc-950/95 p-2 shadow-2xl shadow-black backdrop-blur-xl ${alignRight ? "sm:left-auto sm:right-0" : ""}`}>
          {options.map((o) => (
            <li key={o.value} role="presentation">
              <button type="button" role="option" aria-selected={o.value === value} onClick={() => { onChange(o.value); close(); }} className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-white/10 focus:bg-white/10 ${o.value === value ? "font-bold text-white" : "text-zinc-400"}`}>
                {o.label}
                {o.value === value && <Check className="size-4 text-brand" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}