// Frontend API client for matches + sleep scores
import type { MatchRecord, SleepScore } from '../types';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`API unavailable (expected JSON, got ${contentType || 'unknown'})`);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data as T;
}

// ── Matches ───────────────────────────────────────────

export async function fetchMatches(): Promise<MatchRecord[]> {
  const data = await request<{ matches?: MatchRecord[] }>('/api/matches');
  return data.matches ?? [];
}

export async function createMatch(match: MatchRecord): Promise<MatchRecord> {
  const data = await request<{ match: MatchRecord }>('/api/matches', {
    method: 'POST',
    body: JSON.stringify(match),
  });
  return data.match;
}

export async function updateMatch(match: MatchRecord): Promise<MatchRecord> {
  const data = await request<{ match: MatchRecord }>(`/api/matches/${match.id}`, {
    method: 'PUT',
    body: JSON.stringify(match),
  });
  return data.match;
}

export async function deleteMatch(id: string): Promise<void> {
  await request<{ ok: boolean }>(`/api/matches/${id}`, {
    method: 'DELETE',
  });
}

// ── Sleep Scores ──────────────────────────────────────

export async function fetchSleepScores(): Promise<SleepScore[]> {
  const data = await request<{ scores: SleepScore[] }>('/api/sleep-scores');
  return data.scores;
}

export async function createSleepScore(score: SleepScore): Promise<SleepScore> {
  const data = await request<{ score: SleepScore }>('/api/sleep-scores', {
    method: 'POST',
    body: JSON.stringify(score),
  });
  return data.score;
}

export async function updateSleepScore(id: string, score: number): Promise<SleepScore> {
  const data = await request<{ score: SleepScore }>(`/api/sleep-scores/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ score }),
  });
  return data.score;
}

export async function deleteSleepScore(id: string): Promise<void> {
  await request<{ ok: boolean }>(`/api/sleep-scores/${id}`, { method: 'DELETE' });
}

// ── Shared Settings ───────────────────────────────────

export interface RemoteSettings {
  player1Name?: string;
  player2Name?: string;
  strongCivIds?: string[];
  civTier?: 'strong' | 'weak';
  enabledMapIds?: string[];
  allowDuplicateCivs?: boolean;
}

export async function fetchSettings(): Promise<RemoteSettings | null> {
  const data = await request<{ settings?: RemoteSettings | null }>('/api/settings');
  return data.settings ?? null;
}

export async function saveSettings(settings: RemoteSettings): Promise<RemoteSettings> {
  const data = await request<{ settings: RemoteSettings }>('/api/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
  return data.settings;
}
