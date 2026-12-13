// ============================================================
// AoE IV Roulette – Civilization Stats Panel
// Per-player Weapons & Kryptonite + scope-switchable chart & table
// ============================================================

import { useState } from 'react';
import { useRouletteStore } from '../store/useRouletteStore';
import { PlayerCivHighlights } from './PlayerCivHighlights';
import { computeCombinedCivStats, computePlayerCivStats } from '../utils/matchStats';

// Chart dimensions — fixed total height, bars share one scale so
// equal win/loss counts render as equal heights
const BAR_AREA_H = 110;

type CivScope = 'all' | 'player1' | 'player2';

export function CivStatsPanel() {
  const { matchHistory, player1Name, player2Name } = useRouletteStore();
  const [scope, setScope] = useState<CivScope>('all');

  if (matchHistory.length === 0) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="text-center text-gold-500/50 py-12 text-sm">
          Zatiaľ žiadne zápasy. Civilizačné štatistiky sa zobrazia po prvom zaznamenanom zápase.
        </div>
      </div>
    );
  }

  const sortedByWins =
    scope === 'all'
      ? computeCombinedCivStats(matchHistory)
      : computePlayerCivStats(matchHistory, scope);

  const maxVal = Math.max(...sortedByWins.map((s) => Math.max(s.wins, s.losses)), 1);

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-cinzel font-black text-gold-300 tracking-wider">
          ⚔️ Civilizácie
        </h2>
        <p className="text-[10px] text-gold-500/60 tracking-widest uppercase mt-1">
          Silné zbrane, kryptonit a bilancia podľa civilizácie
        </p>
      </div>

      {/* Per-player Weapons & Kryptonite */}
      <PlayerCivHighlights
        matches={matchHistory}
        player1Name={player1Name}
        player2Name={player2Name}
      />

      {/* Scope switch (Combined vs Player 1 vs Player 2) */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-xl bg-casino-900/90 border border-gold-700/40 p-1 gap-1">
          {(
            [
              { id: 'all', label: 'Spolu' },
              { id: 'player1', label: player1Name },
              { id: 'player2', label: player2Name },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`px-4 py-1.5 rounded-lg text-xs font-cinzel font-bold uppercase tracking-wider transition-all cursor-pointer ${
                scope === tab.id
                  ? 'bg-gradient-to-b from-gold-400 to-gold-600 text-casino-950 shadow-[0_0_12px_rgba(200,168,75,0.35)]'
                  : 'text-gold-400/70 hover:text-gold-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Vertical column chart — wins up, losses down */}
      {sortedByWins.length > 0 && (
        <div className="rounded-2xl border border-gold-600/40 bg-gradient-to-b from-casino-800/80 to-casino-900/80 shadow-[0_0_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(200,168,75,0.2)] overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-gold-700 via-gold-400 to-gold-700" />
          <div className="px-4 sm:px-6 py-5">
            <div className="text-[10px] uppercase tracking-[0.2em] text-gold-500/60 mb-4">
              Výhry (zelené) ↑ / Prehry (červené) ↓ — zoradené podľa bodov
              {scope !== 'all' && ` · iba ${scope === 'player1' ? player1Name : player2Name}`}
            </div>

            {/* Chart — full width, no scroll, zero line aligned */}
            <div>
              <div className="flex items-stretch gap-0.5 sm:gap-1 w-full">
                {sortedByWins.map(({ civ, wins, losses }) => {
                  const winH = (wins / maxVal) * BAR_AREA_H;
                  const lossH = (losses / maxVal) * BAR_AREA_H;
                  return (
                    <div key={civ.id} className="flex flex-col items-center flex-1">
                      {/* Wins area — fixed height, bar grows from bottom */}
                      <div
                        className="w-full flex items-end justify-center relative"
                        style={{ height: `${BAR_AREA_H}px` }}
                      >
                        <div
                          className="w-full max-w-[40px] rounded-t-md bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-500 shadow-[0_0_8px_rgba(52,211,153,0.2)] relative"
                          style={{ height: `${Math.max(winH, wins > 0 ? 4 : 0)}px` }}
                        >
                          {wins > 0 && (
                            <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[10px] font-cinzel font-bold text-emerald-300 tabular-nums">
                              {wins}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Zero line — always at same vertical position */}
                      <div className="w-full h-0.5 bg-gold-500/40" />

                      {/* Losses area — fixed height, bar grows from top */}
                      <div
                        className="w-full flex items-start justify-center relative"
                        style={{ height: `${BAR_AREA_H}px` }}
                      >
                        <div
                          className="w-full max-w-[40px] rounded-b-md bg-gradient-to-b from-red-500 to-red-700 transition-all duration-500 shadow-[0_0_8px_rgba(239,68,68,0.2)] relative"
                          style={{ height: `${Math.max(lossH, losses > 0 ? 4 : 0)}px` }}
                        >
                          {losses > 0 && (
                            <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 text-[10px] font-cinzel font-bold text-red-400 tabular-nums">
                              {losses}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Flag */}
                      <img
                        src={`/flags/${civ.id}.png`}
                        alt={civ.name}
                        className="w-8 h-8 sm:w-9 sm:h-9 object-contain mt-2 drop-shadow"
                        loading="lazy"
                      />

                      {/* Civ name — horizontal, wraps */}
                      <div className="w-full h-9 mt-1.5 flex items-start justify-center">
                        <span
                          className="text-[9px] sm:text-[10px] text-gold-200/70 text-center leading-tight break-words"
                          title={civ.name}
                        >
                          {civ.name}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="h-1 bg-gradient-to-r from-gold-700 via-gold-400 to-gold-700" />
        </div>
      )}

      {/* Detailed table */}
      <div className="overflow-x-auto rounded-xl border border-gold-700/30 bg-casino-900/40">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gold-500/70 text-[10px] uppercase tracking-wider border-b border-gold-700/30 bg-casino-800/60">
              <th className="text-left py-3 px-3">Civilizácia</th>
              <th className="text-center py-3 px-3">Zápasov</th>
              <th className="text-center py-3 px-3">Výhry</th>
              <th className="text-center py-3 px-3">Prehry</th>
              <th className="text-center py-3 px-3">Win %</th>
              <th className="text-center py-3 px-3">Body</th>
            </tr>
          </thead>
          <tbody>
            {sortedByWins.map(({ civ, matches, wins, losses, winRate, points }) => (
              <tr
                key={civ.id}
                className="border-b border-gold-700/20 hover:bg-casino-800/40 transition-colors"
              >
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-2">
                    <img
                      src={`/flags/${civ.id}.png`}
                      alt={civ.name}
                      className="w-5 h-5 object-contain shrink-0"
                      loading="lazy"
                    />
                    <span className="text-gold-100">{civ.name}</span>
                  </div>
                </td>
                <td className="py-2.5 px-3 text-center font-cinzel font-bold text-gold-400">
                  {matches}
                </td>
                <td className="py-2.5 px-3 text-center font-cinzel font-bold text-green-400">
                  {wins}
                </td>
                <td className="py-2.5 px-3 text-center font-cinzel font-bold text-red-400">
                  {losses}
                </td>
                <td className="py-2.5 px-3 text-center font-cinzel font-bold text-gold-300">
                  {winRate}%
                </td>
                <td
                  className={`py-2.5 px-3 text-center font-cinzel font-bold ${
                    points > 0 ? 'text-green-400' : points < 0 ? 'text-red-400' : 'text-gold-400'
                  }`}
                >
                  {points > 0 ? `+${points}` : points}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
