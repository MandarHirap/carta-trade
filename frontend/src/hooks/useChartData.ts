import { useMemo } from 'react';
import type { Timeframe } from '../types';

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

export function useChartData(ticker: string, tf: Timeframe): ChartData {
  return useMemo(() => {
    const W = 600;
    const H = 190;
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
  }, [ticker, tf]);
}
