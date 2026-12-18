// ============================================================
// AoE IV Roulette – App Root
// ============================================================

import { useEffect } from 'react';
import { MainPage } from './pages/MainPage';
import { useRouletteStore } from './store/useRouletteStore';

export default function App() {
  const loadMatches = useRouletteStore((s) => s.loadMatches);
  const loadSettings = useRouletteStore((s) => s.loadSettings);

  // Load shared matches & settings from API on mount
  useEffect(() => {
    loadMatches();
    loadSettings();
  }, [loadMatches, loadSettings]);

  return <MainPage />;
}
