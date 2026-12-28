export const AVATAR_COLORS = ["#e50914", "#1f80ff", "#f5a524", "#17a673", "#8b5cf6"];

export function Avatar({ index, className = "" }: { index: number; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`rounded-[4px] ${className}`} aria-hidden>
      <rect width="40" height="40" fill={AVATAR_COLORS[index % AVATAR_COLORS.length] ?? AVATAR_COLORS[0]} />
      <circle cx="12" cy="15" r="2.8" fill="#fff" />
      <circle cx="28" cy="15" r="2.8" fill="#fff" />
      <path d="M9 26q12 9 23-2" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
