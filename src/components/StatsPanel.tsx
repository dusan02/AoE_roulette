// ============================================================
// AoE IV Roulette – Statistics Dashboard Panel
// Composes summary, form, charts, sessions, maps & history
// ============================================================

import { useRouletteStore } from '../store/useRouletteStore';
import { RecentFormBar } from './RecentFormBar';
import { WinHistoryChart } from './WinHistoryChart';
import { ScoreDiffChart } from './ScoreDiffChart';
import { SessionStatsCard } from './SessionStatsCard';
import { MapTypeBreakdown } from './MapTypeBreakdown';
import { MapStatsChart } from './MapStatsChart';
import { MatchHistorySection } from './MatchHistorySection';

export function StatsPanel() {
  const { matchHistory, player1Name, player2Name } = useRouletteStore();

  const p1Wins = matchHistory.filter((m) => m.winner === 'player1').length;
  const p2Wins = matchHistory.length - p1Wins;
  const total = matchHistory.length;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 px-4 sm:px-6 py-8">
      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-gold-700/40 bg-casino-800/60 p-4 text-center">
          <div className="text-[10px] uppercase tracking-[0.2em] text-gold-500/70 mb-1">
            {player1Name}
          </div>
          <div className="text-3xl font-cinzel font-black text-gold-300">{p1Wins}</div>
          <div className="text-[10px] text-gold-500/50 mt-1">výhier</div>
        </div>
        <div className="rounded-xl border border-gold-700/40 bg-casino-800/60 p-4 text-center">
          <div className="text-[10px] uppercase tracking-[0.2em] text-gold-500/70 mb-1">Spolu</div>
          <div className="text-3xl font-cinzel font-black text-gold-100">{total}</div>
          <div className="text-[10px] text-gold-500/50 mt-1">zápasov</div>
        </div>
        <div className="rounded-xl border border-gold-700/40 bg-casino-800/60 p-4 text-center">
          <div className="text-[10px] uppercase tracking-[0.2em] text-gold-500/70 mb-1">
            {player2Name}
          </div>
          <div className="text-3xl font-cinzel font-black text-gold-300">{p2Wins}</div>
          <div className="text-[10px] text-gold-500/50 mt-1">výhier</div>
        </div>
      </div>

      {/* Win rate bar */}
      {total > 0 && (
        <div className="space-y-1">
          <div className="flex h-6 rounded-full overflow-hidden border border-gold-700/40">
            <div
              className="flex items-center justify-center text-xs font-bold text-white bg-blue-500"
              style={{ width: `${(p1Wins / total) * 100}%` }}
            >
              {p1Wins > 0 ? `${Math.round((p1Wins / total) * 100)}%` : ''}
            </div>
            <div
              className="flex items-center justify-center text-xs font-bold text-white bg-red-500"
              style={{ width: `${(p2Wins / total) * 100}%` }}
            >
              {p2Wins > 0 ? `${Math.round((p2Wins / total) * 100)}%` : ''}
            </div>
          </div>
        </div>
      )}

      {/* Recent form (last 10 games) + active live streak */}
      {total > 0 && (
        <RecentFormBar
          matches={matchHistory}
          player1Name={player1Name}
          player2Name={player2Name}
        />
      )}

      {/* Win history chart — cumulative wins over time */}
      {total > 0 && (
        <WinHistoryChart
          matches={matchHistory}
          player1Name={player1Name}
          player2Name={player2Name}
        />
      )}

      {/* Score differential chart — Player 1 − Player 2 around zero */}
      {total > 1 && (
        <ScoreDiffChart
          matches={matchHistory}
          player1Name={player1Name}
          player2Name={player2Name}
        />
      )}

      {/* Gaming sessions — daily evening balance */}
      {total > 0 && (
        <SessionStatsCard
          matches={matchHistory}
          player1Name={player1Name}
          player2Name={player2Name}
        />
      )}

      {/* Map type breakdown — Land / Hybrid / Water */}
      {total > 0 && (
        <MapTypeBreakdown
          matches={matchHistory}
          player1Name={player1Name}
          player2Name={player2Name}
        />
      )}

      {/* Map stats — how many times each map was played */}
      {total > 0 && (
        <MapStatsChart
          matches={matchHistory}
          player1Name={player1Name}
          player2Name={player2Name}
        />
      )}

      {/* Match history — filters + monthly collapsible bars + inline editor */}
      <MatchHistorySection />
    </div>
  );
}
