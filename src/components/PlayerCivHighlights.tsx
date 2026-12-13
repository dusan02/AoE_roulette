// ============================================================
// AoE IV Roulette – Per-Player Civ Highlights
// Top 3 strongest weapons & Top 3 kryptonite civs per player
// ============================================================

import { computePlayerCivHighlights, type PlayerCivHighlight } from '../utils/matchStats';
import type { MatchRecord } from '../types';

interface PlayerCivHighlightsProps {
  matches: MatchRecord[];
  player1Name: string;
  player2Name: string;
}

export function PlayerCivHighlights({
  matches,
  player1Name,
  player2Name,
}: PlayerCivHighlightsProps) {
  const { player1, player2 } = computePlayerCivHighlights(matches);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <PlayerHighlightCard
        name={player1Name}
        opponentName={player2Name}
        highlight={player1}
        accent="blue"
      />
      <PlayerHighlightCard
        name={player2Name}
        opponentName={player1Name}
        highlight={player2}
        accent="red"
      />
    </div>
  );
}

function PlayerHighlightCard({
  name,
  opponentName,
  highlight,
  accent,
}: {
  name: string;
  opponentName: string;
  highlight: PlayerCivHighlight;
  accent: 'blue' | 'red';
}) {
  const isBlue = accent === 'blue';
  const borderCls = isBlue ? 'border-blue-500/35' : 'border-red-500/35';
  const nameCls = isBlue ? 'text-blue-300' : 'text-red-300';
  const topBarCls = isBlue
    ? 'from-blue-700/80 via-blue-400 to-blue-700/80'
    : 'from-red-700/80 via-red-400 to-red-700/80';

  return (
    <div
      className={`rounded-2xl border ${borderCls} bg-gradient-to-b from-casino-800/75 to-casino-900/75 overflow-hidden shadow-[0_0_30px_rgba(0,0,0,0.45)]`}
    >
      <div className={`h-1 bg-gradient-to-r ${topBarCls}`} />
      <div className="p-4 sm:p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className={`font-cinzel font-black text-lg tracking-wide ${nameCls}`}>{name}</h3>
          <span className="text-[10px] uppercase tracking-[0.2em] text-gold-500/60">
            Zbrane & Kryptonit
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Top 3 Strongest Weapons */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400/90">
              <span>⚔️</span>
              <span>Top 3 silné zbrane</span>
            </div>
            {highlight.topWeapons.length === 0 ? (
              <p className="text-xs text-gold-500/40 py-2">Zatiaľ bez víťazstiev</p>
            ) : (
              <div className="space-y-1.5">
                {highlight.topWeapons.map((item, idx) => (
                  <div
                    key={item.civ.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/20 bg-casino-950/60 px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-cinzel font-bold text-gold-500/60 w-3.5 shrink-0">
                        {idx + 1}.
                      </span>
                      <img
                        src={`/flags/${item.civ.id}.png`}
                        alt={item.civ.name}
                        className="w-6 h-6 object-contain shrink-0"
                        loading="lazy"
                      />
                      <span className="text-xs text-gold-100 font-medium truncate" title={item.civ.name}>
                        {item.civ.name}
                      </span>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-xs font-cinzel font-bold text-emerald-400">
                        {item.winRate}%
                      </div>
                      <div className="text-[10px] text-gold-500/60">
                        {item.wins}V–{item.losses}P
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top 3 Kryptonite (enemy civs that beat this player) */}
          <div className="space-y-2">
            <div
              className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-rose-400/90"
              title={`Civilizácie, s ktorými ${opponentName} najčastejšie poráža hráča ${name}`}
            >
              <span>☠️</span>
              <span>Kryptonit (proti)</span>
            </div>
            {highlight.kryptonite.length === 0 ? (
              <p className="text-xs text-gold-500/40 py-2">Zatiaľ bez prehier</p>
            ) : (
              <div className="space-y-1.5">
                {highlight.kryptonite.map((item, idx) => (
                  <div
                    key={item.civ.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/20 bg-casino-950/60 px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-cinzel font-bold text-gold-500/60 w-3.5 shrink-0">
                        {idx + 1}.
                      </span>
                      <img
                        src={`/flags/${item.civ.id}.png`}
                        alt={item.civ.name}
                        className="w-6 h-6 object-contain shrink-0"
                        loading="lazy"
                      />
                      <span className="text-xs text-gold-100 font-medium truncate" title={item.civ.name}>
                        {item.civ.name}
                      </span>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-xs font-cinzel font-bold text-rose-400">
                        {item.lossRate}% P
                      </div>
                      <div className="text-[10px] text-gold-500/60">
                        {item.winsAgainst}V–{item.lossesAgainst}P
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
