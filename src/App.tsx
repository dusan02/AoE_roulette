// ============================================================
// AoE IV Roulette – App Root
// ============================================================

import { useEffect } from 'react';
import { MainPage } from './pages/MainPage';
import { useRouletteStore } from './store/useRouletteStore';

export default function App() {
  const loadMatches = useRouletteStore((s) => s.loadMatches);

  // Load matches from API on mount
  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  return <MainPage />;
}
