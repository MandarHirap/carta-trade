import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  addToWatchlist, createWatchlist, deleteWatchlist, getWatchlists,
  removeFromWatchlist, renameWatchlist,
} from '../services/api';
import type { Watchlist } from '../types/trading';

interface WatchlistState {
  watchlists: Watchlist[];
  activeWatchlistId: number | null;
  loading: boolean;
  error: string | null;
  activeWatchlist: Watchlist | null;
  setActiveWatchlistId: (id: number) => void;
  refresh: () => Promise<void>;
  create: (name: string) => Promise<void>;
  rename: (id: number, name: string) => Promise<void>;
  remove: (id: number) => Promise<void>;
  addSymbol: (watchlistId: number, symbol: string) => Promise<void>;
  removeSymbol: (watchlistId: number, symbol: string) => Promise<void>;
}

const WatchlistContext = createContext<WatchlistState | null>(null);

export const WatchlistProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [watchlists, setWatchlists] = useState<Watchlist[]>([]);
  const [activeWatchlistId, setActiveWatchlistId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await getWatchlists();
      setWatchlists(next);
      setActiveWatchlistId(prev => prev ?? next[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load watchlists');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const create = useCallback(async (name: string) => {
    await createWatchlist(name);
    await refresh();
  }, [refresh]);

  const rename = useCallback(async (id: number, name: string) => {
    await renameWatchlist(id, name);
    await refresh();
  }, [refresh]);

  const remove = useCallback(async (id: number) => {
    await deleteWatchlist(id);
    await refresh();
  }, [refresh]);

  const addSymbol = useCallback(async (watchlistId: number, symbol: string) => {
    await addToWatchlist(watchlistId, symbol);
    await refresh();
  }, [refresh]);

  const removeSymbol = useCallback(async (watchlistId: number, symbol: string) => {
    await removeFromWatchlist(watchlistId, symbol);
    await refresh();
  }, [refresh]);

  const activeWatchlist = useMemo(
    () => watchlists.find(w => w.id === activeWatchlistId) ?? null,
    [watchlists, activeWatchlistId],
  );

  const value = useMemo(() => ({
    watchlists, activeWatchlistId, loading, error, activeWatchlist,
    setActiveWatchlistId, refresh, create, rename, remove, addSymbol, removeSymbol,
  }), [watchlists, activeWatchlistId, loading, error, activeWatchlist, refresh, create, rename, remove, addSymbol, removeSymbol]);

  return <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>;
};

export function useWatchlists() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) throw new Error('useWatchlists must be used inside WatchlistProvider');
  return ctx;
}
