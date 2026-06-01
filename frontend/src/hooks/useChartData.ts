import { useMemo } from 'react';
import type { Timeframe } from '../types';
import type { StockHistoryPoint } from '../types/stocks';

interface ChartPoint { x: number; y: number }

interface ChartData {
  points: ChartPoint[];
  linePath: string;
  areaPath: string;
  isUp: boolean;
}

function buildPath(points: ChartPoint[]): string {
  if (points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    d += ` C ${prev.x + 12} ${prev.y}, ${curr.x - 12} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  return d;
}

function buildPointsFromHistory(history: StockHistoryPoint[]): ChartPoint[] {
  const W = 600;
  const H = 190;
  const values = history.map(point => point.close);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = max - min || 1;

  return values.map((value, index) => ({
    x: (index / Math.max(values.length - 1, 1)) * W,
    y: H * 0.12 + ((max - value) / spread) * H * 0.76,
  }));
}

function getHistoryWindow(history: StockHistoryPoint[], tf: Timeframe): StockHistoryPoint[] {
  const counts: Record<Timeframe, number> = { '1D': 2, '1W': 5, '1M': 30, '1Y': 252 };
  return history.slice(-counts[tf]);
}

export function useChartData(ticker: string, tf: Timeframe, history: StockHistoryPoint[] = []): ChartData {
  return useMemo(() => {
    const W = 600;
    const H = 190;
    const historyWindow = getHistoryWindow(history, tf);
    const pointsFromBackend = historyWindow.length > 1 ? buildPointsFromHistory(historyWindow) : null;

    if (pointsFromBackend) {
      const linePath = buildPath(pointsFromBackend);
      const last = pointsFromBackend[pointsFromBackend.length - 1];
      const areaPath = linePath + ` L ${last.x} ${H} L 0 ${H} Z`;
      const isUp = historyWindow[historyWindow.length - 1].close >= historyWindow[0].close;

      return { points: pointsFromBackend, linePath, areaPath, isUp };
    }

    const counts: Record<Timeframe, number> = { '1D': 78, '1W': 35, '1M': 30, '1Y': 52 };
    const n = counts[tf];

    // deterministic seed based on ticker + tf so rerenders are stable
    let seed = ticker.split('').reduce((a, c) => a + c.charCodeAt(0), 0) + tf.length;
    const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

    let y = H * 0.5;
    const points: ChartPoint[] = [];
    for (let i = 0; i < n; i++) {
      y += (rand() - 0.48) * H * 0.06;
      y = Math.max(H * 0.1, Math.min(H * 0.9, y));
      points.push({ x: (i / (n - 1)) * W, y });
    }

    const linePath = buildPath(points);
    const last = points[points.length - 1];
    const areaPath = linePath + ` L ${last.x} ${H} L 0 ${H} Z`;
    const isUp = last.y < points[0].y;

    return { points, linePath, areaPath, isUp };
  }, [ticker, tf, history]);
}
