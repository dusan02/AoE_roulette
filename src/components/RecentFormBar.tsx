// ============================================================
// AoE IV Roulette – Recent Form & Live Streak Bar
// Football-style last 10 results + active winning streak pill
// ============================================================

import {
  civById,
  computeRecentForm,
  formatDate,
  mapById,
} from '../utils/matchStats';
import type { MatchRecord } from '../types';

export function RecentFormBar({
  matches,
  player1Name,
  player2Name,
  limit = 10,
}: {
  matches: MatchRecord[];
  player1Name: string;
  player2Name: string;
  limit?: number;
}) {
  const { recentMatches, p1Wins, p2Wins, liveStreak } = computeRecentForm(matches, limit);
  if (recentMatches.length === 0) return null;

  const p1Initial = (player1Name.trim()[0] ?? '1').toUpperCase();
  const p2Initial = (player2Name.trim()[0] ?? '2').toUpperCase();

  return (
    <div className="rounded-xl border border-gold-700/40 bg-casino-900/40 px-4 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: title + last N dots */}
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-gold-500/70">
              Aktuálna forma · posledných {recentMatches.length} hier
            </div>
            <div className="text-xs font-cinzel font-bold mt-0.5 tabular-nums">
              <span className="text-blue-400">
                {player1Name} {p1Wins}
              </span>
              <span className="text-gold-500/50 mx-1.5">:</span>
              <span className="text-red-400">
                {p2Wins} {player2Name}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5" aria-label="Výsledky posledných hier">
            {recentMatches.map((m, idx) => {
              const isP1 = m.winner === 'player1';
              const isLatest = idx === recentMatches.length - 1;
              const winnerName = isP1 ? player1Name : player2Name;
              const p1Civ = civById(m.player1CivId)?.name ?? m.player1CivId;
              const p2Civ = civById(m.player2CivId)?.name ?? m.player2CivId;
              const mapName = mapById(m.mapId)?.name ?? m.mapId;
              const tip = `${formatDate(m.date)} · ${mapName} — ${player1Name} (${p1Civ}) vs ${player2Name} (${p2Civ}) → Vyhral ${winnerName}`;

              return (
                <div
                  key={m.id}
                  title={tip}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-cinzel font-black text-white select-none transition-transform hover:scale-110 ${
                    isP1
                      ? 'bg-blue-500/90 border border-blue-300/60'
                      : 'bg-red-500/90 border border-red-300/60'
                  } ${isLatest ? 'ring-2 ring-gold-400 ring-offset-1 ring-offset-casino-950' : ''}`}
                >
                  {isP1 ? p1Initial : p2Initial}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: live active streak */}
        {liveStreak && (
          <div
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${
              liveStreak.player === 'player1'
                ? 'border-blue-500/40 bg-blue-500/10 text-blue-200'
                : 'border-red-500/40 bg-red-500/10 text-red-200'
            }`}
          >
            <span>🔥</span>
            <span className="text-gold-400/80 uppercase text-[10px] tracking-wider">Aktuálne:</span>
            <span className="font-cinzel font-bold">
              {liveStreak.player === 'player1' ? player1Name : player2Name} {liveStreak.count}W
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
