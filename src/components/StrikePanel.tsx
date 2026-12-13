// ============================================================
// AoE IV Roulette – Win Streaks ("Strike") Panel
// Displays all 3+ consecutive win streaks with winning civs
// ============================================================

import { useMemo } from 'react';
import { useRouletteStore } from '../store/useRouletteStore';
import CIVS from '../data/civilizations';

const civById = (id: string) => CIVS.find((c) => c.id === id);

interface WinStreak {
  player: 'player1' | 'player2';
  civIds: string[];
}

export function StrikePanel() {
  const { matchHistory, player1Name, player2Name } = useRouletteStore();

  // Find win streaks of 3+ consecutive wins (chronological order)
  const winStreaks = useMemo(() => {
    const chronological = [...matchHistory].reverse();
    const streaks: WinStreak[] = [];
    let current: { player: 'player1' | 'player2' | null; civIds: string[] } = {
      player: null,
      civIds: [],
    };

    for (const m of chronological) {
      const winCiv = m.winner === 'player1' ? m.player1CivId : m.player2CivId;
      if (m.winner === current.player) {
        current.civIds.push(winCiv);
      } else {
        if (current.player && current.civIds.length >= 3) {
          streaks.push({ player: current.player, civIds: [...current.civIds] });
        }
        current = { player: m.winner, civIds: [winCiv] };
      }
    }
    if (current.player && current.civIds.length >= 3) {
      streaks.push({ player: current.player, civIds: [...current.civIds] });
    }
    return streaks;
  }, [matchHistory]);

  const p1Best = winStreaks
    .filter((s) => s.player === 'player1')
    .reduce((max, s) => Math.max(max, s.civIds.length), 0);
  const p2Best = winStreaks
    .filter((s) => s.player === 'player2')
    .reduce((max, s) => Math.max(max, s.civIds.length), 0);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-cinzel font-black text-gold-300 tracking-wider">
          🔥 Strike
        </h2>
        <p className="text-[10px] text-gold-500/60 tracking-widest uppercase mt-1">
          Víťazné série (3+ výhry po sebe)
        </p>
      </div>

      {/* Summary cards */}
      {winStreaks.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-xl border border-blue-500/30 bg-casino-800/60 p-4 text-center">
            <div className="text-[10px] uppercase tracking-[0.2em] text-blue-300/80 mb-1">
              {player1Name}
            </div>
            <div className="text-3xl font-cinzel font-black text-blue-300">
              {p1Best > 0 ? `${p1Best}W` : '—'}
            </div>
            <div className="text-[10px] text-gold-500/50 mt-1">najdlhšia séria</div>
          </div>
          <div className="rounded-xl border border-gold-700/40 bg-casino-800/60 p-4 text-center">
            <div className="text-[10px] uppercase tracking-[0.2em] text-gold-500/70 mb-1">
              Spolu sérií
            </div>
            <div className="text-3xl font-cinzel font-black text-gold-100">
              {winStreaks.length}
            </div>
            <div className="text-[10px] text-gold-500/50 mt-1">3+ výhier v rade</div>
          </div>
          <div className="rounded-xl border border-red-500/30 bg-casino-800/60 p-4 text-center">
            <div className="text-[10px] uppercase tracking-[0.2em] text-red-300/80 mb-1">
              {player2Name}
            </div>
            <div className="text-3xl font-cinzel font-black text-red-300">
              {p2Best > 0 ? `${p2Best}W` : '—'}
            </div>
            <div className="text-[10px] text-gold-500/50 mt-1">najdlhšia séria</div>
          </div>
        </div>
      )}

      {/* Streak cards */}
      {winStreaks.length === 0 ? (
        <div className="text-center text-gold-500/50 py-12 text-sm">
          Zatiaľ žiadne víťazné série (3+ výhry po sebe).
        </div>
      ) : (
        <div className="space-y-2">
          {winStreaks.map((streak, idx) => {
            const isP1 = streak.player === 'player1';
            const name = isP1 ? player1Name : player2Name;
            const colorClass = isP1 ? 'text-blue-300' : 'text-red-300';
            const borderClass = isP1 ? 'border-blue-500/30' : 'border-red-500/30';
            return (
              <div
                key={idx}
                className={`rounded-xl border ${borderClass} bg-casino-900/40 px-4 py-3`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-cinzel font-bold text-gold-300">🔥</span>
                  <span className={`text-sm font-cinzel font-bold ${colorClass}`}>{name}</span>
                  <span className="text-xs text-gold-500/60">
                    {streak.civIds.length}W streak
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {streak.civIds.map((civId, i) => {
                    const civ = civById(civId);
                    return (
                      <div key={i} className="flex items-center gap-1.5">
                        {i > 0 && <span className="text-gold-500/40 text-xs">→</span>}
                        <div className="flex items-center gap-1.5 rounded-lg bg-casino-800/60 px-2 py-1">
                          <img
                            src={`/flags/${civId}.png`}
                            alt={civ?.name ?? civId}
                            className="w-5 h-5 object-contain"
                            loading="lazy"
                          />
                          <span className="text-[10px] text-gold-200/80 whitespace-nowrap">
                            {civ?.name ?? civId}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
