// ============================================================
// AoE IV Roulette – Match Statistics & Analytics Engine
// Pure helpers shared across Stats, Civs, Strike & Charts
// ============================================================

import CIVS from '../data/civilizations';
import MAPS from '../data/maps';
import type { Civilization, GameMap, MapType, MatchRecord } from '../types';

const CIV_MAP = new Map<string, Civilization>(CIVS.map((c) => [c.id, c]));
const MAP_MAP = new Map<string, GameMap>(MAPS.map((m) => [m.id, m]));

export const civById = (id: string): Civilization | undefined => CIV_MAP.get(id);
export const mapById = (id: string): GameMap | undefined => MAP_MAP.get(id);

export const SORTED_CIVS = [...CIVS].sort((a, b) => a.name.localeCompare(b.name));
export const SORTED_MAPS = [...MAPS].sort((a, b) => a.name.localeCompare(b.name));

const SK_MONTHS = [
  'Január',
  'Február',
  'Marec',
  'Apríl',
  'Máj',
  'Jún',
  'Júl',
  'August',
  'September',
  'Október',
  'November',
  'December',
];

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${d.getFullYear()}`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()}.${d.getMonth() + 1}.`;
}

export function formatDateForInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${mins}`;
}

export function getMonthKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'unknown';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getDayKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'unknown';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  if (monthKey === 'unknown') return 'Neznámy dátum';
  const [yearStr, monthStr] = monthKey.split('-');
  const monthIdx = Number(monthStr) - 1;
  return `${SK_MONTHS[monthIdx] ?? monthStr} ${yearStr}`;
}

export function formatMatchCount(n: number): string {
  if (n === 1) return '1 zápas';
  if (n >= 2 && n <= 4) return `${n} zápasy`;
  return `${n} zápasov`;
}

/**
 * Chronological order (oldest → newest).
 * Reversing first preserves creation order for same-timestamp matches since
 * the API returns matches newest-first.
 */
export function sortMatchesChronological(matches: MatchRecord[]): MatchRecord[] {
  return [...matches]
    .reverse()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

// ── Win Streaks & Recent Form ─────────────────────────────────

export interface WinStreak {
  player: 'player1' | 'player2';
  civIds: string[];
  startDate: string;
  endDate: string;
}

export function computeWinStreaks(matches: MatchRecord[], minLength = 3): WinStreak[] {
  const chronological = sortMatchesChronological(matches);
  const streaks: WinStreak[] = [];
  let current: WinStreak | null = null;

  for (const m of chronological) {
    const winCiv = m.winner === 'player1' ? m.player1CivId : m.player2CivId;
    if (current && m.winner === current.player) {
      current.civIds.push(winCiv);
      current.endDate = m.date;
    } else {
      if (current && current.civIds.length >= minLength) {
        streaks.push(current);
      }
      current = {
        player: m.winner,
        civIds: [winCiv],
        startDate: m.date,
        endDate: m.date,
      };
    }
  }
  if (current && current.civIds.length >= minLength) {
    streaks.push(current);
  }
  return streaks;
}

export interface LiveStreak {
  player: 'player1' | 'player2';
  count: number;
  civIds: string[];
}

export interface RecentFormData {
  recentMatches: MatchRecord[];
  p1Wins: number;
  p2Wins: number;
  liveStreak: LiveStreak | null;
}

export function computeRecentForm(matches: MatchRecord[], limit = 10): RecentFormData {
  const chronological = sortMatchesChronological(matches);
  const recentMatches = chronological.slice(-limit);
  const p1Wins = recentMatches.filter((m) => m.winner === 'player1').length;
  const p2Wins = recentMatches.length - p1Wins;

  let liveStreak: LiveStreak | null = null;
  if (chronological.length > 0) {
    const last = chronological[chronological.length - 1];
    const civIds: string[] = [];
    for (let i = chronological.length - 1; i >= 0; i--) {
      const m = chronological[i];
      if (m.winner !== last.winner) break;
      civIds.unshift(m.winner === 'player1' ? m.player1CivId : m.player2CivId);
    }
    liveStreak = { player: last.winner, count: civIds.length, civIds };
  }

  return { recentMatches, p1Wins, p2Wins, liveStreak };
}

// ── Score Differential Series (Player 1 − Player 2) ──────────

export interface ScoreDiffPoint {
  index: number;
  date: string;
  diff: number;
  winner?: 'player1' | 'player2';
}

export interface ScoreDiffData {
  points: ScoreDiffPoint[];
  currentDiff: number;
  maxP1Lead: number;
  maxP2Lead: number;
  leadChanges: number;
}

export function computeScoreDiffSeries(matches: MatchRecord[]): ScoreDiffData {
  const chronological = sortMatchesChronological(matches);
  if (chronological.length === 0) {
    return { points: [], currentDiff: 0, maxP1Lead: 0, maxP2Lead: 0, leadChanges: 0 };
  }

  const points: ScoreDiffPoint[] = [{ index: 0, date: chronological[0].date, diff: 0 }];
  let diff = 0;
  let maxP1Lead = 0;
  let maxP2Lead = 0;
  let lastLeader: 'player1' | 'player2' | null = null;
  let leadChanges = 0;

  chronological.forEach((m, i) => {
    diff += m.winner === 'player1' ? 1 : -1;
    if (diff > maxP1Lead) maxP1Lead = diff;
    if (-diff > maxP2Lead) maxP2Lead = -diff;

    const leader = diff > 0 ? 'player1' : diff < 0 ? 'player2' : null;
    if (leader && lastLeader && leader !== lastLeader) {
      leadChanges += 1;
    }
    if (leader) lastLeader = leader;

    points.push({ index: i + 1, date: m.date, diff, winner: m.winner });
  });

  return { points, currentDiff: diff, maxP1Lead, maxP2Lead, leadChanges };
}

// ── Map Type Breakdown (Land / Hybrid / Water) ───────────────

export interface MapTypeStat {
  type: MapType;
  total: number;
  p1Wins: number;
  p2Wins: number;
  p1Pct: number;
  p2Pct: number;
}

export function computeMapTypeStats(matches: MatchRecord[]): MapTypeStat[] {
  const counts: Record<MapType, { total: number; p1Wins: number; p2Wins: number }> = {
    land: { total: 0, p1Wins: 0, p2Wins: 0 },
    hybrid: { total: 0, p1Wins: 0, p2Wins: 0 },
    water: { total: 0, p1Wins: 0, p2Wins: 0 },
  };

  for (const m of matches) {
    const type: MapType = mapById(m.mapId)?.type ?? 'land';
    counts[type].total += 1;
    if (m.winner === 'player1') counts[type].p1Wins += 1;
    else counts[type].p2Wins += 1;
  }

  return (['land', 'hybrid', 'water'] as const).map((type) => {
    const c = counts[type];
    const p1Pct = c.total > 0 ? Math.round((c.p1Wins / c.total) * 100) : 0;
    const p2Pct = c.total > 0 ? 100 - p1Pct : 0;
    return { type, ...c, p1Pct, p2Pct };
  });
}

// ── Civilization Stats (Combined & Per-Player) ───────────────

export interface CivStatRow {
  civ: { id: string; name: string };
  matches: number;
  wins: number;
  losses: number;
  winRate: number;
  points: number;
}

export function computeCombinedCivStats(matches: MatchRecord[]): CivStatRow[] {
  const map = new Map<string, { matches: number; wins: number; losses: number }>();

  for (const m of matches) {
    const winningCiv = m.winner === 'player1' ? m.player1CivId : m.player2CivId;
    const losingCiv = m.winner === 'player1' ? m.player2CivId : m.player1CivId;

    for (const id of [m.player1CivId, m.player2CivId]) {
      const entry = map.get(id) ?? { matches: 0, wins: 0, losses: 0 };
      entry.matches += 1;
      map.set(id, entry);
    }
    map.get(winningCiv)!.wins += 1;
    map.get(losingCiv)!.losses += 1;
  }

  return Array.from(map.entries())
    .map(([id, s]) => ({
      civ: civById(id) ?? { id, name: id },
      ...s,
      winRate: s.matches > 0 ? Math.round((s.wins / s.matches) * 100) : 0,
      points: s.wins - s.losses,
    }))
    .sort((a, b) => b.points - a.points || b.wins - a.wins || b.matches - a.matches);
}

export function computePlayerCivStats(
  matches: MatchRecord[],
  player: 'player1' | 'player2'
): CivStatRow[] {
  const map = new Map<string, { matches: number; wins: number; losses: number }>();

  for (const m of matches) {
    const civId = player === 'player1' ? m.player1CivId : m.player2CivId;
    const won = m.winner === player;
    const entry = map.get(civId) ?? { matches: 0, wins: 0, losses: 0 };
    entry.matches += 1;
    if (won) entry.wins += 1;
    else entry.losses += 1;
    map.set(civId, entry);
  }

  return Array.from(map.entries())
    .map(([id, s]) => ({
      civ: civById(id) ?? { id, name: id },
      ...s,
      winRate: s.matches > 0 ? Math.round((s.wins / s.matches) * 100) : 0,
      points: s.wins - s.losses,
    }))
    .sort((a, b) => b.points - a.points || b.winRate - a.winRate || b.wins - a.wins);
}

export interface KryptoniteRow {
  civ: { id: string; name: string };
  matches: number;
  winsAgainst: number;
  lossesAgainst: number;
  lossRate: number;
  netLosses: number;
}

export interface PlayerCivHighlight {
  topWeapons: CivStatRow[];
  kryptonite: KryptoniteRow[];
}

function pickTopWeapons(ownStats: CivStatRow[], count = 3): CivStatRow[] {
  const withWins = ownStats.filter((s) => s.wins > 0);
  // Prefer proven civs (2+ games with non-negative record), then backfill from 1-game winners
  const proven = withWins.filter((s) => s.matches >= 2 && s.points >= 0);
  const rest = withWins.filter((s) => !(s.matches >= 2 && s.points >= 0));

  const sortFn = (a: CivStatRow, b: CivStatRow) =>
    b.points - a.points || b.winRate - a.winRate || b.wins - a.wins;

  return [...proven.sort(sortFn), ...rest.sort(sortFn)].slice(0, count);
}

function pickKryptonite(
  matches: MatchRecord[],
  player: 'player1' | 'player2',
  count = 3
): KryptoniteRow[] {
  const map = new Map<string, { matches: number; winsAgainst: number; lossesAgainst: number }>();

  for (const m of matches) {
    const oppCivId = player === 'player1' ? m.player2CivId : m.player1CivId;
    const playerWon = m.winner === player;
    const entry = map.get(oppCivId) ?? { matches: 0, winsAgainst: 0, lossesAgainst: 0 };
    entry.matches += 1;
    if (playerWon) entry.winsAgainst += 1;
    else entry.lossesAgainst += 1;
    map.set(oppCivId, entry);
  }

  const rows: KryptoniteRow[] = Array.from(map.entries())
    .map(([id, s]) => ({
      civ: civById(id) ?? { id, name: id },
      ...s,
      lossRate: s.matches > 0 ? Math.round((s.lossesAgainst / s.matches) * 100) : 0,
      netLosses: s.lossesAgainst - s.winsAgainst,
    }))
    .filter((r) => r.lossesAgainst > 0);

  // Prefer enemy civs with negative net balance & 2+ losses first
  const trueNemesis = rows.filter((r) => r.lossesAgainst >= 2 && r.netLosses > 0);
  const rest = rows.filter((r) => !(r.lossesAgainst >= 2 && r.netLosses > 0));

  const sortFn = (a: KryptoniteRow, b: KryptoniteRow) =>
    b.netLosses - a.netLosses || b.lossesAgainst - a.lossesAgainst || b.lossRate - a.lossRate;

  return [...trueNemesis.sort(sortFn), ...rest.sort(sortFn)].slice(0, count);
}

export function computePlayerCivHighlights(matches: MatchRecord[]): {
  player1: PlayerCivHighlight;
  player2: PlayerCivHighlight;
} {
  return {
    player1: {
      topWeapons: pickTopWeapons(computePlayerCivStats(matches, 'player1')),
      kryptonite: pickKryptonite(matches, 'player1'),
    },
    player2: {
      topWeapons: pickTopWeapons(computePlayerCivStats(matches, 'player2')),
      kryptonite: pickKryptonite(matches, 'player2'),
    },
  };
}

// ── Gaming Sessions (Daily Evening Balance) ──────────────────

export interface SessionRecord {
  dayKey: string;
  label: string;
  shortLabel: string;
  p1Wins: number;
  p2Wins: number;
  total: number;
  winner: 'player1' | 'player2' | 'draw';
}

export interface SessionStatsData {
  sessions: SessionRecord[];
  p1Sessions: number;
  draws: number;
  p2Sessions: number;
  totalSessions: number;
}

export function computeSessionStats(matches: MatchRecord[]): SessionStatsData {
  const byDay = new Map<string, { p1Wins: number; p2Wins: number; sampleIso: string }>();

  for (const m of matches) {
    const dayKey = getDayKey(m.date);
    const entry = byDay.get(dayKey) ?? { p1Wins: 0, p2Wins: 0, sampleIso: m.date };
    if (m.winner === 'player1') entry.p1Wins += 1;
    else entry.p2Wins += 1;
    byDay.set(dayKey, entry);
  }

  const sessions: SessionRecord[] = Array.from(byDay.entries())
    .sort(([a], [b]) => {
      if (a === 'unknown') return 1;
      if (b === 'unknown') return -1;
      return b.localeCompare(a);
    })
    .map(([dayKey, s]) => {
      const winner: SessionRecord['winner'] =
        s.p1Wins > s.p2Wins ? 'player1' : s.p2Wins > s.p1Wins ? 'player2' : 'draw';
      return {
        dayKey,
        label: dayKey === 'unknown' ? 'Neznámy dátum' : formatDate(s.sampleIso),
        shortLabel: dayKey === 'unknown' ? '?' : formatShortDate(s.sampleIso),
        p1Wins: s.p1Wins,
        p2Wins: s.p2Wins,
        total: s.p1Wins + s.p2Wins,
        winner,
      };
    });

  let p1Sessions = 0;
  let draws = 0;
  let p2Sessions = 0;
  for (const s of sessions) {
    if (s.winner === 'player1') p1Sessions += 1;
    else if (s.winner === 'player2') p2Sessions += 1;
    else draws += 1;
  }

  return {
    sessions,
    p1Sessions,
    draws,
    p2Sessions,
    totalSessions: sessions.length,
  };
}

// ── Monthly Grouping ─────────────────────────────────────────

export interface MonthGroup {
  key: string;
  label: string;
  matches: MatchRecord[];
  p1Wins: number;
  p2Wins: number;
}

export function groupMatchesByMonth(matches: MatchRecord[]): MonthGroup[] {
  const map = new Map<string, MatchRecord[]>();
  for (const m of matches) {
    const key = getMonthKey(m.date);
    const list = map.get(key);
    if (list) list.push(m);
    else map.set(key, [m]);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => {
      if (a === 'unknown') return 1;
      if (b === 'unknown') return -1;
      return b.localeCompare(a);
    })
    .map(([key, list]) => ({
      key,
      label: formatMonthLabel(key),
      matches: list,
      p1Wins: list.filter((m) => m.winner === 'player1').length,
      p2Wins: list.filter((m) => m.winner === 'player2').length,
    }));
}
