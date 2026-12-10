/** 1位=金、2位=銀、3位=銅。4位以下は色なし */
const MEDALS: Record<number, { label: string; badge: string; row: string }> = {
  1: { label: "金", badge: "bg-gradient-to-b from-yellow-300 to-amber-500 text-amber-950 ring-amber-600/40", row: "bg-yellow-50" },
  2: { label: "銀", badge: "bg-gradient-to-b from-slate-200 to-slate-400 text-slate-900 ring-slate-500/40", row: "bg-slate-100/70" },
  3: { label: "銅", badge: "bg-gradient-to-b from-orange-300 to-orange-700 text-white ring-orange-800/40", row: "bg-orange-50" },
};

/** 順位の行に付ける背景色（1〜3位だけ） */
export function rankRowClass(rank: number): string {
  return MEDALS[rank]?.row ?? "";
}

export function RankBadge({ rank, size = "sm" }: { rank: number; size?: "sm" | "md" }) {
  const medal = MEDALS[rank];
  const box = size === "md" ? "h-10 w-10 text-sm" : "h-7 w-7 text-xs";
  if (!medal) {
    return <span className={`inline-flex ${box} items-center justify-center font-bold text-ink`}>{rank}位</span>;
  }
  return (
    <span
      className={`inline-flex ${box} items-center justify-center rounded-full font-extrabold shadow-sm ring-1 ${medal.badge}`}
      title={`${rank}位（${medal.label}）`}
      aria-label={`${rank}位（${medal.label}）`}
    >
      {rank}
    </span>
  );
}
