// ============================================================
// AoE IV Roulette – Match History Section
// Search & filter bar + monthly collapsible accordions + inline edit
// ============================================================

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouletteStore } from '../store/useRouletteStore';
import {
  civById,
  formatDate,
  formatDateForInput,
  formatMatchCount,
  getMonthKey,
  groupMatchesByMonth,
  mapById,
  SORTED_CIVS,
  SORTED_MAPS,
} from '../utils/matchStats';
import type { MatchRecord } from '../types';

const defaultCiv = SORTED_CIVS[0];
const defaultCiv2 = SORTED_CIVS[1] ?? SORTED_CIVS[0];
const defaultMap = SORTED_MAPS[0];

const emptyMatch = (): MatchRecord => ({
  id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  date: new Date().toISOString(),
  mapId: defaultMap.id,
  player1CivId: defaultCiv.id,
  player1ColorId: '',
  player2CivId: defaultCiv2.id,
  player2ColorId: '',
  winner: 'player1',
});

type CivPlayerScope = 'any' | 'player1' | 'player2';
type WinnerFilter = 'all' | 'player1' | 'player2';

export function MatchHistorySection() {
  const {
    matchHistory,
    player1Name,
    player2Name,
    pendingMatch,
    clearPendingMatch,
    addMatch,
    updateMatch,
    matchesLoading,
    syncError,
    loadMatches,
  } = useRouletteStore();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<MatchRecord | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  // Collapsible monthly bars (current month expanded by default)
  const [currentMonthKey] = useState(() => getMonthKey(new Date().toISOString()));
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCivId, setFilterCivId] = useState('');
  const [filterCivScope, setFilterCivScope] = useState<CivPlayerScope>('any');
  const [filterMapId, setFilterMapId] = useState('');
  const [filterWinner, setFilterWinner] = useState<WinnerFilter>('all');

  // Import state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const importMatches = async (matches: MatchRecord[]) => {
    setImportMsg(`Importujem ${matches.length} zápasov…`);
    let imported = 0;
    for (const m of matches) {
      if (matchHistory.some((existing) => existing.id === m.id)) continue;
      addMatch(m);
      imported++;
    }
    setImportMsg(`Hotovo! Importovaných ${imported} z ${matches.length} zápasov.`);
    setTimeout(() => loadMatches(), 500);
    setTimeout(() => setImportMsg(null), 5000);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = String(ev.target?.result || '');
        const data = JSON.parse(text);
        const matches: MatchRecord[] = Array.isArray(data) ? data : data.matchHistory ?? data.matches ?? [];
        if (matches.length === 0) {
          setImportMsg('Súbor neobsahuje žiadne platné zápasy.');
          return;
        }
        importMatches(matches);
      } catch {
        setImportMsg('Nepodarilo sa načítať súbor – nie je platný JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // When a pending match arrives from a spin, open it as an editable draft row
  useEffect(() => {
    if (pendingMatch) {
      setIsAdding(true);
      setDraft({ ...pendingMatch });
      setEditingId(null);
    }
  }, [pendingMatch]);

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    filterCivId !== '' ||
    filterMapId !== '' ||
    filterWinner !== 'all';

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matchHistory.filter((m) => {
      if (filterWinner !== 'all' && m.winner !== filterWinner) return false;
      if (filterMapId && m.mapId !== filterMapId) return false;
      if (filterCivId) {
        if (filterCivScope === 'player1' && m.player1CivId !== filterCivId) return false;
        if (filterCivScope === 'player2' && m.player2CivId !== filterCivId) return false;
        if (
          filterCivScope === 'any' &&
          m.player1CivId !== filterCivId &&
          m.player2CivId !== filterCivId
        ) {
          return false;
        }
      }
      if (q) {
        const mapName = (mapById(m.mapId)?.name ?? m.mapId).toLowerCase();
        const p1Civ = (civById(m.player1CivId)?.name ?? m.player1CivId).toLowerCase();
        const p2Civ = (civById(m.player2CivId)?.name ?? m.player2CivId).toLowerCase();
        const winnerName = (m.winner === 'player1' ? player1Name : player2Name).toLowerCase();
        const dateStr = formatDate(m.date).toLowerCase();
        if (
          !mapName.includes(q) &&
          !p1Civ.includes(q) &&
          !p2Civ.includes(q) &&
          !winnerName.includes(q) &&
          !dateStr.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    matchHistory,
    searchQuery,
    filterCivId,
    filterCivScope,
    filterMapId,
    filterWinner,
    player1Name,
    player2Name,
  ]);

  const monthGroups = useMemo(() => groupMatchesByMonth(filteredMatches), [filteredMatches]);

  const defaultOpenMonthKey = monthGroups.some((g) => g.key === currentMonthKey)
    ? currentMonthKey
    : monthGroups[0]?.key ?? null;

  const isMonthExpanded = (key: string) => {
    if (hasActiveFilter) return true;
    return expandedMonths[key] ?? key === defaultOpenMonthKey;
  };

  const toggleMonth = (key: string) =>
    setExpandedMonths((prev) => ({
      ...prev,
      [key]: !(prev[key] ?? key === defaultOpenMonthKey),
    }));

  const resetFilters = () => {
    setSearchQuery('');
    setFilterCivId('');
    setFilterCivScope('any');
    setFilterMapId('');
    setFilterWinner('all');
  };

  const filteredP1Wins = filteredMatches.filter((m) => m.winner === 'player1').length;
  const filteredP2Wins = filteredMatches.length - filteredP1Wins;
  const p1Wins = matchHistory.filter((m) => m.winner === 'player1').length;
  const p2Wins = matchHistory.length - p1Wins;
  const total = matchHistory.length;

  const startAdd = () => {
    setIsAdding(true);
    setDraft(emptyMatch());
    setEditingId(null);
  };

  const startEdit = (match: MatchRecord) => {
    setEditingId(match.id);
    setDraft({ ...match });
    setIsAdding(false);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
    setIsAdding(false);
    if (pendingMatch) clearPendingMatch();
  };

  const saveMatch = () => {
    if (!draft) return;
    if (isAdding) {
      const newMatch: MatchRecord = {
        ...draft,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      };
      addMatch(newMatch);
    } else {
      updateMatch(draft);
    }
    setEditingId(null);
    setDraft(null);
    setIsAdding(false);
    if (pendingMatch) clearPendingMatch();
  };

  const updateDraft = <K extends keyof MatchRecord>(field: K, value: MatchRecord[K]) => {
    if (!draft) return;
    setDraft({ ...draft, [field]: value });
  };

  const renderEditRow = (match: MatchRecord, isNew: boolean) => {
    if (!draft) return null;
    return (
      <tr
        key={isNew ? 'new' : match.id}
        className="border-l-4 border-l-gold-400 border-b border-gold-500/50 bg-gold-900/20 shadow-[0_0_20px_rgba(200,168,75,0.15)]"
      >
        <td className="py-3 px-3 align-top min-w-[170px]">
          <input
            type="datetime-local"
            value={formatDateForInput(draft.date)}
            onChange={(e) => updateDraft('date', new Date(e.target.value).toISOString())}
            className="w-full bg-casino-900 border border-gold-600/60 rounded px-2.5 py-2 text-xs text-gold-100 focus:border-gold-400 focus:outline-none"
          />
        </td>
        <td className="py-3 px-3 align-top min-w-[180px]">
          <select
            value={draft.mapId}
            onChange={(e) => updateDraft('mapId', e.target.value)}
            className="w-full min-w-[150px] bg-casino-900 border border-gold-600/60 rounded px-2.5 py-2 text-xs text-gold-100 focus:border-gold-400 focus:outline-none"
          >
            {SORTED_MAPS.map((map) => (
              <option key={map.id} value={map.id}>
                {map.name}
              </option>
            ))}
          </select>
        </td>
        <td className="py-3 px-3 align-top min-w-[180px]">
          <select
            value={draft.player1CivId}
            onChange={(e) => updateDraft('player1CivId', e.target.value)}
            className="w-full min-w-[150px] bg-casino-900 border border-gold-600/60 rounded px-2.5 py-2 text-xs text-gold-100 focus:border-gold-400 focus:outline-none"
          >
            {SORTED_CIVS.map((civ) => (
              <option key={civ.id} value={civ.id}>
                {civ.name}
              </option>
            ))}
          </select>
        </td>
        <td className="py-3 px-3 align-top min-w-[180px]">
          <select
            value={draft.player2CivId}
            onChange={(e) => updateDraft('player2CivId', e.target.value)}
            className="w-full min-w-[150px] bg-casino-900 border border-gold-600/60 rounded px-2.5 py-2 text-xs text-gold-100 focus:border-gold-400 focus:outline-none"
          >
            {SORTED_CIVS.map((civ) => (
              <option key={civ.id} value={civ.id}>
                {civ.name}
              </option>
            ))}
          </select>
        </td>
        <td className="py-3 px-3 align-top text-center min-w-[120px]">
          <select
            value={draft.winner}
            onChange={(e) => updateDraft('winner', e.target.value as 'player1' | 'player2')}
            className="w-full min-w-[100px] bg-casino-900 border border-gold-600/60 rounded px-2.5 py-2 text-xs text-gold-100 focus:border-gold-400 focus:outline-none"
          >
            <option value="player1">{player1Name}</option>
            <option value="player2">{player2Name}</option>
          </select>
        </td>
        <td className="py-3 px-3 align-top text-right min-w-[120px]">
          <div className="flex items-center justify-end gap-1.5">
            <button
              onClick={saveMatch}
              className="px-3 py-2 rounded-lg text-xs font-bold bg-gold-500 text-casino-950 hover:bg-gold-400 shadow-[0_0_12px_rgba(200,168,75,0.4)] transition-all"
            >
              Uložiť
            </button>
            <button
              onClick={cancelEdit}
              className="px-3 py-2 rounded-lg text-xs font-bold bg-casino-700 text-gold-100 hover:bg-casino-600 transition-all"
            >
              Zrušiť
            </button>
          </div>
        </td>
      </tr>
    );
  };

  const renderViewRow = (match: MatchRecord) => {
    const map = mapById(match.mapId);
    const p1Civ = civById(match.player1CivId);
    const p2Civ = civById(match.player2CivId);
    const winnerName = match.winner === 'player1' ? player1Name : player2Name;
    const p1Won = match.winner === 'player1';
    const p2Won = match.winner === 'player2';

    return (
      <tr
        key={match.id}
        className="border-b border-gold-700/20 hover:bg-casino-800/40 transition-colors"
      >
        <td className="py-2.5 px-2 text-xs text-gold-200/70 whitespace-nowrap">
          {formatDate(match.date)}
        </td>
        <td className="py-2.5 px-3 text-sm text-gold-100 whitespace-nowrap">
          {map?.name ?? match.mapId}
        </td>
        <td className="py-2.5 px-3">
          <span
            className={`inline-block text-sm whitespace-nowrap rounded px-2 py-0.5 ${
              p1Won ? 'bg-green-500/15 text-green-100' : 'text-gold-100'
            }`}
          >
            {p1Civ?.name ?? match.player1CivId}
          </span>
        </td>
        <td className="py-2.5 px-3">
          <span
            className={`inline-block text-sm whitespace-nowrap rounded px-2 py-0.5 ${
              p2Won ? 'bg-green-500/15 text-green-100' : 'text-gold-100'
            }`}
          >
            {p2Civ?.name ?? match.player2CivId}
          </span>
        </td>
        <td className="py-2.5 px-3 text-center whitespace-nowrap">
          <span className="text-sm font-bold text-gold-300">{winnerName}</span>
        </td>
        <td className="py-2.5 px-3 text-right whitespace-nowrap">
          <button
            onClick={() => startEdit(match)}
            className="text-[10px] font-semibold uppercase tracking-wider text-gold-400 hover:text-gold-200 px-2 py-1 rounded hover:bg-white/5 transition-colors"
          >
            Upraviť
          </button>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-cinzel font-bold text-gold-300 border-b border-gold-700/30 pb-2 flex-1">
          História zápasov
        </h3>
        <div className="flex items-center gap-3 ml-4">
          <button
            onClick={() => loadMatches()}
            disabled={matchesLoading}
            className="text-xs font-semibold uppercase tracking-wider text-gold-400 hover:text-gold-200 disabled:opacity-50"
            title="Načítať najnovšie dáta zo servera"
          >
            {matchesLoading ? '↻ Načítava…' : '↻ Obnoviť'}
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-xs font-semibold uppercase tracking-wider text-gold-400 hover:text-gold-200"
            title="Importovať zápasy z JSON súboru"
          >
            ↧ Importovať
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileImport}
            className="hidden"
          />
          <button
            onClick={startAdd}
            className="text-xs font-semibold uppercase tracking-wider text-gold-400 hover:text-gold-200"
          >
            + Pridať
          </button>
        </div>
      </div>

      {/* Filter & search bar */}
      {total > 0 && (
        <div className="rounded-xl border border-gold-700/30 bg-casino-900/50 p-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="🔍 Hľadať mapu, civku, dátum…"
              aria-label="Hľadať v histórii zápasov"
              className="w-full bg-casino-950/80 border border-gold-700/40 rounded-lg px-3 py-1.5 text-xs text-gold-100 placeholder:text-gold-500/40 focus:border-gold-400 focus:outline-none"
            />

            <div className="flex gap-1.5">
              <select
                value={filterCivId}
                onChange={(e) => setFilterCivId(e.target.value)}
                aria-label="Filter podľa civilizácie"
                className="flex-1 min-w-0 bg-casino-950/80 border border-gold-700/40 rounded-lg px-2.5 py-1.5 text-xs text-gold-100 focus:border-gold-400 focus:outline-none"
              >
                <option value="">Všetky civilizácie</option>
                {SORTED_CIVS.map((civ) => (
                  <option key={civ.id} value={civ.id}>
                    {civ.name}
                  </option>
                ))}
              </select>
              {filterCivId && (
                <select
                  value={filterCivScope}
                  onChange={(e) => setFilterCivScope(e.target.value as CivPlayerScope)}
                  aria-label="Ktorý hráč hral civilizáciu"
                  className="bg-casino-950/80 border border-gold-700/40 rounded-lg px-2 py-1.5 text-xs text-gold-200 focus:border-gold-400 focus:outline-none"
                >
                  <option value="any">Obaja</option>
                  <option value="player1">{player1Name}</option>
                  <option value="player2">{player2Name}</option>
                </select>
              )}
            </div>

            <select
              value={filterMapId}
              onChange={(e) => setFilterMapId(e.target.value)}
              aria-label="Filter podľa mapy"
              className="w-full bg-casino-950/80 border border-gold-700/40 rounded-lg px-2.5 py-1.5 text-xs text-gold-100 focus:border-gold-400 focus:outline-none"
            >
              <option value="">Všetky mapy</option>
              {SORTED_MAPS.map((map) => (
                <option key={map.id} value={map.id}>
                  {map.name}
                </option>
              ))}
            </select>

            <select
              value={filterWinner}
              onChange={(e) => setFilterWinner(e.target.value as WinnerFilter)}
              aria-label="Filter podľa víťaza"
              className="w-full bg-casino-950/80 border border-gold-700/40 rounded-lg px-2.5 py-1.5 text-xs text-gold-100 focus:border-gold-400 focus:outline-none"
            >
              <option value="all">Všetci víťazi</option>
              <option value="player1">Vyhral {player1Name}</option>
              <option value="player2">Vyhral {player2Name}</option>
            </select>
          </div>

          {hasActiveFilter && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs border-t border-gold-700/20">
              <div className="flex items-center gap-3 text-gold-300/80 tabular-nums">
                <span>
                  Nájdené: <strong className="text-gold-200">{formatMatchCount(filteredMatches.length)}</strong> z {total}
                </span>
                {filteredMatches.length > 0 && (
                  <span className="font-cinzel font-bold">
                    <span className="text-blue-400">{player1Name} {filteredP1Wins}</span>
                    <span className="text-gold-500/50 mx-1">:</span>
                    <span className="text-red-400">{filteredP2Wins} {player2Name}</span>
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="text-[11px] font-semibold uppercase tracking-wider text-gold-400 hover:text-gold-200 cursor-pointer"
              >
                × Zrušiť filtre
              </button>
            </div>
          )}
        </div>
      )}

      {importMsg && (
        <div className="rounded-lg border border-gold-500/40 bg-gold-900/20 px-4 py-2.5 text-xs text-gold-200">
          {importMsg}
        </div>
      )}

      {syncError && (
        <div className="rounded-lg border border-red-500/40 bg-red-900/20 px-4 py-2.5 text-xs text-red-300">
          ⚠ {syncError}
        </div>
      )}

      {pendingMatch && (
        <div className="rounded-lg border border-gold-500/40 bg-gold-900/20 px-4 py-2.5 text-xs text-gold-200">
          🎲 Nový zápas z roztočenia – vyber víťaza a klikni <strong>Uložiť</strong>, alebo uprav údaje podľa potreby.
        </div>
      )}

      {total === 0 && !isAdding ? (
        <div className="text-center text-gold-500/50 py-12 text-sm">
          Zatiaľ žiadne zaznamenané zápasy. Zahraj si, zaznamenaj výsledok alebo pridaj zápas ručne.
        </div>
      ) : (
        <div className="space-y-3">
          {/* New / pending match editor always visible on top */}
          {isAdding && draft && (
            <div className="overflow-x-auto rounded-xl border border-gold-500/40 bg-casino-900/60">
              <table className="w-full text-sm min-w-[700px]">
                <thead>
                  <tr className="text-gold-500/70 text-[10px] uppercase tracking-wider border-b border-gold-700/30 bg-casino-800/60">
                    <th className="text-left py-3 px-3 whitespace-nowrap">Dátum</th>
                    <th className="text-left py-3 px-3 whitespace-nowrap">Mapa</th>
                    <th className="text-left py-3 px-3 whitespace-nowrap">{player1Name}</th>
                    <th className="text-left py-3 px-3 whitespace-nowrap">{player2Name}</th>
                    <th className="text-center py-3 px-3 whitespace-nowrap">Víťaz</th>
                    <th className="py-3 px-3"></th>
                  </tr>
                </thead>
                <tbody>{renderEditRow(draft, true)}</tbody>
              </table>
            </div>
          )}

          {hasActiveFilter && filteredMatches.length === 0 ? (
            <div className="text-center text-gold-500/50 py-10 text-sm rounded-xl border border-gold-700/20 bg-casino-900/30">
              Žiadne zápasy nezodpovedajú zadaným filtrom.
            </div>
          ) : (
            monthGroups.map((group) => {
              const open = isMonthExpanded(group.key);
              return (
                <div
                  key={group.key}
                  className="overflow-hidden rounded-xl border border-gold-700/30 bg-casino-900/40"
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => toggleMonth(group.key)}
                    className="w-full flex items-center justify-between gap-4 px-4 py-3 bg-casino-800/70 hover:bg-casino-800/95 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <svg
                        className={`w-4 h-4 text-gold-400 flex-shrink-0 transition-transform duration-200 ${
                          open ? 'rotate-180' : ''
                        }`}
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="font-cinzel font-bold text-sm text-gold-300 tracking-wide">
                        {group.label}
                      </span>
                      <span className="text-[11px] text-gold-500/70 whitespace-nowrap">
                        ({formatMatchCount(group.matches.length)})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-sm font-cinzel font-black flex-shrink-0 tabular-nums">
                      <span className="text-blue-400">{group.p1Wins}</span>
                      <span className="text-gold-400/60">:</span>
                      <span className="text-red-400">{group.p2Wins}</span>
                    </div>
                  </button>

                  {open && (
                    <div className="overflow-x-auto border-t border-gold-700/30">
                      <table className="w-full text-sm min-w-[700px]">
                        <thead>
                          <tr className="text-gold-500/70 text-[10px] uppercase tracking-wider border-b border-gold-700/30 bg-casino-800/40">
                            <th className="text-left py-2.5 px-3 whitespace-nowrap">Dátum</th>
                            <th className="text-left py-2.5 px-3 whitespace-nowrap">Mapa</th>
                            <th className="text-left py-2.5 px-3 whitespace-nowrap">{player1Name}</th>
                            <th className="text-left py-2.5 px-3 whitespace-nowrap">{player2Name}</th>
                            <th className="text-center py-2.5 px-3 whitespace-nowrap">Víťaz</th>
                            <th className="py-2.5 px-3"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {group.matches.map((match) =>
                            editingId === match.id ? renderEditRow(match, false) : renderViewRow(match)
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* Overall total footer */}
          {matchHistory.length > 0 && (
            <div className="flex items-center justify-between px-4 py-3.5 rounded-xl border border-gold-400/40 bg-casino-800/80">
              <span className="font-cinzel font-black text-gold-100 text-sm uppercase tracking-wider">
                Víťazstvá spolu
              </span>
              <div className="tabular-nums">
                <span className="text-xl font-cinzel font-black text-blue-400">{p1Wins}</span>
                <span className="text-gold-400/70 mx-2 text-lg font-cinzel font-bold">:</span>
                <span className="text-xl font-cinzel font-black text-red-400">{p2Wins}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
