// ============================================================
// AoE IV Roulette – Zustand Store
// Settings persisted to localStorage; matchHistory synced via API
// ============================================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import CIVS from '../data/civilizations';
import MAPS from '../data/maps';
import PLAYER_COLORS from '../data/colors';
import { generateResult, getCivPool } from '../utils/roulette';
import type { AppSettings, CivTier, MatchRecord, RouletteResult, SpinPhase } from '../types';
import {
  fetchMatches,
  createMatch as apiCreateMatch,
  updateMatch as apiUpdateMatch,
  deleteMatch as apiDeleteMatch,
  fetchSettings,
  saveSettings,
} from '../lib/api';

// Default strong civilizations (all others are weak)
const defaultStrongCivIds = [
  'abbasid-dynasty',
  'chinese',
  'english',
  'french',
  'holy-roman-empire',
  'byzantines',
  'japanese',
  'ayyubids',
  'zhu-xis-legacy',
  'house-of-lancaster',
  'knights-templar',
  'golden-horde',
  'sengoku-daimyo',
  'tughlaq-dynasty',
  'jin-dynasty',
  'scots',
  'vikings',
];
const defaultEnabledMapIds = MAPS.map((m) => m.id);

interface RouletteState extends AppSettings {
  // Player display names
  player1Name: string;
  player2Name: string;

  // Current spin result
  result: RouletteResult | null;
  // Spin animation phase
  spinPhase: SpinPhase;
  // Last spin error message (e.g., not enough civs/maps)
  spinError: string | null;

  // Match history for statistics (synced with API, NOT persisted to localStorage)
  matchHistory: MatchRecord[];
  // Whether match history is currently loading from the API
  matchesLoading: boolean;
  // Sync error message (if API call fails)
  syncError: string | null;
  // Pending draft match (created after a spin, awaiting winner selection)
  pendingMatch: MatchRecord | null;

  // ── Actions ───────────────────────────────────────────────
  spin: () => void;
  setSpinPhase: (phase: SpinPhase) => void;
  clearError: () => void;
  recordMatch: (winner: 'player1' | 'player2') => void;
  createPendingMatch: () => void;
  clearPendingMatch: () => void;
  addMatch: (match: MatchRecord) => void;
  updateMatch: (match: MatchRecord) => void;
  deleteMatch: (id: string) => void;
  clearHistory: () => void;

  // API sync actions
  loadMatches: () => Promise<void>;
  loadSettings: () => Promise<void>;
  settingsSyncStatus: 'idle' | 'saving' | 'saved' | 'error';

  // Player name actions
  setPlayer1Name: (name: string) => void;
  setPlayer2Name: (name: string) => void;

  // Settings actions
  setCivTier: (tier: CivTier) => void;
  setCivStrong: (civId: string, isStrong: boolean) => void;
  toggleStrongCiv: (civId: string) => void;
  setAllStrongCivs: (allStrong: boolean) => void;
  resetDefaultStrongCivs: () => void;
  toggleMap: (mapId: string) => void;
  setAllMaps: (enabled: boolean) => void;
  toggleAllowDuplicateCivs: () => void;
  toggleMuted: () => void;
}

let settingsSaveTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleSettingsSync(
  get: () => RouletteState,
  set: (partial: Partial<RouletteState>) => void
) {
  set({ settingsSyncStatus: 'saving' });
  if (settingsSaveTimer) clearTimeout(settingsSaveTimer);
  settingsSaveTimer = setTimeout(() => {
    const s = get();
    saveSettings({
      player1Name: s.player1Name,
      player2Name: s.player2Name,
      strongCivIds: s.strongCivIds,
      civTier: s.civTier,
      enabledMapIds: s.enabledMapIds,
      allowDuplicateCivs: s.allowDuplicateCivs,
    })
      .then(() => set({ settingsSyncStatus: 'saved' }))
      .catch((err) => {
        console.error('[saveSettings] API sync failed:', err);
        set({ settingsSyncStatus: 'error' });
      });
  }, 250);
}

export const useRouletteStore = create<RouletteState>()(
  persist(
    (set, get) => ({
      // ── Initial Settings ──────────────────────────────────
      player1Name: 'Dušan',
      player2Name: 'Michal',
      strongCivIds: defaultStrongCivIds,
      civTier: 'strong',
      enabledMapIds: defaultEnabledMapIds,
      allowDuplicateCivs: false,
      muted: false,
      settingsSyncStatus: 'idle',

      // ── Initial UI State ──────────────────────────────────
      result: null,
      spinPhase: 'idle',
      spinError: null,

      // ── Match History (API-synced) ────────────────────────
      matchHistory: [],
      matchesLoading: false,
      syncError: null,
      pendingMatch: null,

      loadMatches: async () => {
        set({ matchesLoading: true, syncError: null });
        try {
          const matches = await fetchMatches();
          set({ matchHistory: matches, matchesLoading: false });
        } catch (err) {
          set({
            matchesLoading: false,
            syncError: err instanceof Error ? err.message : 'Nepodarilo sa načítať zápasy.',
          });
        }
      },

      loadSettings: async () => {
        try {
          const remote = await fetchSettings();
          if (!remote) return;
          const validCivIds = new Set(CIVS.map((c) => c.id));
          const validMapIds = new Set(MAPS.map((m) => m.id));
          set((s) => ({
            player1Name: remote.player1Name || s.player1Name,
            player2Name: remote.player2Name || s.player2Name,
            strongCivIds: Array.isArray(remote.strongCivIds)
              ? remote.strongCivIds.filter((id) => validCivIds.has(id))
              : s.strongCivIds,
            civTier: remote.civTier === 'strong' || remote.civTier === 'weak' ? remote.civTier : s.civTier,
            enabledMapIds: Array.isArray(remote.enabledMapIds)
              ? remote.enabledMapIds.filter((id) => validMapIds.has(id))
              : s.enabledMapIds,
            allowDuplicateCivs:
              typeof remote.allowDuplicateCivs === 'boolean'
                ? remote.allowDuplicateCivs
                : s.allowDuplicateCivs,
            settingsSyncStatus: 'saved',
          }));
        } catch (err) {
          console.warn('[loadSettings] Falling back to localStorage:', err);
        }
      },

      createPendingMatch: () => {
        const state = get();
        if (!state.result) return;
        const r = state.result;
        const record: MatchRecord = {
          id: `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          date: new Date().toISOString(),
          mapId: r.map.id,
          player1CivId: r.player1.civilization.id,
          player1ColorId: r.player1.color.id,
          player2CivId: r.player2.civilization.id,
          player2ColorId: r.player2.color.id,
          winner: 'player1',
        };
        set({ pendingMatch: record });
      },

      clearPendingMatch: () => set({ pendingMatch: null }),

      recordMatch: (winner) => {
        const state = get();
        if (!state.result) return;
        const r = state.result;
        const record: MatchRecord = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          date: new Date().toISOString(),
          mapId: r.map.id,
          player1CivId: r.player1.civilization.id,
          player1ColorId: r.player1.color.id,
          player2CivId: r.player2.civilization.id,
          player2ColorId: r.player2.color.id,
          winner,
        };
        // Optimistic local update
        set((s) => ({ matchHistory: [record, ...s.matchHistory], pendingMatch: null }));
        // Sync to API
        apiCreateMatch(record).catch((err) => {
          console.error('[recordMatch] API sync failed:', err);
          set({ syncError: 'Zápas sa uložil lokálne, ale nepodarilo sa synchronizovať so serverom.' });
        });
      },

      addMatch: (match) => {
        // Optimistic local update
        set((s) => ({ matchHistory: [match, ...s.matchHistory] }));
        // Sync to API
        apiCreateMatch(match).catch((err) => {
          console.error('[addMatch] API sync failed:', err);
          set({ syncError: 'Zápas sa uložil lokálne, ale nepodarilo sa synchronizovať so serverom.' });
        });
      },

      updateMatch: (match) => {
        // Optimistic local update
        set((s) => ({
          matchHistory: s.matchHistory.map((m) => (m.id === match.id ? match : m)),
        }));
        // Sync to API
        apiUpdateMatch(match).catch((err) => {
          console.error('[updateMatch] API sync failed:', err);
          set({ syncError: 'Zápas sa upravil lokálne, ale nepodarilo sa synchronizovať so serverom.' });
        });
      },

      deleteMatch: (id) => {
        // Optimistic local update
        set((s) => ({ matchHistory: s.matchHistory.filter((m) => m.id !== id) }));
        // Sync to API
        apiDeleteMatch(id).catch((err) => {
          console.error('[deleteMatch] API sync failed:', err);
          set({ syncError: 'Zápas sa vymazal lokálne, ale nepodarilo sa synchronizovať so serverom.' });
        });
      },

      clearHistory: () => {
        // Delete all matches via API, then clear local state
        const matches = get().matchHistory;
        set({ matchHistory: [] });
        Promise.all(matches.map((m) => apiDeleteMatch(m.id))).catch((err) => {
          console.error('[clearHistory] API sync failed:', err);
          set({ syncError: 'Nepodarilo sa vymazať históriu zo servera.' });
        });
      },

      // ── Spin Action ───────────────────────────────────────
      spin: () => {
        const state = get();
        if (state.spinPhase === 'spinning' || state.spinPhase === 'stopping') return;

        const civPool = getCivPool(CIVS, state.strongCivIds, state.civTier);
        const enabledMaps = MAPS.filter((m) => state.enabledMapIds.includes(m.id));

        try {
          const result = generateResult({
            enabledMaps,
            player1Civs: civPool,
            player2Civs: civPool,
            allColors: PLAYER_COLORS,
            allowDuplicateCivs: state.allowDuplicateCivs,
            civTier: state.civTier,
          });
          set({ result, spinPhase: 'spinning', spinError: null });
        } catch (err) {
          set({ spinError: err instanceof Error ? err.message : 'Unknown error', spinPhase: 'idle' });
        }
      },

      setSpinPhase: (phase) => set({ spinPhase: phase }),
      clearError: () => set({ spinError: null }),

      // ── Player Name Actions ───────────────────────────────
      setPlayer1Name: (name) => {
        set({ player1Name: name || 'Dušan' });
        scheduleSettingsSync(get, set);
      },
      setPlayer2Name: (name) => {
        set({ player2Name: name || 'Michal' });
        scheduleSettingsSync(get, set);
      },

      // ── Settings Toggles ──────────────────────────────────
      setCivTier: (tier) => {
        set({ civTier: tier, spinError: null });
        scheduleSettingsSync(get, set);
      },

      setCivStrong: (civId, isStrong) => {
        set((state) => ({
          strongCivIds: isStrong
            ? state.strongCivIds.includes(civId)
              ? state.strongCivIds
              : [...state.strongCivIds, civId]
            : state.strongCivIds.filter((id) => id !== civId),
          spinError: null,
        }));
        scheduleSettingsSync(get, set);
      },

      toggleStrongCiv: (civId) => {
        set((state) => ({
          strongCivIds: state.strongCivIds.includes(civId)
            ? state.strongCivIds.filter((id) => id !== civId)
            : [...state.strongCivIds, civId],
          spinError: null,
        }));
        scheduleSettingsSync(get, set);
      },

      setAllStrongCivs: (allStrong) => {
        set({ strongCivIds: allStrong ? CIVS.map((c) => c.id) : [], spinError: null });
        scheduleSettingsSync(get, set);
      },

      resetDefaultStrongCivs: () => {
        set({ strongCivIds: defaultStrongCivIds, spinError: null });
        scheduleSettingsSync(get, set);
      },

      toggleMap: (mapId) => {
        set((state) => ({
          enabledMapIds: state.enabledMapIds.includes(mapId)
            ? state.enabledMapIds.filter((id) => id !== mapId)
            : [...state.enabledMapIds, mapId],
        }));
        scheduleSettingsSync(get, set);
      },

      setAllMaps: (enabled) => {
        set({ enabledMapIds: enabled ? MAPS.map((m) => m.id) : [] });
        scheduleSettingsSync(get, set);
      },

      toggleAllowDuplicateCivs: () => {
        set((state) => ({ allowDuplicateCivs: !state.allowDuplicateCivs }));
        scheduleSettingsSync(get, set);
      },

      toggleMuted: () => set((state) => ({ muted: !state.muted })),
    }),
    {
      name: 'aoe4-roulette-settings',
      storage: createJSONStorage(() => localStorage),
      version: 5,
      // Only persist settings and names — matchHistory is now API-synced
      partialize: (state) => ({
        player1Name: state.player1Name,
        player2Name: state.player2Name,
        strongCivIds: state.strongCivIds,
        civTier: state.civTier,
        enabledMapIds: state.enabledMapIds,
        allowDuplicateCivs: state.allowDuplicateCivs,
        muted: state.muted,
      }),
      migrate: (persisted: unknown, version: number) => {
        const s = (persisted ?? {}) as Record<string, unknown>;
        // v1 -> v2: replace old default names with Dušan / Michal
        if (version < 2) {
          if (s.player1Name === 'Player 1' || s.player1Name === undefined) s.player1Name = 'Dušan';
          if (s.player2Name === 'Player 2' || s.player2Name === undefined) s.player2Name = 'Michal';
        }
        // v2 -> v3: matchHistory moved to API — remove from localStorage
        if (version < 3) {
          delete s.matchHistory;
        }
        // v3 -> v5: unified strongCivIds list
        if (version < 5) {
          s.strongCivIds = Array.isArray(s.strongCivIds)
            ? s.strongCivIds
            : Array.isArray(s.player1EnabledCivIds) && version >= 4
              ? s.player1EnabledCivIds
              : defaultStrongCivIds;
          delete s.player1EnabledCivIds;
          delete s.player2EnabledCivIds;
        }
        return s;
      },
    }
  )
);
