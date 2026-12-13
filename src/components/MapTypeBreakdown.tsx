// ============================================================
// AoE IV Roulette – Map Type Breakdown
// 3-card comparison of player performance on Land / Hybrid / Water
// ============================================================

import { computeMapTypeStats, formatMatchCount } from '../utils/matchStats';
import type { MapType, MatchRecord } from '../types';

const TYPE_META: Record<MapType, { label: string; icon: string; dot: string; accent: string }> = {
  land: {
    label: 'Land (Súš)',
    icon: '⛰️',
    dot: 'bg-emerald-400/80',
    accent: 'border-emerald-500/25',
  },
  hybrid: {
    label: 'Hybrid',
    icon: '💧',
    dot: 'bg-gold-400/80',
    accent: 'border-gold-500/25',
  },
  water: {
    label: 'Water (Voda)',
    icon: '🌊',
    dot: 'bg-sky-400/80',
    accent: 'border-sky-500/25',
  },
};

export function MapTypeBreakdown({
  matches,
  player1Name,
  player2Name,
}: {
  matches: MatchRecord[];
  player1Name: string;
  player2Name: string;
}) {
  if (matches.length === 0) return null;
  const stats = computeMapTypeStats(matches);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {stats.map((item) => {
        const meta = TYPE_META[item.type];
        const leaderText =
          item.total === 0
            ? 'Bez zápasov'
            : item.p1Wins === item.p2Wins
              ? 'Vyrovnané'
              : item.p1Wins > item.p2Wins
                ? `Dominuje ${player1Name}`
                : `Dominuje ${player2Name}`;

        return (
          <div
            key={item.type}
            className={`rounded-xl border ${meta.accent} bg-casino-900/40 p-4 space-y-2.5`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                <span className="text-xs font-cinzel font-bold text-gold-200 uppercase tracking-wider">
                  {meta.icon} {meta.label}
                </span>
              </div>
              <span className="text-[11px] text-gold-500/60">{formatMatchCount(item.total)}</span>
            </div>

            <div className="flex items-baseline justify-between tabular-nums">
              <div className="text-lg font-cinzel font-black">
                <span className="text-blue-400">{item.p1Wins}</span>
                <span className="text-gold-500/50 mx-1.5 text-sm">:</span>
                <span className="text-red-400">{item.p2Wins}</span>
              </div>
              <span className="text-[11px] text-gold-400/75">{leaderText}</span>
            </div>

            {item.total > 0 ? (
              <>
                <div className="flex h-2.5 rounded-full overflow-hidden border border-gold-700/30 bg-casino-950">
                  <div className="bg-blue-500 transition-all" style={{ width: `${item.p1Pct}%` }} />
                  <div className="bg-red-500 transition-all" style={{ width: `${item.p2Pct}%` }} />
                </div>
                <div className="flex justify-between text-[10px] tabular-nums">
                  <span className="text-blue-300/80">
                    {player1Name} {item.p1Pct}%
                  </span>
                  <span className="text-red-300/80">
                    {item.p2Pct}% {player2Name}
                  </span>
                </div>
              </>
            ) : (
              <div className="h-2.5 rounded-full bg-casino-800/60 border border-gold-700/20" />
            )}
          </div>
        );
      })}
    </div>
  );
}
