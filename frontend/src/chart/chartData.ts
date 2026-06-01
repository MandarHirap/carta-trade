import type { CandleBar } from '../types/chart';

export function toHeikinAshi(bars: CandleBar[]): CandleBar[] {
  if (!bars.length) return [];
  const result: CandleBar[] = [];
  let prevHaOpen = bars[0].open;
  let prevHaClose = (bars[0].open + bars[0].high + bars[0].low + bars[0].close) / 4;

  for (const bar of bars) {
    const haClose = (bar.open + bar.high + bar.low + bar.close) / 4;
    const haOpen = (prevHaOpen + prevHaClose) / 2;
    const haHigh = Math.max(bar.high, haOpen, haClose);
    const haLow = Math.min(bar.low, haOpen, haClose);
    result.push({
      time: bar.time,
      open: haOpen,
      high: haHigh,
      low: haLow,
      close: haClose,
      volume: bar.volume,
    });
    prevHaOpen = haOpen;
    prevHaClose = haClose;
  }
  return result;
}

export function resolveVisibleBars(interval: string, totalBars: number): number {
  const map: Record<string, number> = {
    '1m': 120, '5m': 100, '15m': 80, '30m': 70,
    '1H': 80, '4H': 70, '1D': 120, '1W': 104,
    '1M': 60, '1Y': 60, ALL: totalBars,
  };
  const target = map[interval] ?? 100;
  return interval === 'ALL' ? totalBars : Math.min(target, totalBars);
}

export function applyVisibleRange(
  timeScale: { setVisibleLogicalRange: (range: { from: number; to: number }) => void },
  totalBars: number,
  interval: string,
): void {
  const visible = resolveVisibleBars(interval, totalBars);
  timeScale.setVisibleLogicalRange({
    from: Math.max(0, totalBars - visible),
    to: totalBars - 1 + 8,
  });
}

export function toCandleBars(history: { time: string | number; open: number; high: number; low: number; close: number; volume: number }[]): CandleBar[] {
  return history.map(point => ({ ...point }));
}

export function generateFallbackOhlc(ticker: string, count = 252): CandleBar[] {
  let seed = ticker.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const bars: CandleBar[] = [];
  let price = 2400 + rand() * 400;
  const today = new Date();
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const open = price;
    const delta = (rand() - 0.48) * price * 0.025;
    const close = Math.max(1, open + delta);
    bars.push({
      time: date.toISOString().slice(0, 10),
      open,
      high: Math.max(open, close) * (1 + rand() * 0.008),
      low: Math.min(open, close) * (1 - rand() * 0.008),
      close,
      volume: Math.floor(500_000 + rand() * 2_000_000),
    });
    price = close;
  }
  return bars;
}
