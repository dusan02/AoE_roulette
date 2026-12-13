// ============================================================
// Sleep Score – Zustand Store
// Scores synced via API (Neon Postgres), not persisted to localStorage.
// ============================================================

import { create } from 'zustand';
import type { SleepScore, SleepPlayer } from '../types';
import {
  fetchSleepScores,
  createSleepScore as apiCreateSleepScore,
  updateSleepScore as apiUpdateSleepScore,
  deleteSleepScore as apiDeleteSleepScore,
} from '../lib/api';
import { buildSleepScoreId } from '../utils/week';

interface SleepScoreState {
  /** All saved scores, keyed by id */
  scores: SleepScore[];
  /** Whether scores are loading from the API */
  loading: boolean;
  /** Sync error message (if an API call fails) */
  syncError: string | null;
  /** Per-row saving state, keyed by score id */
  savingIds: Record<string, boolean>;
  /** Per-row error messages, keyed by score id */
  rowErrors: Record<string, string>;

  // ── Actions ───────────────────────────────────────────────
  loadScores: () => Promise<void>;
  saveScore: (weekStartDate: string, dayOfWeek: number, player: SleepPlayer, score: number) => Promise<boolean>;
  updateScore: (id: string, score: number) => Promise<boolean>;
  deleteScore: (id: string) => Promise<boolean>;
  clearRowError: (id: string) => void;
}

export const useSleepScoreStore = create<SleepScoreState>()((set) => ({
  scores: [],
  loading: false,
  syncError: null,
  savingIds: {},
  rowErrors: {},

  loadScores: async () => {
    set({ loading: true, syncError: null });
    try {
      const scores = await fetchSleepScores();
      set({ scores, loading: false });
    } catch (err) {
      set({
        loading: false,
        syncError: err instanceof Error ? err.message : 'Nepodarilo sa načítať sleep scores.',
      });
    }
  },

  saveScore: async (weekStartDate, dayOfWeek, player, score) => {
    const id = buildSleepScoreId(weekStartDate, player, dayOfWeek);
    set((s) => {
      const savingIds = { ...s.savingIds, [id]: true };
      const rowErrors = { ...s.rowErrors };
      delete rowErrors[id];
      return { savingIds, rowErrors };
    });

    const payload: SleepScore = { id, weekStartDate, dayOfWeek, player, score };

    try {
      const saved = await apiCreateSleepScore(payload);
      set((s) => {
        const exists = s.scores.some((x) => x.id === saved.id);
        const scores = exists
          ? s.scores.map((x) => (x.id === saved.id ? saved : x))
          : [...s.scores, saved];
        const savingIds = { ...s.savingIds };
        delete savingIds[id];
        const rowErrors = { ...s.rowErrors };
        delete rowErrors[id];
        return { scores, savingIds, rowErrors };
      });
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Nepodarilo sa uložiť sleep score.';
      set((s) => {
        const savingIds = { ...s.savingIds };
        delete savingIds[id];
        return {
          savingIds,
          rowErrors: { ...s.rowErrors, [id]: msg },
        };
      });
      return false;
    }
  },

  updateScore: async (id, score) => {
    set((s) => {
      const savingIds = { ...s.savingIds, [id]: true };
      const rowErrors = { ...s.rowErrors };
      delete rowErrors[id];
      return { savingIds, rowErrors };
    });

    try {
      const saved = await apiUpdateSleepScore(id, score);
      set((s) => {
        const scores = s.scores.map((x) => (x.id === saved.id ? saved : x));
        const savingIds = { ...s.savingIds };
        delete savingIds[id];
        const rowErrors = { ...s.rowErrors };
        delete rowErrors[id];
        return { scores, savingIds, rowErrors };
      });
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Nepodarilo sa upraviť sleep score.';
      set((s) => {
        const savingIds = { ...s.savingIds };
        delete savingIds[id];
        return {
          savingIds,
          rowErrors: { ...s.rowErrors, [id]: msg },
        };
      });
      return false;
    }
  },

  deleteScore: async (id) => {
    set((s) => {
      const savingIds = { ...s.savingIds, [id]: true };
      const rowErrors = { ...s.rowErrors };
      delete rowErrors[id];
      return { savingIds, rowErrors };
    });

    try {
      await apiDeleteSleepScore(id);
      set((s) => {
        const scores = s.scores.filter((x) => x.id !== id);
        const savingIds = { ...s.savingIds };
        delete savingIds[id];
        return { scores, savingIds };
      });
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Nepodarilo sa vymazať sleep score.';
      set((s) => {
        const savingIds = { ...s.savingIds };
        delete savingIds[id];
        return {
          savingIds,
          rowErrors: { ...s.rowErrors, [id]: msg },
        };
      });
      return false;
    }
  },

  clearRowError: (id) =>
    set((s) => {
      const rowErrors = { ...s.rowErrors };
      delete rowErrors[id];
      return { rowErrors };
    }),
}));
