import { useState } from "react";
import { cn } from "../utils/cn";

type Props = {
  src?: string | null;
  alt: string;
  /** Shown on the artwork placeholder if the image is missing or fails. */
  label?: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
};

/** Lazy image with shimmer skeleton and a designed fallback. */
export function Img({ src, alt, label, className, imgClassName, eager }: Props) {
  const [status, setStatus] = useState<{ src?: string | null; state: "loaded" | "error" } | null>(null);
  const state = !src ? "error" : status?.src === src ? status.state : "loading";

  return (
    <div className={cn("relative overflow-hidden bg-zinc-900", className)}>
      {state === "loading" && <div className="skeleton absolute inset-0" />}
      {state === "error" ? (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-zinc-800 via-zinc-900 to-red-950 p-3 text-center">
          <span className="font-display text-xl leading-tight tracking-wide text-zinc-200">{label}</span>
        </div>
      ) : (
        <img
          src={src!}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          ref={(el) => {
            // Cached images can finish before React attaches onLoad.
            if (el?.complete && el.naturalWidth && state === "loading") setStatus({ src, state: "loaded" });
          }}
          onLoad={() => setStatus({ src, state: "loaded" })}
          onError={() => setStatus({ src, state: "error" })}
          className={cn("h-full w-full object-cover transition-opacity duration-500", state === "loaded" ? "opacity-100" : "opacity-0", imgClassName)}
        />
      )}
    </div>
  );
}
