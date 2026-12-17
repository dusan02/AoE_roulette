// ============================================================
// AoE IV Roulette – Win History Chart
// Cumulative wins over time — one step line per player
// ============================================================

import type { MatchRecord } from '../types';
import { sortMatchesChronological } from '../utils/matchStats';

const W = 800;
const H = 250;
const PAD = { l: 34, r: 56, t: 28, b: 26 };

const P1_COLOR = '#60a5fa'; // blue-400
const P2_COLOR = '#f87171'; // red-400
const GOAL_COLOR = '#22c55e'; // green-500
const GOAL_TEXT = '#4ade80'; // green-400
const SEASON_GOAL = 60;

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
  let seasonWinner: { name: string; color: string; t: number } | null = null;
  for (const m of chronological) {
    const t = new Date(m.date).getTime();
    if (m.winner === 'player1') {
      w1 += 1;
      if (!seasonWinner && w1 >= SEASON_GOAL) {
        seasonWinner = { name: player1Name, color: P1_COLOR, t };
      }
    } else {
      w2 += 1;
      if (!seasonWinner && w2 >= SEASON_GOAL) {
        seasonWinner = { name: player2Name, color: P2_COLOR, t };
      }
    }
    p1Pts.push({ t, v: w1 });
    p2Pts.push({ t, v: w2 });
  }

  // Scales — always include SEASON_GOAL (60) on clean integer ticks (0, 10, ..., 60+)
  const yMax = Math.max(w1, w2, SEASON_GOAL);
  const yStep = yMax <= SEASON_GOAL ? 10 : Math.max(10, Math.ceil(yMax / 6 / 5) * 5);
  const yTop = Math.max(SEASON_GOAL, Math.ceil(yMax / yStep) * yStep);
  const x = (t: number) => PAD.l + ((t - t0) / span) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - v / yTop) * (H - PAD.t - PAD.b);
  const goalY = y(SEASON_GOAL);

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
        ? { name: player1Name, diff: w1 - w2, wins: w1 }
        : { name: player2Name, diff: w2 - w1, wins: w2 };
  const remainingToGoal = Math.max(0, SEASON_GOAL - Math.max(w1, w2));

  // End-of-line labels would overlap when totals are equal — spread them apart
  const endLabelY1 = w1 === w2 ? y(w1) - 5 : y(w1) + 4;
  const endLabelY2 = w1 === w2 ? y(w2) + 13 : y(w2) + 4;

  return (
    <div className="rounded-xl border border-gold-700/40 bg-casino-900/40 p-4">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
        <h3 className="text-sm font-cinzel font-bold text-gold-300 uppercase tracking-wider">
          Vývoj víťazstiev v čase
        </h3>
        <div className="flex items-center flex-wrap gap-x-4 gap-y-1 text-xs">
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
          {leader && !seasonWinner && (
            <span className="text-gold-500/60">
              · {leader.name} vedie o {leader.diff}
            </span>
          )}
          {seasonWinner ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/15 border border-green-500/40 text-green-400 font-semibold">
              🏆 Víťaz sezóny: {seasonWinner.name}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-green-400/90 font-medium">
              🏆 Cieľ: {SEASON_GOAL}
              {remainingToGoal > 0 && (
                <span className="text-green-400/60">(chýba {remainingToGoal})</span>
              )}
            </span>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Vývoj víťazstiev v čase, cieľ sezóny ${SEASON_GOAL} výhier`}>
        {/* Horizontal gridlines + y labels */}
        {yTicks.map((v) => {
          const isGoalTick = v === SEASON_GOAL;
          return (
            <g key={v}>
              {!isGoalTick && (
                <line
                  x1={PAD.l}
                  x2={W - PAD.r}
                  y1={y(v)}
                  y2={y(v)}
                  stroke={v === 0 ? 'rgba(200,168,75,0.35)' : 'rgba(200,168,75,0.12)'}
                  strokeDasharray={v === 0 ? '' : '3 4'}
                />
              )}
              <text
                x={PAD.l - 6}
                y={y(v) + 3}
                textAnchor="end"
                fontSize={isGoalTick ? '10' : '9'}
                fontWeight={isGoalTick ? 'bold' : 'normal'}
                fill={isGoalTick ? GOAL_TEXT : 'rgba(200,168,75,0.5)'}
              >
                {v}
              </text>
            </g>
          );
        })}

        {/* Season victory target line at 60 wins + trophy badge */}
        <g>
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={goalY}
            y2={goalY}
            stroke={GOAL_COLOR}
            strokeOpacity={0.22}
            strokeWidth={5}
          />
          <line
            x1={PAD.l}
            x2={W - PAD.r}
            y1={goalY}
            y2={goalY}
            stroke={GOAL_COLOR}
            strokeWidth={1.75}
            strokeDasharray="6 4"
          />
          {/* Trophy badge tucked cleanly above the right end of the 60-win line */}
          <g transform={`translate(${W - PAD.r - 122}, ${goalY - 21})`}>
            <rect
              x={0}
              y={0}
              width={122}
              height={17}
              rx={8.5}
              fill="rgba(20, 83, 45, 0.85)"
              stroke="rgba(34, 197, 94, 0.7)"
              strokeWidth={1}
            />
            {/* Crisp vector trophy cup icon */}
            <g transform="translate(8, 2.5) scale(0.5)">
              <path
                d="M6 2h12v5a6 6 0 0 1-12 0V2z"
                fill="#facc15"
                stroke="#fde047"
                strokeWidth="1.2"
              />
              <path
                d="M6 4H3a2 2 0 0 0 2 4h1M18 4h3a2 2 0 0 1-2 4h-1"
                fill="none"
                stroke="#facc15"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M12 13v5M8 21h8M9.5 18h5"
                fill="none"
                stroke="#facc15"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
            <text
              x={24}
              y={11.5}
              fontSize="9.5"
              fontWeight="bold"
              fill={GOAL_TEXT}
              letterSpacing="0.04em"
            >
              CIEĽ SEZÓNY · {SEASON_GOAL}
            </text>
          </g>
        </g>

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

        {/* Highlight crossing point when someone reaches 60 wins */}
        {seasonWinner && (
          <g>
            <circle
              cx={x(seasonWinner.t)}
              cy={goalY}
              r={7}
              fill={GOAL_COLOR}
              opacity={0.28}
            />
            <circle
              cx={x(seasonWinner.t)}
              cy={goalY}
              r={4}
              fill="#facc15"
              stroke={GOAL_COLOR}
              strokeWidth={1.5}
            />
          </g>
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
