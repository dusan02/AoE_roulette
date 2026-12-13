// ============================================================
// Sleep Score – Panel
// Weekly competition between Dušan and Michal.
// Current week entry + running totals + history + overall stats.
// ============================================================

import { useEffect, useMemo, useState } from 'react';
import { useSleepScoreStore } from '../store/useSleepScoreStore';
import type { SleepPlayer, SleepScore } from '../types';
import {
  DAY_NAMES,
  DAY_NAMES_SHORT,
  getCurrentWeekStart,
  toISODate,
  fromISODate,
  getDayOfWeekIndex,
  buildSleepScoreId,
  formatWeekRange,
  getWeekDates,
} from '../utils/week';

// ── Constants ───────────────────────────────────────────────────

const PLAYERS: { key: SleepPlayer; name: string; color: string }[] = [
  { key: 'dusan', name: 'Dušan', color: 'text-blue-300' },
  { key: 'michal', name: 'Michal', color: 'text-red-300' },
];

const MIN_SCORE = 0;
const MAX_SCORE = 100;

// ── Helpers ─────────────────────────────────────────────────────

/** Sum of entered scores for a player in a given week. */
function weekTotal(scores: SleepScore[], weekStart: string, player: SleepPlayer): number {
  return scores
    .filter((s) => s.weekStartDate === weekStart && s.player === player)
    .reduce((sum, s) => sum + s.score, 0);
}

/** Count of entered scores for a player in a given week. */
function weekCount(scores: SleepScore[], weekStart: string, player: SleepPlayer): number {
  return scores.filter((s) => s.weekStartDate === weekStart && s.player === player).length;
}

/** Is the week complete? (all 14 scores entered) */
function isWeekComplete(scores: SleepScore[], weekStart: string): boolean {
  return weekCount(scores, weekStart, 'dusan') === 7 && weekCount(scores, weekStart, 'michal') === 7;
}

/** Returns the score for a player on a specific day, or undefined. */
function getScore(
  scores: SleepScore[],
  weekStart: string,
  dayOfWeek: number,
  player: SleepPlayer
): SleepScore | undefined {
  return scores.find(
    (s) => s.weekStartDate === weekStart && s.dayOfWeek === dayOfWeek && s.player === player
  );
}

/** All distinct week start dates that have at least one score, sorted desc. */
function distinctWeeks(scores: SleepScore[]): string[] {
  const set = new Set(scores.map((s) => s.weekStartDate));
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

/** Validate a raw input string as a sleep score (integer 0–100). */
function validateScoreInput(raw: string): number | string {
  const trimmed = raw.trim();
  if (trimmed === '') return 'Zadaj skóre.';
  if (!/^\d+$/.test(trimmed)) return 'Skóre musí byť celé číslo.';
  const n = Number(trimmed);
  if (!Number.isInteger(n)) return 'Skóre nesmie mať desatinné miesta.';
  if (n < MIN_SCORE) return `Skóre musí byť aspoň ${MIN_SCORE}.`;
  if (n > MAX_SCORE) return `Skóre môže byť najviac ${MAX_SCORE}.`;
  return n;
}

// ── Main component ──────────────────────────────────────────────

export function SleepScorePanel() {
  const { scores, loading, syncError, loadScores, saveScore, updateScore, deleteScore, savingIds, rowErrors, clearRowError } =
    useSleepScoreStore();

  const [viewWeekStart, setViewWeekStart] = useState<string>(() => toISODate(getCurrentWeekStart()));
  const [historyOpenWeek, setHistoryOpenWeek] = useState<string | null>(null);

  // Load scores on mount
  useEffect(() => {
    loadScores();
  }, [loadScores]);

  const viewMonday = fromISODate(viewWeekStart);
  const today = new Date();
  const todayWeekStart = toISODate(getCurrentWeekStart());
  const todayDayIdx = getDayOfWeekIndex(today);
  const weekDates = getWeekDates(viewMonday);

  const dusanTotal = weekTotal(scores, viewWeekStart, 'dusan');
  const michalTotal = weekTotal(scores, viewWeekStart, 'michal');
  const dusanCount = weekCount(scores, viewWeekStart, 'dusan');
  const michalCount = weekCount(scores, viewWeekStart, 'michal');
  const isCurrentWeek = viewWeekStart === todayWeekStart;

  const allEntered = dusanCount === 7 && michalCount === 7;

  // ── Week navigation ──
  const goPrevWeek = () => {
    const prev = new Date(viewMonday);
    prev.setDate(prev.getDate() - 7);
    setViewWeekStart(toISODate(prev));
  };

  const goNextWeek = () => {
    const next = new Date(viewMonday);
    next.setDate(next.getDate() + 7);
    // Don't allow navigating past the current week
    if (toISODate(next) > todayWeekStart) return;
    setViewWeekStart(toISODate(next));
  };

  // ── History weeks (all weeks with scores, newest first) ──
  const allHistoryWeeks = useMemo(() => distinctWeeks(scores), [scores]);

  // ── Overall stats ──
  const stats = useMemo(() => {
    let dusanWins = 0;
    let michalWins = 0;
    let draws = 0;

    const completedWeeks = allHistoryWeeks.filter((w) => isWeekComplete(scores, w));

    for (const w of completedWeeks) {
      const d = weekTotal(scores, w, 'dusan');
      const m = weekTotal(scores, w, 'michal');
      if (d > m) dusanWins++;
      else if (m > d) michalWins++;
      else draws++;
    }

    // Average score per player (all-time)
    const dusanScores = scores.filter((s) => s.player === 'dusan');
    const michalScores = scores.filter((s) => s.player === 'michal');
    const dusanAvg = dusanScores.length > 0
      ? Math.round(dusanScores.reduce((sum, s) => sum + s.score, 0) / dusanScores.length)
      : 0;
    const michalAvg = michalScores.length > 0
      ? Math.round(michalScores.reduce((sum, s) => sum + s.score, 0) / michalScores.length)
      : 0;

    // Win streak (from completed weeks, oldest → newest)
    // allHistoryWeeks is newest-first, so reverse to get chronological order
    let streakPlayer: 'dusan' | 'michal' | null = null;
    let streakCount = 0;
    for (const w of [...completedWeeks].reverse()) {
      const d = weekTotal(scores, w, 'dusan');
      const m = weekTotal(scores, w, 'michal');
      const winner = d > m ? 'dusan' : m > d ? 'michal' : null;
      if (winner === null) break; // draw breaks streak
      if (streakPlayer === null) {
        streakPlayer = winner;
        streakCount = 1;
      } else if (winner === streakPlayer) {
        streakCount++;
      } else {
        break;
      }
    }

    return {
      totalWeeks: completedWeeks.length,
      dusanWins,
      michalWins,
      draws,
      dusanAvg,
      michalAvg,
      streakPlayer,
      streakCount,
    };
  }, [allHistoryWeeks, scores]);

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 px-4 sm:px-6 py-8">
      {/* ── Header ── */}
      <div className="text-center">
        <h2 className="text-2xl font-cinzel font-black text-gold-300 tracking-wider">
          💤 Sleep Score
        </h2>
        <p className="text-[10px] text-gold-500/60 tracking-widest uppercase mt-1">
          Weekly competition · Dušan vs Michal
        </p>
      </div>

      {syncError && (
        <div className="rounded-lg border border-red-500/40 bg-red-900/20 px-4 py-2.5 text-xs text-red-300">
          ⚠ {syncError}
        </div>
      )}

      {/* ── Overall stats ── */}
      {stats.totalWeeks > 0 && (
        <>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="Completed weeks" value={stats.totalWeeks} icon="📅" />
          <StatCard label="🏆 Dušan wins" value={stats.dusanWins} valueClass="text-blue-300" />
          <StatCard label="🏆 Michal wins" value={stats.michalWins} valueClass="text-red-300" />
          <StatCard label="🤝 Draws" value={stats.draws} />
        </div>

        {/* Win streak banner */}
        {stats.streakCount > 0 && stats.streakPlayer && (
          <div className="text-center text-sm font-cinzel py-1">
            <span className="text-gold-300/80">🔥 </span>
            <span className={stats.streakPlayer === 'dusan' ? 'text-blue-300 font-bold' : 'text-red-300 font-bold'}>
              {stats.streakPlayer === 'dusan' ? 'Dušan' : 'Michal'}
            </span>
            <span className="text-gold-300/80"> win streak: </span>
            <span className="font-bold text-gold-200">{stats.streakCount}W</span>
          </div>
        )}
        </>
      )}

      {/* ── Current week view ── */}
      <div className="rounded-2xl border border-gold-600/40 bg-gradient-to-b from-casino-800/80 to-casino-900/80 shadow-[0_0_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(200,168,75,0.2)] overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-gold-700 via-gold-400 to-gold-700" />

        {/* Week navigation */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-gold-700/30">
          <button
            onClick={goPrevWeek}
            className="px-3 py-2 rounded-lg text-xs font-bold bg-casino-700 text-gold-300 hover:bg-casino-600 transition-colors"
            aria-label="Previous week"
          >
            ←
          </button>
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-[0.2em] text-gold-500/70">
              {isCurrentWeek ? 'Current week' : 'Week'}
            </div>
            <div className="font-cinzel font-bold text-gold-200 text-sm sm:text-base">
              {formatWeekRange(viewMonday)}
            </div>
          </div>
          <button
            onClick={goNextWeek}
            disabled={isCurrentWeek}
            className="px-3 py-2 rounded-lg text-xs font-bold bg-casino-700 text-gold-300 hover:bg-casino-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="Next week"
          >
            →
          </button>
        </div>

        {/* Totals + winner banner */}
        <div className="px-4 sm:px-6 py-5 border-b border-gold-700/30 bg-casino-950/40">
          <div className="flex items-end justify-center gap-4 sm:gap-8 mb-4">
            {/* Dušan side */}
            <div className="text-right">
              <div className="text-sm font-cinzel font-bold text-blue-300">Dušan</div>
              <div className="text-3xl sm:text-4xl font-cinzel font-black tabular-nums text-blue-300 leading-tight">
                {dusanTotal}
              </div>
              <div className="text-[10px] text-gold-500/50 mt-0.5">
                {dusanCount}/7{stats.dusanAvg > 0 && <span className="text-blue-400/50"> · avg {stats.dusanAvg}</span>}
              </div>
            </div>

            {/* Bar chart (purely visual, no numbers) */}
            <WeekBarChart dusanTotal={dusanTotal} michalTotal={michalTotal} />

            {/* Michal side */}
            <div className="text-left">
              <div className="text-sm font-cinzel font-bold text-red-300">Michal</div>
              <div className="text-3xl sm:text-4xl font-cinzel font-black tabular-nums text-red-300 leading-tight">
                {michalTotal}
              </div>
              <div className="text-[10px] text-gold-500/50 mt-0.5">
                {michalCount}/7{stats.michalAvg > 0 && <span className="text-red-400/50"> · avg {stats.michalAvg}</span>}
              </div>
            </div>
          </div>
          <WinnerBanner
            dusanTotal={dusanTotal}
            michalTotal={michalTotal}
            allEntered={allEntered}
          />
        </div>

        {/* ── Week charts ── */}
        {(dusanTotal > 0 || michalTotal > 0) && (
          <div className="px-4 sm:px-6 py-4 border-b border-gold-700/30 space-y-4">
            {/* Cumulative trend line chart — day by day */}
            <CumulativeTrendChart
              scores={scores}
              weekStart={viewWeekStart}
              isCurrentWeek={isCurrentWeek}
              todayDayIdx={todayDayIdx}
            />
          </div>
        )}

        {/* Daily entries */}
        <div className="px-4 sm:px-6 py-4 space-y-2">
          {loading ? (
            <div className="text-center text-gold-500/60 text-sm py-8 animate-pulse">
              Načítava sa…
            </div>
          ) : (
            weekDates.map((date, dayIdx) => (
              <DayRow
                key={dayIdx}
                dayIdx={dayIdx}
                date={date}
                weekStart={viewWeekStart}
                isToday={isCurrentWeek && dayIdx === todayDayIdx}
                scores={scores}
                onSave={saveScore}
                onUpdate={updateScore}
                onDelete={deleteScore}
                savingIds={savingIds}
                rowErrors={rowErrors}
                clearRowError={clearRowError}
              />
            ))
          )}
        </div>

        <div className="h-1 bg-gradient-to-r from-gold-700 via-gold-400 to-gold-700" />
      </div>

      {/* ── Refresh button ── */}
      <div className="flex justify-center">
        <button
          onClick={() => loadScores()}
          disabled={loading}
          className="text-xs font-semibold uppercase tracking-wider text-gold-400 hover:text-gold-200 disabled:opacity-50"
        >
          {loading ? '↻ Načítava…' : '↻ Obnoviť dáta'}
        </button>
      </div>

      {/* ── History ── */}
      {allHistoryWeeks.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-cinzel font-bold text-gold-300 border-b border-gold-700/30 pb-2">
            📊 History
          </h3>
          <div className="rounded-xl border border-gold-700/30 bg-casino-900/40 overflow-hidden">
            {allHistoryWeeks.map((w) => {
              const monday = fromISODate(w);
              const d = weekTotal(scores, w, 'dusan');
              const m = weekTotal(scores, w, 'michal');
              const wDiff = d - m;
              const isOpen = historyOpenWeek === w;
              const complete = isWeekComplete(scores, w);
              let result: { icon: string; label: string; class: string };
              if (!complete) result = { icon: '⏳', label: 'Neúplný', class: 'text-amber-400/70' };
              else if (d > m) result = { icon: '🏆', label: 'Dušan', class: 'text-blue-300' };
              else if (m > d) result = { icon: '🏆', label: 'Michal', class: 'text-red-300' };
              else result = { icon: '🤝', label: 'Draw', class: 'text-gold-300' };

              return (
                <div key={w} className={`border-b border-gold-700/20 last:border-b-0 ${!complete ? 'opacity-60' : ''}`}>
                  <button
                    onClick={() => setHistoryOpenWeek(isOpen ? null : w)}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-casino-800/40 transition-colors text-left"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-cinzel font-bold text-gold-200 truncate">
                        {formatWeekRange(monday)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:gap-5 text-sm">
                      <span className="font-cinzel font-bold text-blue-300 tabular-nums">{d}</span>
                      <span className="text-gold-500/40">:</span>
                      <span className="font-cinzel font-bold text-red-300 tabular-nums">{m}</span>
                      {complete && (
                        <span className="text-xs font-bold tabular-nums w-10 text-right hidden sm:inline"
                          style={{ color: wDiff > 0 ? '#93c5fd' : wDiff < 0 ? '#fca5a5' : '#f5d97a' }}>
                          {wDiff > 0 ? `+${wDiff}` : wDiff === 0 ? '0' : wDiff}
                        </span>
                      )}
                      <span className={`text-xs font-bold ${result.class} min-w-[70px] text-right`}>
                        {result.icon} {result.label}
                      </span>
                      <span className="text-gold-500/50 text-xs">{isOpen ? '▲' : '▼'}</span>
                    </div>
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 bg-casino-950/40">
                      <HistoryWeekDetail weekStart={w} scores={scores} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {allHistoryWeeks.length === 0 && !loading && scores.length > 0 && (
        <div className="text-center text-gold-500/50 py-6 text-sm">
          Žiadne sleep scores v histórii.
        </div>
      )}

      {scores.length === 0 && !loading && (
        <div className="text-center text-gold-500/50 py-6 text-sm">
          Zatiaľ žiadne sleep scores. Začni zadaním dnešného skóre vyššie.
        </div>
      )}
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────

function StatCard({
  label,
  value,
  icon,
  valueClass = 'text-gold-300',
}: {
  label: string;
  value: number;
  icon?: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-xl border border-gold-700/40 bg-casino-800/60 p-3 text-center">
      <div className="text-[9px] uppercase tracking-[0.15em] text-gold-500/70 mb-1">
        {icon ? `${icon} ` : ''}{label}
      </div>
      <div className={`text-2xl font-cinzel font-black tabular-nums ${valueClass}`}>{value}</div>
    </div>
  );
}

function WeekBarChart({ dusanTotal, michalTotal }: { dusanTotal: number; michalTotal: number }) {
  const maxVal = Math.max(dusanTotal, michalTotal, 1);
  const barH = 70; // px, max bar height

  return (
    <div className="flex items-end gap-2.5 sm:gap-4 h-[80px]">
      <div
        className="w-9 sm:w-12 rounded-t-md bg-blue-500 transition-all duration-500 shadow-[0_0_10px_rgba(59,130,246,0.3)]"
        style={{ height: `${(dusanTotal / maxVal) * barH}px` }}
      />
      <div
        className="w-9 sm:w-12 rounded-t-md bg-red-500 transition-all duration-500 shadow-[0_0_10px_rgba(239,68,68,0.3)]"
        style={{ height: `${(michalTotal / maxVal) * barH}px` }}
      />
    </div>
  );
}

function WinnerBanner({
  dusanTotal,
  michalTotal,
  allEntered,
}: {
  dusanTotal: number;
  michalTotal: number;
  allEntered: boolean;
}) {
  const diff = Math.abs(dusanTotal - michalTotal);

  if (!allEntered) {
    if (dusanTotal === michalTotal) {
      return (
        <div className="text-center text-sm font-cinzel text-gold-300/80 py-1">
          {dusanTotal === 0 ? 'Zatiaľ žiadne skóre' : '🤝 Remiza zatiaľ'}
        </div>
      );
    }
    const leader = dusanTotal > michalTotal ? 'Dušan' : 'Michal';
    const leaderClass = dusanTotal > michalTotal ? 'text-blue-300' : 'text-red-300';
    return (
      <div className="text-center text-sm font-cinzel py-1">
        <span className={leaderClass}>{leader}</span>
        <span className="text-gold-300/80"> leads by </span>
        <span className="font-bold text-gold-200">{diff}</span>
        <span className="text-gold-300/80"> pts</span>
      </div>
    );
  }

  // Week complete
  if (diff === 0) {
    return (
      <div className="text-center text-lg font-cinzel font-bold text-gold-300 py-1">
        🤝 Draw!
      </div>
    );
  }
  const winner = dusanTotal > michalTotal ? 'Dušan' : 'Michal';
  const winnerClass = dusanTotal > michalTotal ? 'text-blue-300' : 'text-red-300';
  return (
    <div className="text-center text-lg font-cinzel font-bold py-1">
      <span className="text-gold-300">🏆 </span>
      <span className={winnerClass}>{winner}</span>
      <span className="text-gold-300"> wins by </span>
      <span className="text-gold-200">{diff}</span>
      <span className="text-gold-300"> pts</span>
    </div>
  );
}

function DayRow({
  dayIdx,
  date,
  weekStart,
  isToday,
  scores,
  onSave,
  onUpdate,
  onDelete,
  savingIds,
  rowErrors,
  clearRowError,
}: {
  dayIdx: number;
  date: Date;
  weekStart: string;
  isToday: boolean;
  scores: SleepScore[];
  onSave: (weekStart: string, dayOfWeek: number, player: SleepPlayer, score: number) => Promise<boolean>;
  onUpdate: (id: string, score: number) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  savingIds: Record<string, boolean>;
  rowErrors: Record<string, string>;
  clearRowError: (id: string) => void;
}) {
  const dayName = DAY_NAMES[dayIdx];
  const dateLabel = `${date.getDate()}.${date.getMonth() + 1}.`;
  const dScore = getScore(scores, weekStart, dayIdx, 'dusan');
  const mScore = getScore(scores, weekStart, dayIdx, 'michal');
  const todayMissing = isToday && (!dScore || !mScore);

  return (
    <div
      className={`rounded-xl border p-3 transition-colors ${
        isToday
          ? 'border-gold-400/60 bg-gold-900/20 shadow-[0_0_15px_rgba(200,168,75,0.15)]'
          : 'border-gold-700/20 bg-casino-900/40'
      }`}
    >
      {/* Day header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={`font-cinzel font-bold text-sm ${isToday ? 'text-gold-300' : 'text-gold-200/80'}`}>
            {dayName}
          </span>
          <span className="text-[10px] text-gold-500/50">{dateLabel}</span>
          {isToday && (
            <span className="text-[9px] uppercase tracking-wider font-bold text-gold-400 bg-gold-500/10 px-1.5 py-0.5 rounded">
              Today
            </span>
          )}
          {todayMissing && (
            <span className="text-[9px] uppercase tracking-wider font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded animate-pulse">
              ⏰ Zadaj skóre
            </span>
          )}
        </div>
      </div>

      {/* Player inputs */}
      <div className="grid grid-cols-2 gap-2">
        {PLAYERS.map((p) => (
          <PlayerInput
            key={p.key}
            player={p}
            weekStart={weekStart}
            dayOfWeek={dayIdx}
            savedScore={getScore(scores, weekStart, dayIdx, p.key)}
            onSave={onSave}
            onUpdate={onUpdate}
            onDelete={onDelete}
            savingIds={savingIds}
            rowErrors={rowErrors}
            clearRowError={clearRowError}
          />
        ))}
      </div>
    </div>
  );
}

function PlayerInput({
  player,
  weekStart,
  dayOfWeek,
  savedScore,
  onSave,
  onUpdate,
  onDelete,
  savingIds,
  rowErrors,
  clearRowError,
}: {
  player: { key: SleepPlayer; name: string; color: string };
  weekStart: string;
  dayOfWeek: number;
  savedScore: SleepScore | undefined;
  onSave: (weekStart: string, dayOfWeek: number, player: SleepPlayer, score: number) => Promise<boolean>;
  onUpdate: (id: string, score: number) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  savingIds: Record<string, boolean>;
  rowErrors: Record<string, string>;
  clearRowError: (id: string) => void;
}) {
  const [input, setInput] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const id = buildSleepScoreId(weekStart, player.key, dayOfWeek);
  const isSaving = savingIds[id];
  const apiError = rowErrors[id];

  // Reset state when saved score appears or changes
  useEffect(() => {
    if (savedScore) {
      setInput('');
      setLocalError(null);
      setIsEditing(false);
    }
  }, [savedScore]);

  const handleSave = async () => {
    const result = validateScoreInput(input);
    if (typeof result === 'string') {
      setLocalError(result);
      return;
    }
    setLocalError(null);
    const ok = await onSave(weekStart, dayOfWeek, player.key, result);
    if (ok) {
      setInput('');
    }
  };

  const handleUpdate = async () => {
    if (!savedScore) return;
    const result = validateScoreInput(input);
    if (typeof result === 'string') {
      setLocalError(result);
      return;
    }
    setLocalError(null);
    const ok = await onUpdate(savedScore.id, result);
    if (ok) {
      setInput('');
      setIsEditing(false);
    }
  };

  const startEdit = () => {
    if (!savedScore) return;
    setInput(String(savedScore.score));
    setIsEditing(true);
    setLocalError(null);
  };

  const handleDelete = async () => {
    if (!savedScore) return;
    if (!window.confirm(`Zmazať skóre ${savedScore.score} (${player.name}, ${DAY_NAMES[dayOfWeek]})?`)) return;
    const ok = await onDelete(savedScore.id);
    if (ok) {
      setInput('');
      setIsEditing(false);
      setLocalError(null);
    }
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setInput('');
    setLocalError(null);
    if (apiError) clearRowError(id);
  };

  // Already saved + editing → show input pre-filled with current value
  if (savedScore && isEditing) {
    const error = localError ?? apiError;
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5">
          <span className={`text-xs font-semibold ${player.color} hidden sm:inline min-w-[3rem]`}>
            {player.name}
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={MIN_SCORE}
            max={MAX_SCORE}
            step={1}
            value={input}
            disabled={isSaving}
            autoFocus
            onChange={(e) => {
              setInput(e.target.value);
              if (localError) setLocalError(null);
              if (apiError) clearRowError(id);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleUpdate();
              if (e.key === 'Escape') cancelEdit();
            }}
            className="flex-1 w-full min-w-0 bg-casino-900 border border-gold-400 rounded-lg px-2.5 py-2 text-sm text-gold-100 focus:border-gold-400 focus:outline-none disabled:opacity-50 tabular-nums"
          />
          <button
            onClick={handleUpdate}
            disabled={isSaving || input.trim() === ''}
            className="px-2.5 py-2 rounded-lg text-xs font-bold bg-gold-500 text-casino-950 hover:bg-gold-400 shadow-[0_0_10px_rgba(200,168,75,0.3)] transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {isSaving ? '…' : 'OK'}
          </button>
          <button
            onClick={handleDelete}
            disabled={isSaving}
            title="Zmazať skóre"
            aria-label="Zmazať skóre"
            className="px-2 py-2 rounded-lg text-xs font-bold bg-red-900/60 text-red-200 hover:bg-red-800/70 transition-all disabled:opacity-40"
          >
            🗑
          </button>
          <button
            onClick={cancelEdit}
            disabled={isSaving}
            className="px-2 py-2 rounded-lg text-xs font-bold bg-casino-700 text-gold-100 hover:bg-casino-600 transition-all disabled:opacity-40"
          >
            ✕
          </button>
        </div>
        {error && <span className="text-[10px] text-red-400 pl-1">{error}</span>}
      </div>
    );
  }

  // Already saved → show the saved score with edit button
  if (savedScore) {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between rounded-lg border border-gold-700/30 bg-casino-800/60 px-3 py-2">
          <span className={`text-xs font-semibold ${player.color}`}>{player.name}</span>
          <div className="flex items-center gap-2">
            <span className="font-cinzel font-black text-lg tabular-nums text-gold-200">
              {savedScore.score}
            </span>
            <button
              onClick={startEdit}
              disabled={isSaving}
              title="Opraviť alebo zmazať skóre"
              className="text-[10px] font-semibold uppercase tracking-wider text-gold-400 hover:text-gold-200 border border-gold-600/40 px-2 py-1 rounded hover:bg-white/5 transition-colors disabled:opacity-50"
            >
              ✎ Opraviť
            </button>
          </div>
        </div>
        {apiError ? (
          <span className="text-[10px] text-red-400 text-right pr-1">{apiError}</span>
        ) : (
          <span className="text-[9px] text-green-400/70 text-right pr-1">✓ saved</span>
        )}
      </div>
    );
  }

  // Not yet saved → show input
  const error = localError ?? apiError;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <span className={`text-xs font-semibold ${player.color} hidden sm:inline min-w-[3rem]`}>
          {player.name}
        </span>
        <input
          type="number"
          inputMode="numeric"
          min={MIN_SCORE}
          max={MAX_SCORE}
          step={1}
          placeholder={player.name}
          value={input}
          disabled={isSaving}
          onChange={(e) => {
            setInput(e.target.value);
            if (localError) setLocalError(null);
            if (apiError) clearRowError(id);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSave();
          }}
          className="flex-1 w-full min-w-0 bg-casino-900 border border-gold-600/60 rounded-lg px-2.5 py-2 text-sm text-gold-100 placeholder-gold-500/30 focus:border-gold-400 focus:outline-none disabled:opacity-50 tabular-nums"
        />
        <button
          onClick={handleSave}
          disabled={isSaving || input.trim() === ''}
          className="px-2.5 py-2 rounded-lg text-xs font-bold bg-gold-500 text-casino-950 hover:bg-gold-400 shadow-[0_0_10px_rgba(200,168,75,0.3)] transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
        >
          {isSaving ? '…' : 'Save'}
        </button>
      </div>
      {error && <span className="text-[10px] text-red-400 pl-1">{error}</span>}
    </div>
  );
}

function HistoryWeekDetail({ weekStart, scores }: { weekStart: string; scores: SleepScore[] }) {
  const monday = fromISODate(weekStart);
  const weekDates = getWeekDates(monday);

  return (
    <div className="rounded-lg border border-gold-700/20 bg-casino-900/40 overflow-hidden">
      {/* Header row */}
      <div className="grid grid-cols-3 gap-2 px-3 py-2 border-b border-gold-700/20 bg-casino-800/40 text-[10px] uppercase tracking-wider text-gold-500/60">
        <span>Day</span>
        <span className="text-center text-blue-300/80">Dušan</span>
        <span className="text-center text-red-300/80">Michal</span>
      </div>
      {weekDates.map((date, dayIdx) => {
        const d = getScore(scores, weekStart, dayIdx, 'dusan');
        const m = getScore(scores, weekStart, dayIdx, 'michal');
        return (
          <div
            key={dayIdx}
            className="grid grid-cols-3 gap-2 px-3 py-2 border-b border-gold-700/10 last:border-b-0 text-sm"
          >
            <span className="text-gold-200/80">
              {DAY_NAMES_SHORT[dayIdx]} {date.getDate()}.{date.getMonth() + 1}.
            </span>
            <span className="text-center font-cinzel font-bold tabular-nums text-blue-300">
              {d ? d.score : '—'}
            </span>
            <span className="text-center font-cinzel font-bold tabular-nums text-red-300">
              {m ? m.score : '—'}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ── Cumulative trend line chart (SVG, no dependencies) ──────────

function CumulativeTrendChart({
  scores,
  weekStart,
  isCurrentWeek,
  todayDayIdx,
}: {
  scores: SleepScore[];
  weekStart: string;
  isCurrentWeek: boolean;
  todayDayIdx: number;
}) {
  // Compute cumulative scores for each day (carry forward if no score)
  const data: { dusan: number; michal: number; dusanHas: boolean; michalHas: boolean }[] = [];
  let dSum = 0;
  let mSum = 0;
  let maxVal = 0;

  for (let i = 0; i < 7; i++) {
    const d = getScore(scores, weekStart, i, 'dusan');
    const m = getScore(scores, weekStart, i, 'michal');
    if (d) dSum += d.score;
    if (m) mSum += m.score;
    data.push({ dusan: dSum, michal: mSum, dusanHas: !!d, michalHas: !!m });
    maxVal = Math.max(maxVal, dSum, mSum);
  }

  if (maxVal === 0) return null;

  // SVG layout
  const W = 700;
  const H = 170;
  const pad = { top: 15, right: 20, bottom: 30, left: 45 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  // Y-axis: round up to nearest 50 for clean grid
  const yMax = Math.max(50, Math.ceil(maxVal / 50) * 50);

  const xForDay = (day: number) => pad.left + (day / 6) * plotW;
  const yForVal = (val: number) => pad.top + plotH - (val / yMax) * plotH;

  // Build line paths
  const dusanPts = data.map((d, i) => `${xForDay(i)},${yForVal(d.dusan)}`).join(' ');
  const michalPts = data.map((d, i) => `${xForDay(i)},${yForVal(d.michal)}`).join(' ');

  // Build area paths (for subtle fill)
  const baseY = pad.top + plotH;
  const dusanArea = `M ${xForDay(0)},${baseY} L ${data.map((d, i) => `${xForDay(i)},${yForVal(d.dusan)}`).join(' L ')} L ${xForDay(6)},${baseY} Z`;
  const michalArea = `M ${xForDay(0)},${baseY} L ${data.map((d, i) => `${xForDay(i)},${yForVal(d.michal)}`).join(' L ')} L ${xForDay(6)},${baseY} Z`;

  // Build gap path between the two lines — fill with leader's color
  // Path goes along Dušan's line left→right, then Michal's line right→left
  const gapPath = data.map((d, i) => `${xForDay(i)},${yForVal(d.dusan)}`).join(' L ')
    + ' L '
    + data.slice().reverse().map((_, i) => {
      const idx = 6 - i;
      return `${xForDay(idx)},${yForVal(data[idx].michal)}`;
    }).join(' L ');
  const gapFill = `M ${gapPath} Z`;

  // Grid lines at 0, 25%, 50%, 75%, 100%
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((p) => ({
    y: pad.top + plotH - p * plotH,
    label: Math.round(p * yMax),
  }));

  return (
    <div className="space-y-1.5">
      <div className="text-[10px] uppercase tracking-[0.2em] text-gold-500/60">
        Cumulative trend · day by day
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxHeight: '190px' }}>
        {/* Grid lines + Y labels */}
        {gridLines.map((g, i) => (
          <g key={i}>
            <line
              x1={pad.left} y1={g.y} x2={W - pad.right} y2={g.y}
              stroke="rgba(200,168,75,0.08)" strokeWidth="1"
            />
            <text
              x={pad.left - 8} y={g.y + 4} textAnchor="end"
              fill="rgba(200,168,75,0.35)" fontSize="10" fontFamily="Inter"
            >
              {g.label}
            </text>
          </g>
        ))}

        {/* Current day vertical marker */}
        {isCurrentWeek && (
          <line
            x1={xForDay(todayDayIdx)} y1={pad.top}
            x2={xForDay(todayDayIdx)} y2={baseY}
            stroke="rgba(245,217,122,0.25)" strokeWidth="1" strokeDasharray="3,3"
          />
        )}

        {/* Gap fill between lines — leader's color */}
        {dSum > mSum ? (
          <path d={gapFill} fill="rgba(59,130,246,0.12)" />
        ) : mSum > dSum ? (
          <path d={gapFill} fill="rgba(239,68,68,0.12)" />
        ) : null}

        {/* Subtle individual areas */}
        <path d={dusanArea} fill="rgba(59,130,246,0.04)" />
        <path d={michalArea} fill="rgba(239,68,68,0.04)" />

        {/* Lines */}
        <polyline
          points={dusanPts} fill="none" stroke="#3b82f6" strokeWidth="2"
          strokeLinejoin="round" strokeLinecap="round"
        />
        <polyline
          points={michalPts} fill="none" stroke="#ef4444" strokeWidth="2"
          strokeLinejoin="round" strokeLinecap="round"
        />

        {/* Points (only where a score was actually entered) */}
        {data.map((d, i) => (
          <g key={i}>
            {d.dusanHas && (
              <circle cx={xForDay(i)} cy={yForVal(d.dusan)} r="3.5" fill="#3b82f6" stroke="#0a0a18" strokeWidth="1" />
            )}
            {d.michalHas && (
              <circle cx={xForDay(i)} cy={yForVal(d.michal)} r="3.5" fill="#ef4444" stroke="#0a0a18" strokeWidth="1" />
            )}
          </g>
        ))}

        {/* X-axis day labels */}
        {DAY_NAMES_SHORT.map((name, i) => (
          <text
            key={i}
            x={xForDay(i)} y={H - 8} textAnchor="middle"
            fill={isCurrentWeek && i === todayDayIdx ? '#f5d97a' : 'rgba(200,168,75,0.35)'}
            fontSize="10" fontFamily="Inter"
            fontWeight={isCurrentWeek && i === todayDayIdx ? 'bold' : 'normal'}
          >
            {name}
          </text>
        ))}
      </svg>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 text-[10px]">
        <span className="flex items-center gap-1.5 text-blue-300">
          <span className="inline-block w-3 h-0.5 bg-blue-500 rounded" />
          Dušan
        </span>
        <span className="flex items-center gap-1.5 text-red-300">
          <span className="inline-block w-3 h-0.5 bg-red-500 rounded" />
          Michal
        </span>
      </div>
    </div>
  );
}
