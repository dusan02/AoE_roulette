// ============================================================
// AoE IV Roulette – Map Stats
// Full-width stacked column chart: plays per map split by winner.
// Hovering a column shows a map preview card.
// ============================================================

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { MatchRecord, GameMap } from '../types';
import MAPS from '../data/maps';

const mapById = (id: string) => MAPS.find((m) => m.id === id);

const TYPE_STYLE: Record<GameMap['type'], { dot: string; label: string }> = {
  land: { dot: 'bg-emerald-400/70', label: 'land' },
  hybrid: { dot: 'bg-gold-400/80', label: 'hybrid' },
  water: { dot: 'bg-sky-400/70', label: 'water' },
};

const P1_COLOR = '#3b82f6'; // blue-500
const P2_COLOR = '#ef4444'; // red-500

// Fixed chart height — bars scale to the most played map
const BAR_H = 160;
// Every column gets the same width; below this the chart scrolls horizontally
const MIN_COL_W = 36;
const PREVIEW_W = 240;
const PREVIEW_H = 330;

interface MapRow {
  map: GameMap;
  total: number;
  p1: number;
  p2: number;
}

interface HoverState {
  row: MapRow;
  /** Viewport coordinates of the hovered column */
  x: number;
  top: number;
  bottom: number;
}

const matchesLabel = (n: number) => (n === 1 ? 'zápas' : n >= 2 && n <= 4 ? 'zápasy' : 'zápasov');

export function MapStatsChart({
  matches,
  player1Name,
  player2Name,
}: {
  matches: MatchRecord[];
  player1Name: string;
  player2Name: string;
}) {
  const [hover, setHover] = useState<HoverState | null>(null);

  // The preview is position: fixed — hide it when anything scrolls or resizes
  useEffect(() => {
    if (!hover) return;
    const hide = () => setHover(null);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [hover]);

  const counts = new Map<string, { total: number; p1: number; p2: number }>();
  for (const m of matches) {
    const c = counts.get(m.mapId) ?? { total: 0, p1: 0, p2: 0 };
    c.total += 1;
    if (m.winner === 'player1') c.p1 += 1;
    else c.p2 += 1;
    counts.set(m.mapId, c);
  }

  const rows: MapRow[] = [...counts.entries()]
    .map(([id, c]) => ({
      map: mapById(id) ?? ({ id, name: id, type: 'land' } as GameMap),
      ...c,
    }))
    .sort((a, b) => b.total - a.total || a.map.name.localeCompare(b.map.name));

  if (rows.length === 0) return null;
  const max = rows[0].total;

  return (
    // Break out of the centered page container to span the whole viewport width
    <div
      className="rounded-xl border border-gold-700/40 bg-casino-900/40 p-4 sm:p-5"
      style={{ width: 'calc(100vw - 3rem)', marginLeft: 'calc(50% - 50vw + 1.5rem)' }}
    >
      <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
        <h3 className="text-sm font-cinzel font-bold text-gold-300 uppercase tracking-wider">
          Odohrané mapy
        </h3>
        <div className="flex items-center gap-3 text-[11px] text-gold-500/60 flex-wrap">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ background: P1_COLOR }} />
            {player1Name}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ background: P2_COLOR }} />
            {player2Name}
          </span>
          <span className="text-gold-700/60">|</span>
          {(['land', 'hybrid', 'water'] as const).map((t) => (
            <span key={t} className="flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${TYPE_STYLE[t].dot}`} />
              {TYPE_STYLE[t].label}
            </span>
          ))}
        </div>
      </div>

      {/* Left padding leaves room for the first slanted map label */}
      <div className="overflow-x-auto pb-1 pl-10">
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(${MIN_COL_W}px, 1fr))` }}
        >
          {rows.map((row) => {
            const { map, total, p1, p2 } = row;
            const p1H = (p1 / max) * BAR_H;
            const p2H = (p2 / max) * BAR_H;
            const active = hover?.row.map.id === map.id;
            const dimmed = hover !== null && !active;
            return (
              <div
                key={map.id}
                className={`flex flex-col items-center min-w-0 px-[3px] pt-6 pb-1.5 rounded-md cursor-default transition-[opacity,background-color] duration-150 ${
                  active ? 'bg-gold-500/10' : ''
                } ${dimmed ? 'opacity-40' : ''}`}
                onMouseEnter={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setHover({ row, x: r.left + r.width / 2, top: r.top, bottom: r.bottom });
                }}
                onMouseLeave={() => setHover(null)}
              >
                {/* Bar area — fixed height, bar grows from bottom */}
                <div className="w-full flex items-end justify-center" style={{ height: `${BAR_H}px` }}>
                  <div
                    className="relative w-3/4 max-w-[48px]"
                    style={{ height: `${Math.max(p1H + p2H, 4)}px` }}
                  >
                    <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-cinzel font-bold text-gold-300 tabular-nums">
                      {total}
                    </span>
                    <div className="h-full rounded-t-md overflow-hidden flex flex-col justify-end shadow-[0_0_8px_rgba(200,168,75,0.2)]">
                      <div style={{ height: `${p2H}px`, background: P2_COLOR }} />
                      <div style={{ height: `${p1H}px`, background: P1_COLOR }} />
                    </div>
                  </div>
                </div>

                {/* Baseline */}
                <div className="w-[calc(100%+6px)] h-0.5 bg-gold-500/40" />

                {/* Map type dot */}
                <div
                  className={`w-1.5 h-1.5 rounded-full mt-1.5 ${TYPE_STYLE[map.type]?.dot ?? 'bg-gold-500/50'}`}
                />

                {/* Map name — slanted so full names fit narrow equal-width columns */}
                <div className="relative w-full h-[72px] mt-1">
                  <span
                    className={`absolute top-0 right-1/2 origin-top-right -rotate-45 max-w-[110px] truncate whitespace-nowrap text-[10px] sm:text-[11px] leading-none ${
                      active ? 'text-gold-200 font-semibold' : 'text-gold-200/80'
                    }`}
                  >
                    {map.name}
                  </span>
                </div>

                {/* Wins — blue : red */}
                <div className="mt-0.5 text-[10px] font-semibold tabular-nums leading-none">
                  <span style={{ color: P1_COLOR }}>{p1}</span>
                  <span className="text-gold-600/50">:</span>
                  <span style={{ color: P2_COLOR }}>{p2}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {hover &&
        createPortal(
          <MapPreview hover={hover} player1Name={player1Name} player2Name={player2Name} />,
          document.body,
        )}
    </div>
  );
}

function MapPreview({
  hover,
  player1Name,
  player2Name,
}: {
  hover: HoverState;
  player1Name: string;
  player2Name: string;
}) {
  const { row, x, top, bottom } = hover;
  const { map, total, p1, p2 } = row;
  const p1Pct = Math.round((p1 / total) * 100);
  const p2Pct = 100 - p1Pct;

  // Keep the card inside the viewport; flip below the column if there is no room above
  const half = PREVIEW_W / 2 + 8;
  const left = Math.min(Math.max(x, half), window.innerWidth - half);
  const below = top < PREVIEW_H + 16;

  return (
    <div
      className="fixed z-[100] pointer-events-none rounded-xl border border-gold-600/50 bg-casino-950/95 p-2.5 shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
      style={{
        width: `${PREVIEW_W}px`,
        left: `${left}px`,
        top: `${below ? bottom + 8 : top - 8}px`,
        transform: `translate(-50%, ${below ? '0' : '-100%'})`,
      }}
    >
      <img
        src={`/maps/${map.id}.png`}
        alt={map.name}
        className="w-full aspect-square object-cover rounded-lg border border-gold-700/40 bg-casino-900"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="font-cinzel font-bold text-sm text-gold-200 truncate">{map.name}</span>
        <span className="flex items-center gap-1 text-[10px] text-gold-500/70 shrink-0">
          <span className={`w-2 h-2 rounded-full ${TYPE_STYLE[map.type]?.dot ?? 'bg-gold-500/50'}`} />
          {TYPE_STYLE[map.type]?.label ?? map.type}
        </span>
      </div>
      <div className="mt-0.5 text-[11px] text-gold-500/70">
        {total} {matchesLabel(total)}
      </div>
      <div className="mt-1.5 flex h-2 rounded-full overflow-hidden">
        <div style={{ width: `${p1Pct}%`, background: P1_COLOR }} />
        <div style={{ width: `${p2Pct}%`, background: P2_COLOR }} />
      </div>
      <div className="mt-1 flex justify-between gap-2 text-[11px] tabular-nums">
        <span style={{ color: P1_COLOR }}>
          {player1Name} {p1} ({p1Pct}%)
        </span>
        <span style={{ color: P2_COLOR }}>
          {p2} ({p2Pct}%) {player2Name}
        </span>
      </div>
    </div>
  );
}
