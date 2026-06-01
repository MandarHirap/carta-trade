import { useEffect, useMemo, useState } from 'react';
import { getStock, getStockHistory, searchStocks } from '../services/api';
import type { StockData, StockHistoryPoint, StockSearchResult } from '../types/stocks';

interface StockState {
  quote: StockData | null;
  history: StockHistoryPoint[];
  loading: boolean;
  error: string | null;
}

interface WatchlistQuoteState {
  quotes: Record<string, StockData>;
  loading: boolean;
  error: string | null;
}

interface StockSearchState {
  results: StockSearchResult[];
  loading: boolean;
  error: string | null;
}

export function useStockData(symbol: string): StockState {
  const [quote, setQuote] = useState<StockData | null>(null);
  const [history, setHistory] = useState<StockHistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(null);

    Promise.all([getStock(symbol), getStockHistory(symbol)])
      .then(([nextQuote, nextHistory]) => {
        if (!active) return;
        setQuote(nextQuote);
        setHistory(nextHistory.history);
      })
      .catch(err => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not load stock data');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [symbol]);

  return { quote, history, loading, error };
}

export function useWatchlistQuotes(symbols: string[]): WatchlistQuoteState {
  const stableSymbols = useMemo(() => symbols.join(','), [symbols]);
  const [quotes, setQuotes] = useState<Record<string, StockData>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const nextSymbols = stableSymbols.split(',').filter(Boolean);

    setLoading(true);
    setError(null);

    Promise.allSettled(nextSymbols.map(symbol => getStock(symbol)))
      .then(results => {
        if (!active) return;
        const nextQuotes: Record<string, StockData> = {};
        results.forEach(result => {
          if (result.status === 'fulfilled') {
            nextQuotes[result.value.symbol] = result.value;
          }
        });
        setQuotes(nextQuotes);
        if (results.some(result => result.status === 'rejected')) {
          setError('Some watchlist prices could not be refreshed');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [stableSymbols]);

  return { quotes, loading, error };
}

export function useStockSearch(query: string, active: boolean): StockSearchState {
  const [results, setResults] = useState<StockSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;

    let mounted = true;
    const handle = window.setTimeout(() => {
      setLoading(true);
      setError(null);

      searchStocks(query, query.trim() ? 30 : 75)
        .then(response => {
          if (!mounted) return;
          setResults(response.stocks);
        })
        .catch(err => {
          if (!mounted) return;
          setError(err instanceof Error ? err.message : 'Could not search NSE stocks');
          setResults([]);
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
    }, 180);

    return () => {
      mounted = false;
      window.clearTimeout(handle);
    };
  }, [query, active]);

  return { results, loading, error };
}
