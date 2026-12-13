// ============================================================
// AoE IV Roulette – Score Differential Chart
// Plots (Player 1 wins − Player 2 wins) around zero to reveal
// eras of dominance and momentum swings
// ============================================================

import { useId } from 'react';
import { computeScoreDiffSeries, formatShortDate } from '../utils/matchStats';
import type { MatchRecord } from '../types';

const W = 800;
const H = 230;
const PAD = { l: 38, r: 58, t: 20, b: 28 };

const P1_COLOR = '#60a5fa'; // blue-400
const P2_COLOR = '#f87171'; // red-400

export function ScoreDiffChart({
  matches,
  player1Name,
  player2Name,
}: {
  matches: MatchRecord[];
  player1Name: string;
  player2Name: string;
}) {
  const uid = useId();
  const data = computeScoreDiffSeries(matches);
  if (data.points.length <= 1) return null;

  const { points, currentDiff, maxP1Lead, maxP2Lead, leadChanges } = data;
  const totalSpan = Math.max(maxP1Lead + maxP2Lead, 2);
  const yStep = Math.max(1, Math.ceil(totalSpan / 5));
  const yMax = Math.max(yStep, Math.ceil(maxP1Lead / yStep) * yStep);
  const yMin = -Math.max(yStep, Math.ceil(maxP2Lead / yStep) * yStep);

  const totalSteps = points.length - 1;
  const x = (idx: number) => PAD.l + (idx / Math.max(totalSteps, 1)) * (W - PAD.l - PAD.r);
  const y = (val: number) =>
    PAD.t + ((yMax - val) / (yMax - yMin)) * (H - PAD.t - PAD.b);
  const yZero = y(0);

  const yTicks: number[] = [];
  for (let v = yMin; v <= yMax; v += yStep) yTicks.push(v);

  // Build straight-segment path so zero crossings interpolate cleanly
  let linePath = `M ${x(0).toFixed(1)} ${y(points[0].diff).toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    linePath += ` L ${x(i).toFixed(1)} ${y(points[i].diff).toFixed(1)}`;
  }
  const areaPath = `${linePath} L ${x(totalSteps).toFixed(1)} ${yZero.toFixed(1)} L ${x(0).toFixed(1)} ${yZero.toFixed(1)} Z`;

  // X-axis date ticks (up to 7 evenly spaced match indices)
  const xLabels: { idx: number; label: string }[] = [];
  const labelCount = Math.min(7, points.length);
  for (let i = 0; i < labelCount; i++) {
    const idx = Math.round((totalSteps * i) / Math.max(labelCount - 1, 1));
    const label = formatShortDate(points[idx].date);
    if (!xLabels.some((l) => l.label === label)) {
      xLabels.push({ idx, label });
    }
  }

  const clipAboveId = `${uid}-above`;
  const clipBelowId = `${uid}-below`;
  const lastPt = points[points.length - 1];
  const endColor = currentDiff > 0 ? P1_COLOR : currentDiff < 0 ? P2_COLOR : '#e5c158';
  const endText = currentDiff > 0 ? `+${currentDiff}` : String(currentDiff);

  return (
    <div className="rounded-xl border border-gold-700/40 bg-casino-900/40 p-4">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
        <div>
          <h3 className="text-sm font-cinzel font-bold text-gold-300 uppercase tracking-wider">
            Rozdiel skóre ({player1Name} − {player2Name})
          </h3>
          <p className="text-[10px] text-gold-500/60 mt-0.5">
            Nad nulou vedie {player1Name}, pod nulou {player2Name}
          </p>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 text-xs flex-wrap">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: P1_COLOR }} />
            <span className="text-gold-500/70">Max {player1Name}:</span>
            <span className="font-cinzel font-bold" style={{ color: P1_COLOR }}>
              +{maxP1Lead}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: P2_COLOR }} />
            <span className="text-gold-500/70">Max {player2Name}:</span>
            <span className="font-cinzel font-bold" style={{ color: P2_COLOR }}>
              +{maxP2Lead}
            </span>
          </span>
          <span className="text-gold-500/60">
            · Obraty: <strong className="text-gold-200">{leadChanges}</strong>
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Graf rozdielu skóre">
        <defs>
          <clipPath id={clipAboveId}>
            <rect x={PAD.l} y={PAD.t - 4} width={W - PAD.l - PAD.r + 4} height={yZero - PAD.t + 4} />
          </clipPath>
          <clipPath id={clipBelowId}>
            <rect x={PAD.l} y={yZero} width={W - PAD.l - PAD.r + 4} height={H - PAD.b - yZero + 4} />
          </clipPath>
        </defs>

        {/* Horizontal gridlines + Y labels */}
        {yTicks.map((v) => (
          <g key={v}>
            <line
              x1={PAD.l}
              x2={W - PAD.r}
              y1={y(v)}
              y2={y(v)}
              stroke={v === 0 ? 'rgba(200,168,75,0.55)' : 'rgba(200,168,75,0.12)'}
              strokeWidth={v === 0 ? 1.5 : 1}
              strokeDasharray={v === 0 ? '4 3' : '3 4'}
            />
            <text
              x={PAD.l - 6}
              y={y(v) + 3}
              textAnchor="end"
              fontSize="9"
              fill={v > 0 ? P1_COLOR : v < 0 ? P2_COLOR : 'rgba(200,168,75,0.85)'}
              opacity={v === 0 ? 1 : 0.75}
            >
              {v > 0 ? `+${v}` : v}
            </text>
          </g>
        ))}

        {/* Side labels indicating dominance zones */}
        <text x={PAD.l + 6} y={PAD.t + 10} fontSize="9" fill={P1_COLOR} opacity={0.55}>
          ▲ {player1Name}
        </text>
        <text x={PAD.l + 6} y={H - PAD.b - 5} fontSize="9" fill={P2_COLOR} opacity={0.55}>
          ▼ {player2Name}
        </text>

        {/* X labels */}
        {xLabels.map((l) => (
          <text
            key={l.idx}
            x={x(l.idx)}
            y={H - 8}
            textAnchor="middle"
            fontSize="9"
            fill="rgba(200,168,75,0.5)"
          >
            {l.label}
          </text>
        ))}

        {/* Clipped area fills & lines: blue above 0, red below 0 */}
        <path d={areaPath} fill={P1_COLOR} opacity={0.14} clipPath={`url(#${clipAboveId})`} />
        <path d={areaPath} fill={P2_COLOR} opacity={0.14} clipPath={`url(#${clipBelowId})`} />

        <path
          d={linePath}
          fill="none"
          stroke={P1_COLOR}
          strokeWidth={2.2}
          strokeLinejoin="round"
          strokeLinecap="round"
          clipPath={`url(#${clipAboveId})`}
        />
        <path
          d={linePath}
          fill="none"
          stroke={P2_COLOR}
          strokeWidth={2.2}
          strokeLinejoin="round"
          strokeLinecap="round"
          clipPath={`url(#${clipBelowId})`}
        />

        {/* Final point highlight + label */}
        <circle
          cx={x(lastPt.index)}
          cy={y(lastPt.diff)}
          r={3.5}
          fill={endColor}
          stroke="#0f0b15"
          strokeWidth={1.5}
        />
        <text
          x={W - PAD.r + 8}
          y={y(lastPt.diff) + 4}
          fontSize="11"
          fontWeight="bold"
          fill={endColor}
        >
          {endText}
        </text>
      </svg>
    </div>
  );
}
