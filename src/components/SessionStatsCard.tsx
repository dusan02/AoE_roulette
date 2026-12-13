// ============================================================
// AoE IV Roulette – Gaming Sessions ("Vyhraté večery")
// Aggregates daily match sessions into wins / draws / losses
// ============================================================

import { computeSessionStats, formatMatchCount } from '../utils/matchStats';
import type { MatchRecord } from '../types';

export function SessionStatsCard({
  matches,
  player1Name,
  player2Name,
}: {
  matches: MatchRecord[];
  player1Name: string;
  player2Name: string;
}) {
  const data = computeSessionStats(matches);
  if (data.totalSessions === 0) return null;

  const recentSessions = data.sessions.slice(0, 12);

  return (
    <div className="rounded-xl border border-gold-700/40 bg-casino-900/40 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-cinzel font-bold text-gold-300 uppercase tracking-wider">
            🌙 Vyhraté večery (Sessions)
          </h3>
          <p className="text-[10px] text-gold-500/60 mt-0.5">
            Celkom {data.totalSessions} hracích dní — kto ovládol daný večer
          </p>
        </div>

        <div className="flex items-center gap-4 text-sm font-cinzel font-black tabular-nums">
          <div className="text-center">
            <div className="text-[9px] font-sans font-semibold uppercase tracking-widest text-blue-300/80">
              {player1Name}
            </div>
            <div className="text-xl text-blue-400">{data.p1Sessions}</div>
          </div>
          <span className="text-gold-600/40 text-base">–</span>
          <div className="text-center">
            <div className="text-[9px] font-sans font-semibold uppercase tracking-widest text-gold-400/70">
              Remízy
            </div>
            <div className="text-xl text-gold-300">{data.draws}</div>
          </div>
          <span className="text-gold-600/40 text-base">–</span>
          <div className="text-center">
            <div className="text-[9px] font-sans font-semibold uppercase tracking-widest text-red-300/80">
              {player2Name}
            </div>
            <div className="text-xl text-red-400">{data.p2Sessions}</div>
          </div>
        </div>
      </div>

      {/* Recent sessions strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        {recentSessions.map((s) => {
          const pillCls =
            s.winner === 'player1'
              ? 'border-blue-500/40 bg-blue-500/10 text-blue-200'
              : s.winner === 'player2'
                ? 'border-red-500/40 bg-red-500/10 text-red-200'
                : 'border-gold-500/35 bg-gold-500/10 text-gold-200';
          const winnerLabel =
            s.winner === 'player1'
              ? `Vyhral ${player1Name}`
              : s.winner === 'player2'
                ? `Vyhral ${player2Name}`
                : 'Remíza';

          return (
            <div
              key={s.dayKey}
              title={`${s.label} (${formatMatchCount(s.total)}): ${player1Name} ${s.p1Wins} : ${s.p2Wins} ${player2Name} — ${winnerLabel}`}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] tabular-nums ${pillCls}`}
            >
              <span className="opacity-75">{s.shortLabel}</span>
              <span className="font-cinzel font-bold">
                {s.p1Wins}:{s.p2Wins}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
