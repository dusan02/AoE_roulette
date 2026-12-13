// ============================================================
// AoE IV Roulette – Win History Chart
// Cumulative wins over time — one step line per player
// ============================================================

import type { MatchRecord } from '../types';
import { sortMatchesChronological } from '../utils/matchStats';

const W = 800;
const H = 240;
const PAD = { l: 34, r: 56, t: 18, b: 26 };

const P1_COLOR = '#60a5fa'; // blue-400
const P2_COLOR = '#f87171'; // red-400

function fmtDay(t: number): string {
  const d = new Date(t);
  return `${d.getDate()}.${d.getMonth() + 1}.`;
}

export function WinHistoryChart({
  matches,
  player1Name,
  player2Name,
}: {
  matches: MatchRecord[];
  player1Name: string;
  player2Name: string;
}) {
  const chronological = sortMatchesChronological(matches);
  if (chronological.length === 0) return null;

  const t0 = new Date(chronological[0].date).getTime();
  const tEnd = new Date(chronological[chronological.length - 1].date).getTime();
  const span = Math.max(tEnd - t0, 1);

  // Cumulative series — both players get a point at every match event
  const p1Pts: { t: number; v: number }[] = [{ t: t0, v: 0 }];
  const p2Pts: { t: number; v: number }[] = [{ t: t0, v: 0 }];
  let w1 = 0;
  let w2 = 0;
  for (const m of chronological) {
    const t = new Date(m.date).getTime();
    if (m.winner === 'player1') w1 += 1;
    else w2 += 1;
    p1Pts.push({ t, v: w1 });
    p2Pts.push({ t, v: w2 });
  }

  // Scales — y axis uses a clean integer step so gridlines land on whole wins
  const yMax = Math.max(w1, w2, 1);
  const yStep = Math.max(1, Math.ceil(yMax / 5));
  const yTop = Math.ceil(yMax / yStep) * yStep;
  const x = (t: number) => PAD.l + ((t - t0) / span) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - v / yTop) * (H - PAD.t - PAD.b);

  const yTicks: number[] = [];
  for (let v = 0; v <= yTop; v += yStep) yTicks.push(v);

  // X labels — up to 7 evenly spaced dates, deduplicated
  const xLabels: { t: number; label: string }[] = [];
  const labelCount = Math.min(7, chronological.length + 1);
  for (let i = 0; i < labelCount; i++) {
    const t = t0 + (span * i) / Math.max(labelCount - 1, 1);
    const label = fmtDay(t);
    if (!xLabels.some((l) => l.label === label)) xLabels.push({ t, label });
  }

  // Step path: horizontal at the old value, then vertical jump to the new one
  const stepPath = (pts: { t: number; v: number }[]) => {
    let d = `M ${x(pts[0].t).toFixed(1)} ${y(pts[0].v).toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` H ${x(pts[i].t).toFixed(1)} V ${y(pts[i].v).toFixed(1)}`;
    }
    return d;
  };
  const areaPath = (pts: { t: number; v: number }[]) =>
    `${stepPath(pts)} L ${x(pts[pts.length - 1].t).toFixed(1)} ${y(0).toFixed(1)} L ${x(pts[0].t).toFixed(1)} ${y(0).toFixed(1)} Z`;

  const leader =
    w1 === w2
      ? null
      : w1 > w2
        ? { name: player1Name, diff: w1 - w2 }
        : { name: player2Name, diff: w2 - w1 };

  // End-of-line labels would overlap when totals are equal — spread them apart
  const endLabelY1 = w1 === w2 ? y(w1) - 5 : y(w1) + 4;
  const endLabelY2 = w1 === w2 ? y(w2) + 13 : y(w2) + 4;

  return (
    <div className="rounded-xl border border-gold-700/40 bg-casino-900/40 p-4">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
        <h3 className="text-sm font-cinzel font-bold text-gold-300 uppercase tracking-wider">
          Vývoj víťazstiev v čase
        </h3>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: P1_COLOR }} />
            <span className="text-gold-100 font-semibold">{player1Name}</span>
            <span className="font-cinzel font-bold" style={{ color: P1_COLOR }}>{w1}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: P2_COLOR }} />
            <span className="text-gold-100 font-semibold">{player2Name}</span>
            <span className="font-cinzel font-bold" style={{ color: P2_COLOR }}>{w2}</span>
          </span>
          {leader && (
            <span className="text-gold-500/60">
              · {leader.name} vedie o {leader.diff}
            </span>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img">
        {/* Horizontal gridlines + y labels */}
        {yTicks.map((v) => (
          <g key={v}>
            <line
              x1={PAD.l}
              x2={W - PAD.r}
              y1={y(v)}
              y2={y(v)}
              stroke={v === 0 ? 'rgba(200,168,75,0.35)' : 'rgba(200,168,75,0.12)'}
              strokeDasharray={v === 0 ? '' : '3 4'}
            />
            <text
              x={PAD.l - 6}
              y={y(v) + 3}
              textAnchor="end"
              fontSize="9"
              fill="rgba(200,168,75,0.5)"
            >
              {v}
            </text>
          </g>
        ))}

        {/* X labels */}
        {xLabels.map((l) => (
          <text
            key={l.label}
            x={x(l.t)}
            y={H - 8}
            textAnchor="middle"
            fontSize="9"
            fill="rgba(200,168,75,0.5)"
          >
            {l.label}
          </text>
        ))}

        {/* Area fills under each line */}
        <path d={areaPath(p1Pts)} fill={P1_COLOR} opacity={0.07} />
        <path d={areaPath(p2Pts)} fill={P2_COLOR} opacity={0.07} />

        {/* Step lines */}
        <path d={stepPath(p2Pts)} fill="none" stroke={P2_COLOR} strokeWidth={2} strokeLinejoin="round" />
        <path d={stepPath(p1Pts)} fill="none" stroke={P1_COLOR} strokeWidth={2} strokeLinejoin="round" />

        {/* Dots at each win */}
        {p1Pts.map(
          (p, i) =>
            i > 0 &&
            p.v !== p1Pts[i - 1].v && (
              <circle key={`p1-${i}`} cx={x(p.t)} cy={y(p.v)} r={2.4} fill={P1_COLOR} />
            )
        )}
        {p2Pts.map(
          (p, i) =>
            i > 0 &&
            p.v !== p2Pts[i - 1].v && (
              <circle key={`p2-${i}`} cx={x(p.t)} cy={y(p.v)} r={2.4} fill={P2_COLOR} />
            )
        )}

        {/* Final totals at line ends */}
        <text x={W - PAD.r + 8} y={endLabelY1} fontSize="11" fontWeight="bold" fill={P1_COLOR}>
          {w1}
        </text>
        <text x={W - PAD.r + 8} y={endLabelY2} fontSize="11" fontWeight="bold" fill={P2_COLOR}>
          {w2}
        </text>
      </svg>
    </div>
  );
}
