// ============================================================
// AoE IV Roulette – Settings Panel Component
// Slide-out panel rendered via React Portal (fixes z-index stacking bug)
// ============================================================

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouletteStore } from '../store/useRouletteStore';
import CIVS from '../data/civilizations';
import MAPS from '../data/maps';
import type { CivTier } from '../types';

export function SettingsPanel() {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'civs' | 'maps' | 'rules'>('civs');

  const {
    player1Name, player2Name, setPlayer1Name, setPlayer2Name,
    strongCivIds, enabledMapIds,
    allowDuplicateCivs,
    setCivStrong, setAllStrongCivs, resetDefaultStrongCivs, toggleMap,
    setAllMaps,
    toggleAllowDuplicateCivs,
    settingsSyncStatus,
  } = useRouletteStore();

  // The modal is portalled directly to document.body to escape any parent
  // stacking context (e.g. header's z-10 creating a new stacking context that
  // would clip the panel below the main content's z-10).
  const modalContent = (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            style={{ zIndex: 1000 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />

          {/* Panel */}
          <motion.aside
            className={`fixed right-0 top-0 bottom-0 w-full ${activeTab === 'civs' ? 'max-w-2xl' : 'max-w-md'}
              bg-casino-950 border-l border-gold-700/40
              shadow-[-20px_0_60px_rgba(0,0,0,0.8)]
              flex flex-col transition-[max-width] duration-200`}
            style={{ zIndex: 1001 }}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          >
            {/* Panel Header */}
            <div className="flex items-center justify-between p-5 border-b border-gold-700/30 flex-shrink-0">
              <div>
                <h2 className="font-cinzel font-bold text-gold-300 text-lg tracking-wide">Settings</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {settingsSyncStatus === 'saving'
                    ? 'Ukladám na server...'
                    : settingsSyncStatus === 'saved'
                      ? 'Uložené na serveri ✓'
                      : settingsSyncStatus === 'error'
                        ? 'Uložené iba lokálne (chyba servera)'
                        : 'Automaticky synchronizované'}
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gold-700/30 flex-shrink-0">
              {(['civs', 'maps', 'rules'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-3 text-xs font-semibold tracking-widest uppercase transition-colors
                    ${activeTab === tab
                      ? 'text-gold-300 border-b-2 border-gold-400 bg-gold-900/20'
                      : 'text-gray-500 hover:text-gray-300'
                    }`}
                >
                  {tab === 'civs' ? '⚔ Civs' : tab === 'maps' ? '🗺 Maps' : '📋 Rules'}
                </button>
              ))}
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto">
              {activeTab === 'civs' && (
                <CivsTab
                  player1Name={player1Name}
                  player2Name={player2Name}
                  onSetPlayer1Name={setPlayer1Name}
                  onSetPlayer2Name={setPlayer2Name}
                  strongCivIds={strongCivIds}
                  onSetCivStrong={setCivStrong}
                  onSetAllStrong={setAllStrongCivs}
                  onResetDefaultStrong={resetDefaultStrongCivs}
                />
              )}
              {activeTab === 'maps' && (
                <MapsTab
                  enabledMapIds={enabledMapIds}
                  onToggle={toggleMap}
                  onSetAll={setAllMaps}
                />
              )}
              {activeTab === 'rules' && (
                <RulesTab
                  allowDuplicateCivs={allowDuplicateCivs}
                  onToggleDuplicates={toggleAllowDuplicateCivs}
                />
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {/* Settings Toggle Button */}
      <motion.button
        id="settings-toggle-btn"
        onClick={() => setOpen((o) => !o)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full
          bg-casino-800/80 border border-gold-700/40 text-gold-400
          hover:border-gold-500/70 hover:text-gold-300
          transition-colors text-sm font-semibold"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        Settings
      </motion.button>

      {/* Modal rendered at document.body level via Portal */}
      {createPortal(modalContent, document.body)}
    </>
  );
}

// ── Sub-tabs ──────────────────────────────────────────────────

interface CivsTabProps {
  player1Name: string;
  player2Name: string;
  onSetPlayer1Name: (name: string) => void;
  onSetPlayer2Name: (name: string) => void;
  strongCivIds: string[];
  onSetCivStrong: (civId: string, isStrong: boolean) => void;
  onSetAllStrong: (allStrong: boolean) => void;
  onResetDefaultStrong: () => void;
}

function CivsTab({
  player1Name, player2Name, onSetPlayer1Name, onSetPlayer2Name,
  strongCivIds, onSetCivStrong, onSetAllStrong, onResetDefaultStrong,
}: CivsTabProps) {
  const [draggedCivId, setDraggedCivId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<CivTier | null>(null);

  const strongCivs = CIVS.filter((c) => strongCivIds.includes(c.id));
  const weakCivs = CIVS.filter((c) => !strongCivIds.includes(c.id));

  const handleDragStart = (e: React.DragEvent, civId: string) => {
    setDraggedCivId(civId);
    e.dataTransfer.setData('text/plain', civId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, col: CivTier) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== col) setDragOverCol(col);
  };

  const handleDrop = (e: React.DragEvent, targetCol: CivTier) => {
    e.preventDefault();
    const civId = e.dataTransfer.getData('text/plain') || draggedCivId;
    if (civId) {
      onSetCivStrong(civId, targetCol === 'strong');
    }
    setDraggedCivId(null);
    setDragOverCol(null);
  };

  const handleDragEnd = () => {
    setDraggedCivId(null);
    setDragOverCol(null);
  };

  return (
    <div className="p-4 space-y-4">
      {/* Player Names */}
      <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-casino-900/60 border border-white/5">
        <div>
          <div className="text-[10px] text-blue-400/70 uppercase tracking-wider mb-1">Hráč 1</div>
          <PlayerNameInput
            value={player1Name}
            onChange={onSetPlayer1Name}
            accentClass="text-blue-300 border-blue-700/50 focus:border-blue-400"
            placeholder="Dušan"
            id="player1-name-input"
          />
        </div>
        <div>
          <div className="text-[10px] text-red-400/70 uppercase tracking-wider mb-1">Hráč 2</div>
          <PlayerNameInput
            value={player2Name}
            onChange={onSetPlayer2Name}
            accentClass="text-red-300 border-red-700/50 focus:border-red-400"
            placeholder="Michal"
            id="player2-name-input"
          />
        </div>
      </div>

      {/* Hint + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-casino-900/70 border border-gold-700/30 text-[11px]">
        <span className="text-gray-300">
          Chyť a pusť národ myšou medzi stĺpcami (alebo použi šípku)
        </span>
        <div className="flex gap-2 flex-shrink-0">
          <button onClick={onResetDefaultStrong} className="text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold uppercase">Predvolené (17/7)</button>
          <span className="text-gray-600">|</span>
          <button onClick={() => onSetAllStrong(true)} className="text-[10px] text-gold-400 hover:text-gold-300 font-semibold uppercase">Všetky silné</button>
          <span className="text-gray-600">|</span>
          <button onClick={() => onSetAllStrong(false)} className="text-[10px] text-gray-400 hover:text-gray-200 font-semibold uppercase">Všetky slabé</button>
        </div>
      </div>

      {/* 2-Column Drag & Drop Table */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
        {/* Left Column: Strong Civs */}
        <CivDropColumn
          title="⚔️ Silné národy"
          count={strongCivs.length}
          tier="strong"
          civs={strongCivs}
          isDragOver={dragOverCol === 'strong'}
          draggedCivId={draggedCivId}
          onDragOver={(e) => handleDragOver(e, 'strong')}
          onDragLeave={() => setDragOverCol((c) => (c === 'strong' ? null : c))}
          onDrop={(e) => handleDrop(e, 'strong')}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onMove={(civId) => onSetCivStrong(civId, false)}
        />

        {/* Right Column: Weak Civs */}
        <CivDropColumn
          title="🛡️ Slabé národy"
          count={weakCivs.length}
          tier="weak"
          civs={weakCivs}
          isDragOver={dragOverCol === 'weak'}
          draggedCivId={draggedCivId}
          onDragOver={(e) => handleDragOver(e, 'weak')}
          onDragLeave={() => setDragOverCol((c) => (c === 'weak' ? null : c))}
          onDrop={(e) => handleDrop(e, 'weak')}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onMove={(civId) => onSetCivStrong(civId, true)}
        />
      </div>
    </div>
  );
}

interface CivDropColumnProps {
  title: string;
  count: number;
  tier: CivTier;
  civs: typeof CIVS;
  isDragOver: boolean;
  draggedCivId: string | null;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onDragStart: (e: React.DragEvent, civId: string) => void;
  onDragEnd: () => void;
  onMove: (civId: string) => void;
}

function CivDropColumn({
  title, count, tier, civs, isDragOver, draggedCivId,
  onDragOver, onDragLeave, onDrop, onDragStart, onDragEnd, onMove,
}: CivDropColumnProps) {
  const isStrong = tier === 'strong';
  return (
    <div
      data-testid={`civ-column-${tier}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`rounded-xl border p-2.5 min-h-[180px] sm:min-h-[320px] transition-colors ${
        isDragOver
          ? isStrong
            ? 'border-gold-400 bg-gold-500/10 border-dashed'
            : 'border-slate-400 bg-slate-500/10 border-dashed'
          : isStrong
            ? 'border-gold-700/40 bg-casino-900/50'
            : 'border-slate-700/40 bg-casino-900/40'
      }`}
    >
      <div className="flex items-center justify-between px-1.5 pb-2 mb-2 border-b border-white/10">
        <span className={`text-xs font-cinzel font-bold uppercase tracking-wider ${
          isStrong ? 'text-gold-300' : 'text-slate-300'
        }`}>
          {title}
        </span>
        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
          isStrong ? 'bg-gold-500/20 text-gold-300' : 'bg-slate-700/60 text-slate-300'
        }`}>
          {count}
        </span>
      </div>

      {civs.length === 0 ? (
        <div className="text-center text-xs text-gray-500 py-10 px-2">
          Presuň sem národ myšou
        </div>
      ) : (
        <div className="space-y-1">
          {civs.map((civ) => {
            const isDragging = draggedCivId === civ.id;
            return (
              <div
                key={civ.id}
                draggable
                onDragStart={(e) => onDragStart(e, civ.id)}
                onDragEnd={onDragEnd}
                className={`group flex items-center gap-2 px-2.5 py-2 rounded-lg border cursor-grab active:cursor-grabbing select-none transition-all ${
                  isDragging
                    ? 'opacity-40 scale-95 border-gold-400/60 bg-casino-800'
                    : isStrong
                      ? 'border-gold-700/20 bg-casino-950/70 hover:border-gold-500/50 hover:bg-casino-800/80'
                      : 'border-white/5 bg-casino-950/60 hover:border-slate-500/50 hover:bg-casino-800/70'
                }`}
              >
                <span className="text-gray-600 text-xs flex-shrink-0" title="Chyť a presuň">⋮⋮</span>
                <span className="text-xs font-medium text-white leading-tight truncate flex-1">
                  {civ.name}
                </span>
                <button
                  type="button"
                  onClick={() => onMove(civ.id)}
                  title={isStrong ? 'Presunúť do slabých' : 'Presunúť do silných'}
                  className="text-sm sm:text-xs text-gray-400 hover:text-gold-300 min-w-[32px] min-h-[32px] sm:min-w-0 sm:min-h-0 flex items-center justify-center px-1.5 py-1 rounded bg-white/5 sm:bg-transparent opacity-100 sm:opacity-70 sm:group-hover:opacity-100 transition-opacity flex-shrink-0"
                >
                  {isStrong ? '→' : '←'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface PlayerNameInputProps {
  value: string;
  onChange: (v: string) => void;
  accentClass: string;
  placeholder: string;
  id: string;
}

function PlayerNameInput({ value, onChange, accentClass, placeholder, id }: PlayerNameInputProps) {
  return (
    <input
      id={id}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      maxLength={20}
      className={`bg-transparent border-b font-cinzel font-bold text-sm tracking-wide
        outline-none transition-colors w-full max-w-[160px]
        ${accentClass}`}
    />
  );
}

interface MapsTabProps {
  enabledMapIds: string[];
  onToggle: (id: string) => void;
  onSetAll: (enabled: boolean) => void;
}

function MapsTab({ enabledMapIds, onToggle, onSetAll }: MapsTabProps) {
  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-cinzel font-bold text-gold-300">Available Maps</h3>
        <div className="flex gap-2">
          <button onClick={() => onSetAll(true)} className="text-[10px] text-gold-500 hover:text-gold-300 font-semibold uppercase">All</button>
          <span className="text-gray-600">|</span>
          <button onClick={() => onSetAll(false)} className="text-[10px] text-gray-500 hover:text-gray-300 font-semibold uppercase">None</button>
        </div>
      </div>

      {(['land', 'hybrid', 'water'] as const).map((type) => {
        const typeMaps = MAPS.filter((m) => m.type === type);
        const typeLabels = { land: '⛰ Land Maps', hybrid: '💧 Hybrid Maps', water: '🌊 Water Maps' };
        return (
          <div key={type} className="mb-5">
            <div className="text-[10px] font-semibold tracking-widest uppercase text-gold-600/80 mb-2">
              {typeLabels[type]}
            </div>
            <div className="space-y-0.5">
              {typeMaps.map((map) => {
                const checked = enabledMapIds.includes(map.id);
                return (
                  <label
                    key={map.id}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer
                      hover:bg-white/5 transition-colors select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggle(map.id)}
                      className="w-4 h-4 cursor-pointer flex-shrink-0"
                    />
                    <span className={`text-sm transition-colors
                      ${checked ? 'text-white' : 'text-gray-500'}`}>
                      {map.name}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface RulesTabProps {
  allowDuplicateCivs: boolean;
  onToggleDuplicates: () => void;
}

function RulesTab({ allowDuplicateCivs, onToggleDuplicates }: RulesTabProps) {
  return (
    <div className="p-4 space-y-4">
      <h3 className="text-sm font-cinzel font-bold text-gold-300 mb-4">Game Rules</h3>

      <ToggleRow
        id="allow-duplicate-civs-toggle"
        label="Allow Duplicate Civilizations"
        description="Both players may be assigned the same civilization"
        checked={allowDuplicateCivs}
        onChange={onToggleDuplicates}
      />
    </div>
  );
}

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}

function ToggleRow({ id, label, description, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-start gap-4 p-3 rounded-xl bg-casino-900/60 border border-white/5">
      {/* Native checkbox hidden, custom toggle visual */}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`relative flex-shrink-0 w-11 h-6 rounded-full transition-colors duration-200 mt-0.5 cursor-pointer
          ${checked ? 'bg-gold-500' : 'bg-gray-700'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200
            ${checked ? 'translate-x-5' : 'translate-x-0'}`}
        />
      </button>
      <div className="flex-1">
        <div className="text-sm font-semibold text-white">{label}</div>
        <div className="text-xs text-gray-500 mt-0.5">{description}</div>
      </div>
    </div>
  );
}
