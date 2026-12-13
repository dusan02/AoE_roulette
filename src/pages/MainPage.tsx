// ============================================================
// AoE IV Roulette – Main Page
// Simplified: 3 reels — Map | Player 1 | Player 2
// Each player reel shows the civ name colored in the player's color
// ============================================================

import { useEffect, useCallback, useRef, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouletteStore } from '../store/useRouletteStore';
import { useSound } from '../hooks/useSound';
import { useConfetti } from '../hooks/useConfetti';
import { SlotReel } from '../components/SlotReel';
import { PlayerReel } from '../components/PlayerReel';
import { Lever } from '../components/Lever';
import { SettingsPanel } from '../components/SettingsPanel';
import { MuteButton } from '../components/MuteButton';
import { StatsPanel } from '../components/StatsPanel';
import { CivStatsPanel } from '../components/CivStatsPanel';
import { StrikePanel } from '../components/StrikePanel';
import { SleepScorePanel } from '../components/SleepScorePanel';
import CIVS from '../data/civilizations';
import MAPS from '../data/maps';
import PLAYER_COLORS from '../data/colors';
import { getCivPool } from '../utils/roulette';
import type { RouletteResult } from '../types';

// 3 reels: Map stops first, then P1, then P2
const REEL_SPIN_DURATIONS = [2800, 3600, 4400];

export function MainPage() {
  const [activeTab, setActiveTab] = useState<'roulette' | 'stats' | 'civs' | 'strike' | 'sleep'>('roulette');
  const [spinCount, setSpinCount] = useState<number>(1);
  const [spinsRemaining, setSpinsRemaining] = useState<number>(0);
  const [totalSeriesSpins, setTotalSeriesSpins] = useState<number>(1);
  const [seriesResults, setSeriesResults] = useState<RouletteResult[]>([]);

  const {
    spin, spinPhase, setSpinPhase, result,
    player1Name, player2Name, setPlayer1Name, setPlayer2Name,
    strongCivIds, enabledMapIds,
    civTier, setCivTier,
    spinError, clearError,
    createPendingMatch,
    matchHistory,
  } = useRouletteStore();

  const { playLeverSound, playStopSound, startSpinSound, stopSpinSound, playCelebrationSound } = useSound();
  const { triggerConfetti } = useConfetti();

  // Track how many of the 3 reels have stopped
  const stoppedReelsRef = useRef(0);
  const TOTAL_REELS = 3;

  // Derive filtered pools
  const p1CivPool = useMemo(
    () => getCivPool(CIVS, strongCivIds, civTier),
    [strongCivIds, civTier]
  );
  const p2CivPool = p1CivPool;
  const mapPool = useMemo(
    () => MAPS.filter((m) => enabledMapIds.includes(m.id)),
    [enabledMapIds]
  );

  // Final result values (fallback to first item when no result yet)
  const resultMap    = result?.map                    ?? mapPool[0]   ?? MAPS[0];
  const resultP1Civ  = result?.player1.civilization   ?? p1CivPool[0] ?? CIVS[0];
  const resultP1Color = result?.player1.color         ?? PLAYER_COLORS[0];
  const resultP2Civ  = result?.player2.civilization   ?? p2CivPool[1] ?? p2CivPool[0] ?? CIVS[1];
  const resultP2Color = result?.player2.color         ?? PLAYER_COLORS[1];

  // Reel target indices (clamped to 0 if current result isn't in the newly selected tier pool)
  const mapIdx = Math.max(0, mapPool.findIndex((m) => m.id === resultMap.id));
  const p1CivIdx = Math.max(0, p1CivPool.findIndex((c) => c.id === resultP1Civ.id));
  const p2CivIdx = Math.max(0, p2CivPool.findIndex((c) => c.id === resultP2Civ.id));

  const isSpinning = spinPhase === 'spinning';

  // Called by each reel when it stops
  const handleReelStop = useCallback(() => {
    playStopSound();
    stoppedReelsRef.current += 1;
    if (stoppedReelsRef.current >= TOTAL_REELS) {
      stopSpinSound();
      setSpinPhase('done');
      playCelebrationSound();
      triggerConfetti();
    }
  }, [playStopSound, stopSpinSound, setSpinPhase, playCelebrationSound, triggerConfetti]);

  // Pull lever → spin (supports multi-spin series)
  const handlePull = useCallback(() => {
    if (isSpinning || spinsRemaining > 0) return;
    const count = Math.max(1, Math.min(50, Math.floor(spinCount) || 1));
    stoppedReelsRef.current = 0;
    setTotalSeriesSpins(count);
    setSpinsRemaining(count - 1);
    setSeriesResults([]);
    clearError();
    spin();
    playLeverSound();
  }, [isSpinning, spinsRemaining, spinCount, spin, playLeverSound, clearError]);

  // Spin sound lifecycle
  useEffect(() => {
    if (isSpinning) startSpinSound();
    return () => stopSpinSound();
  }, [isSpinning, startSpinSound, stopSpinSound]);

  // When spin completes, create a pending draft match & continue multi-spin series if needed
  useEffect(() => {
    if (spinPhase === 'done' && result) {
      createPendingMatch();
      if (totalSeriesSpins > 1) {
        setSeriesResults((prev) =>
          prev.some((r) => r.timestamp === result.timestamp) ? prev : [...prev, result]
        );
      }
      if (spinsRemaining > 0) {
        const timer = setTimeout(() => {
          stoppedReelsRef.current = 0;
          setSpinsRemaining((n) => Math.max(0, n - 1));
          spin();
          playLeverSound();
        }, 1200);
        return () => clearTimeout(timer);
      }
    }
  }, [spinPhase, result, createPendingMatch, totalSeriesSpins, spinsRemaining, spin, playLeverSound]);

  const isSeriesActive = isSpinning || spinsRemaining > 0;
  const currentSpinNumber = totalSeriesSpins - spinsRemaining;

  return (
    <div className="min-h-screen bg-casino-950 text-white relative overflow-hidden">
      {/* Background ambiance */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(200,168,75,0.08)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_100%,rgba(139,0,0,0.06)_0%,transparent_60%)] pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.5) 2px, rgba(255,255,255,0.5) 4px)' }}
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-3 sm:px-6 py-3 sm:py-4 border-b border-gold-700/20">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gold-400 to-gold-700 flex-shrink-0
            flex items-center justify-center text-lg shadow-[0_0_15px_rgba(200,168,75,0.5)]">
            ⚔
          </div>
          <div className="min-w-0">
            <h1 className="font-cinzel font-black text-gold-300 text-base sm:text-xl tracking-wider leading-none truncate">
              AoE IV Roulette
            </h1>
            <p className="text-[9px] sm:text-[10px] text-gray-500 tracking-widest uppercase">Anniversary Edition</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          <MuteButton />
          <SettingsPanel />
        </div>
      </header>

      {/* ── Tabs ── */}
      <nav className="relative z-10 flex flex-wrap justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 pt-3 sm:pt-4">
        <button
          onClick={() => setActiveTab('roulette')}
          className={`px-3 sm:px-5 py-2 rounded-t-lg text-[11px] sm:text-xs font-cinzel font-bold uppercase tracking-wider transition-colors border-t border-l border-r ${
            activeTab === 'roulette'
              ? 'bg-casino-800/90 text-gold-300 border-gold-600/50'
              : 'bg-casino-900/60 text-gold-500/60 border-gold-700/30 hover:text-gold-400'
          }`}
        >
          🎰 Roulette
        </button>
        <button
          onClick={() => setActiveTab('stats')}
          className={`px-3 sm:px-5 py-2 rounded-t-lg text-[11px] sm:text-xs font-cinzel font-bold uppercase tracking-wider transition-colors border-t border-l border-r relative ${
            activeTab === 'stats'
              ? 'bg-casino-800/90 text-gold-300 border-gold-600/50'
              : 'bg-casino-900/60 text-gold-500/60 border-gold-700/30 hover:text-gold-400'
          }`}
        >
          🏆 Štatistiky
          {matchHistory.length > 0 && (
            <span className="ml-1.5 sm:ml-2 bg-gold-500 text-casino-950 text-[9px] font-black rounded-full min-w-[16px] h-[16px] inline-flex items-center justify-center px-1">
              {matchHistory.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('civs')}
          className={`px-3 sm:px-5 py-2 rounded-t-lg text-[11px] sm:text-xs font-cinzel font-bold uppercase tracking-wider transition-colors border-t border-l border-r ${
            activeTab === 'civs'
              ? 'bg-casino-800/90 text-gold-300 border-gold-600/50'
              : 'bg-casino-900/60 text-gold-500/60 border-gold-700/30 hover:text-gold-400'
          }`}
        >
          ⚔️ Civilizácie
        </button>
        <button
          onClick={() => setActiveTab('strike')}
          className={`px-3 sm:px-5 py-2 rounded-t-lg text-[11px] sm:text-xs font-cinzel font-bold uppercase tracking-wider transition-colors border-t border-l border-r ${
            activeTab === 'strike'
              ? 'bg-casino-800/90 text-gold-300 border-gold-600/50'
              : 'bg-casino-900/60 text-gold-500/60 border-gold-700/30 hover:text-gold-400'
          }`}
        >
          🔥 Strike
        </button>
        <button
          onClick={() => setActiveTab('sleep')}
          className={`px-3 sm:px-5 py-2 rounded-t-lg text-[11px] sm:text-xs font-cinzel font-bold uppercase tracking-wider transition-colors border-t border-l border-r ${
            activeTab === 'sleep'
              ? 'bg-casino-800/90 text-gold-300 border-gold-600/50'
              : 'bg-casino-900/60 text-gold-500/60 border-gold-700/30 hover:text-gold-400'
          }`}
        >
          💤 Sleep
        </button>
      </nav>

      {/* Main */}
      <main className={`flex flex-col items-center justify-center gap-4 sm:gap-6 px-3 sm:px-6 py-4 sm:py-6 mx-auto ${
        activeTab === 'roulette' ? 'max-w-3xl' : activeTab === 'sleep' ? 'max-w-3xl w-full' : activeTab === 'civs' ? 'max-w-7xl w-full' : 'max-w-6xl w-full'
      }`}>

        {activeTab === 'roulette' && (
          <>

        {/* ── Machine frame ── */}
        <div className="w-full rounded-2xl border border-gold-600/40
          bg-gradient-to-b from-casino-800/80 to-casino-900/80
          shadow-[0_0_60px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(200,168,75,0.3)]
          overflow-hidden">

          <div className="h-1 bg-gradient-to-r from-gold-700 via-gold-400 to-gold-700" />

          {/* Title row */}
          <div className="text-center pt-5 pb-4 px-6">
            <div className="flex items-center justify-center gap-3">
              <div className="flex-1 h-px bg-gradient-to-r from-transparent to-gold-600/40" />
              <span className="text-[10px] font-cinzel tracking-[0.3em] text-gold-500 uppercase">
                🎲 Fortune of War 🎲
              </span>
              <div className="flex-1 h-px bg-gradient-to-l from-transparent to-gold-600/40" />
            </div>
          </div>

          <div className="px-3 sm:px-4 pb-5 sm:pb-6 space-y-3 sm:space-y-4">

            {/* ── MAP reel ── */}
            <ReelSection label="🗺 Map">
              <SlotReel
                items={mapPool.map((m) => m.name)}
                targetIndex={mapIdx}
                isSpinning={isSpinning}
                spinDuration={REEL_SPIN_DURATIONS[0]}
                onStop={handleReelStop}
                className="w-full h-[145px] sm:h-[180px]"
                renderItem={(label, stopped) => {
                  const mapObj = mapPool.find((m) => m.name === label);
                  return (
                    <div className="flex flex-col items-center gap-3 sm:gap-[26px]">
                      <div className="flex items-center justify-center h-12 sm:h-16 w-full">
                        <span className={`text-center font-cinzel font-bold transition-all duration-300 leading-tight
                          ${stopped ? 'text-gold-300 text-xl sm:text-2xl' : 'text-gray-400 text-lg sm:text-xl blur-[0.5px]'}`}>
                          {label}
                        </span>
                      </div>
                      {mapObj && (
                        <img 
                          src={`/maps/${mapObj.id}.png`}
                          alt={label}
                          className={`object-cover rounded-md border border-gold-700/50 transition-all duration-300
                            ${stopped ? 'w-20 h-12 sm:w-24 sm:h-16 opacity-100 drop-shadow-[0_0_8px_rgba(200,168,75,0.3)]' : 'w-14 h-9 sm:w-16 sm:h-10 opacity-30 blur-[1px]'}`}
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      )}
                    </div>
                  );
                }}
              />
            </ReelSection>

            {/* ── VS divider ── */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gold-700/20" />
              <span className="text-[10px] text-gold-600/60 font-cinzel tracking-widest uppercase">vs</span>
              <div className="flex-1 h-px bg-gold-700/20" />
            </div>

            {/* ── Player reels (1 col mobile, 2 cols desktop) ── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {/* Player 1 */}
              <PlayerReel
                playerName={player1Name}
                onSetName={setPlayer1Name}
                civPool={p1CivPool}
                civTargetIdx={p1CivIdx}
                isSpinning={isSpinning}
                spinDuration={REEL_SPIN_DURATIONS[1]}
                onStop={handleReelStop}
                resultColor={resultP1Color}
              />
              {/* Player 2 */}
              <PlayerReel
                playerName={player2Name}
                onSetName={setPlayer2Name}
                civPool={p2CivPool}
                civTargetIdx={p2CivIdx}
                isSpinning={isSpinning}
                spinDuration={REEL_SPIN_DURATIONS[2]}
                onStop={handleReelStop}
                resultColor={resultP2Color}
              />
            </div>

            {/* ── Error ── */}
            <AnimatePresence>
              {spinError && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 px-4 py-3 rounded-lg
                    bg-red-900/40 border border-red-700/50 text-red-300 text-sm"
                >
                  <span>⚠</span>
                  <span>{spinError}. Check your settings.</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── Pull section ── */}
          <div className="border-t border-gold-700/30 bg-casino-950/60 px-6 py-5 space-y-5">
            {/* Tier selector + Spin count */}
            <div className="flex flex-wrap items-end justify-center gap-6">
              <div className="flex flex-col items-center gap-2">
                <span className="text-[10px] font-cinzel tracking-[0.25em] text-gold-500/70 uppercase">
                  Výber národov pre losovanie
                </span>
                <div className="inline-flex rounded-xl bg-casino-900/90 border border-gold-700/40 p-1 gap-1">
                  <button
                    type="button"
                    disabled={isSeriesActive}
                    onClick={() => setCivTier('strong')}
                    className={`px-4 py-2 rounded-lg text-xs font-cinzel font-bold uppercase tracking-wider transition-all ${
                      civTier === 'strong'
                        ? 'bg-gradient-to-b from-gold-400 to-gold-600 text-casino-950 shadow-[0_0_15px_rgba(200,168,75,0.4)]'
                        : 'text-gray-400 hover:text-white'
                    } ${isSeriesActive ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    ⚔️ Silné národy
                  </button>
                  <button
                    type="button"
                    disabled={isSeriesActive}
                    onClick={() => setCivTier('weak')}
                    className={`px-4 py-2 rounded-lg text-xs font-cinzel font-bold uppercase tracking-wider transition-all ${
                      civTier === 'weak'
                        ? 'bg-gradient-to-b from-gold-400 to-gold-600 text-casino-950 shadow-[0_0_15px_rgba(200,168,75,0.4)]'
                        : 'text-gray-400 hover:text-white'
                    } ${isSeriesActive ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    🛡️ Slabé národy
                  </button>
                </div>
              </div>

              {/* Spin count control */}
              <div className="flex flex-col items-center gap-2">
                <span className="text-[10px] font-cinzel tracking-[0.25em] text-gold-500/70 uppercase">
                  Počet točení
                </span>
                <div className="inline-flex items-center rounded-xl bg-casino-900/90 border border-gold-700/40 p-1 gap-1">
                  <button
                    type="button"
                    disabled={isSeriesActive || spinCount <= 1}
                    onClick={() => setSpinCount((c) => Math.max(1, c - 1))}
                    className="w-8 h-8 rounded-lg text-gold-300 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed font-bold"
                  >
                    −
                  </button>
                  <input
                    id="spin-count-input"
                    type="number"
                    min={1}
                    max={50}
                    disabled={isSeriesActive}
                    value={spinCount}
                    onChange={(e) => setSpinCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                    className="w-12 h-8 bg-transparent text-center font-cinzel font-bold text-sm text-gold-300 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    disabled={isSeriesActive || spinCount >= 50}
                    onClick={() => setSpinCount((c) => Math.min(50, c + 1))}
                    className="w-8 h-8 rounded-lg text-gold-300 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 sm:gap-6">
              <div className="hidden sm:block">
                <Lever onPull={handlePull} disabled={isSeriesActive} />
              </div>

              <motion.button
                id="pull-lever-btn"
                onClick={handlePull}
                disabled={isSeriesActive}
                whileHover={isSeriesActive ? {} : { scale: 1.03, y: -2 }}
                whileTap={isSeriesActive ? {} : { scale: 0.97 }}
                className={`relative w-full sm:w-auto px-6 sm:px-10 py-4 sm:py-5 rounded-2xl font-cinzel font-black text-lg sm:text-xl
                  tracking-[0.12em] sm:tracking-[0.15em] uppercase transition-all duration-300 overflow-hidden
                  ${isSeriesActive
                    ? 'bg-casino-800 text-gray-500 cursor-not-allowed border border-gray-700'
                    : 'bg-gradient-to-b from-gold-400 via-gold-500 to-gold-700 text-casino-950 cursor-pointer border-b-4 border-gold-800 shadow-[0_0_30px_rgba(200,168,75,0.5),0_8px_20px_rgba(0,0,0,0.5)]'
                  }`}
              >
                {!isSeriesActive && (
                  <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent rounded-2xl pointer-events-none" />
                )}
                <span className="relative z-10">
                  {isSeriesActive
                    ? totalSeriesSpins > 1
                      ? `⚔ Točenie ${currentSpinNumber} / ${totalSeriesSpins}...`
                      : '⚔ Spinning...'
                    : spinCount > 1
                      ? `🎲 Pull Lever (${spinCount}×)`
                      : '🎲 Pull Lever'}
                </span>
                {!isSeriesActive && spinPhase === 'idle' && (
                  <motion.div
                    className="absolute inset-0 rounded-2xl bg-gold-400/20"
                    animate={{ opacity: [0, 0.4, 0] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                )}
              </motion.button>

              <div className="hidden sm:block scale-x-[-1]">
                <Lever onPull={handlePull} disabled={isSeriesActive} />
              </div>
            </div>

            {/* Multi-spin series results */}
            {seriesResults.length > 0 && (
              <div className="mt-4 rounded-xl border border-gold-700/30 bg-casino-900/60 p-3">
                <div className="text-[10px] font-cinzel tracking-[0.2em] text-gold-400 uppercase mb-2 text-center">
                  Výsledky série ({seriesResults.length} / {totalSeriesSpins})
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {seriesResults.map((r, i) => (
                    <div
                      key={r.timestamp}
                      className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-casino-950/70 border border-white/5 text-xs"
                    >
                      <span className="text-gold-500 font-bold w-6">#{i + 1}</span>
                      <span className="text-gray-300 truncate flex-1">{r.map.name}</span>
                      <span className="font-semibold truncate" style={{ color: r.player1.color.hex }}>
                        {r.player1.civilization.name}
                      </span>
                      <span className="text-gray-600 text-[10px]">vs</span>
                      <span className="font-semibold truncate" style={{ color: r.player2.color.hex }}>
                        {r.player2.civilization.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="h-1 bg-gradient-to-r from-gold-700 via-gold-400 to-gold-700" />
        </div>
          </>
        )}

        {activeTab === 'stats' && <StatsPanel />}

        {activeTab === 'civs' && <CivStatsPanel />}

        {activeTab === 'strike' && <StrikePanel />}

        {activeTab === 'sleep' && <SleepScorePanel />}

      </main>

      <footer className="text-center pb-6 text-[10px] text-gray-600 font-cinzel tracking-wider mt-12">
        AoE IV Roulette • Anniversary Edition • Local App
      </footer>
    </div>
  );
}

// ── Helper components ─────────────────────────────────────────

function ReelSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] font-cinzel tracking-[0.25em] text-gold-500/70 uppercase mb-2 text-center">
        {label}
      </div>
      {children}
    </div>
  );
}


