import { useEffect, useState } from 'react';
import { getStockHistory } from '../services/api';
import type { ChartInterval } from '../types/chart';
import type { StockHistoryPoint } from '../types/stocks';

export function useChartHistory(symbol: string, interval: ChartInterval) {
  const [history, setHistory] = useState<StockHistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    getStockHistory(symbol, interval)
      .then(response => {
        if (!active) return;
        setHistory(response.history);
      })
      .catch(err => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not load chart data');
        setHistory([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [symbol, interval]);

  return { history, loading, error };
}
