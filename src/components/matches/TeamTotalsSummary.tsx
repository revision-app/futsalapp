import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { TEAM_STYLES } from "@/components/matches/teamStyles";
import { describeGoalGap, TEAM_LABELS, type TeamTotals } from "@/lib/matchStats";
import type { MatchTeam } from "@/lib/types";

/** チームの合計が合っているか。合っていなければ理由の短い文を返す */
export function teamTotalsProblems(totals: TeamTotals): string[] {
  const problems: string[] = [];
  if (totals.scoreTotal !== totals.goalTotal) problems.push(describeGoalGap(totals));
  if (totals.assistTotal > totals.goalTotal - totals.ownGoals) problems.push("アシストがゴールより多い");
  return problems;
}

/**
 * セッション上部の「チームごとのトータル」。
 * 各チームの表の TOTAL 行（ゴール・アシスト）と同じ並びで、全試合のスコア合計と見比べられるようにする。
 */
export function TeamTotalsSummary({ teams, totals }: { teams: MatchTeam[]; totals: Record<MatchTeam, TeamTotals> }) {
  return (
    <div>
      <div className="grid grid-cols-[3.5rem_repeat(3,minmax(0,1fr))_minmax(0,1.6fr)] items-center gap-1 px-2 py-1 text-[10px] font-bold text-slate-500">
        <span>TOTAL</span>
        <span className="text-center">スコア</span>
        <span className="text-center">ゴール</span>
        <span className="text-center">アシスト</span>
        <span className="text-right">チェック</span>
      </div>
      <div className="divide-y divide-slate-100">
        {teams.map((team) => {
          const row = totals[team];
          const problems = teamTotalsProblems(row);
          const goalMismatch = row.scoreTotal !== row.goalTotal;
          const assistExcess = row.assistTotal > row.goalTotal - row.ownGoals;
          return (
            <div
              className="grid grid-cols-[3.5rem_repeat(3,minmax(0,1fr))_minmax(0,1.6fr)] items-center gap-1 px-2 py-1.5 text-sm font-bold"
              key={team}
            >
              <span className={`inline-flex justify-center rounded-full border px-1.5 py-0.5 text-xs ${TEAM_STYLES[team].chip}`}>
                {TEAM_LABELS[team]}
              </span>
              <span className={`text-center tabular-nums ${TEAM_STYLES[team].text}`}>{row.scoreTotal}</span>
              <span className={`text-center tabular-nums ${goalMismatch ? "text-rose-600" : "text-ink"}`}>
                {row.goalTotal}
                {row.ownGoals > 0 ? <span className="ml-0.5 text-[10px] font-semibold text-slate-400">(OG{row.ownGoals})</span> : null}
              </span>
              <span className={`text-center tabular-nums ${assistExcess ? "text-rose-600" : "text-ink"}`}>{row.assistTotal}</span>
              <span
                className={`flex items-center justify-end gap-1 text-right text-[11px] font-semibold ${
                  problems.length > 0 ? "text-rose-700" : "text-emerald-700"
                }`}
              >
                {problems.length > 0 ? <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> : <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                <span className="min-w-0">{problems.length > 0 ? problems.join("・") : "一致"}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
