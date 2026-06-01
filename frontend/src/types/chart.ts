export type ChartInterval = '1m' | '5m' | '15m' | '30m' | '1H' | '4H' | '1D' | '1W' | '1M' | '1Y' | 'ALL';

export type ChartStyle = 'candles' | 'bars' | 'line' | 'area' | 'heikin';

export type IndicatorId = 'sma20' | 'sma50' | 'ema21' | 'vwap' | 'rsi14' | 'macd' | 'bb20';

export type DrawingToolId =
  | 'none'
  | 'trendline'
  | 'horizontal'
  | 'support'
  | 'fibonacci'
  | 'rectangle'
  | 'note';

export interface CandleBar {
  time: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface LinePoint {
  time: string | number;
  value: number;
}

export interface MacdResult {
  macd: LinePoint[];
  signal: LinePoint[];
  histogram: { time: string | number; value: number; color?: string }[];
}

export interface BollingerResult {
  upper: LinePoint[];
  middle: LinePoint[];
  lower: LinePoint[];
}

export interface ChartDrawingShape {
  id: string;
  type: DrawingToolId;
  symbol: string;
  points: { time: string | number; price: number }[];
  label?: string;
  color?: string;
}

export const CHART_INTERVALS: ChartInterval[] = [
  '1m', '5m', '15m', '30m', '1H', '4H', '1D', '1W', '1M', '1Y', 'ALL',
];

export const CHART_STYLES: { id: ChartStyle; label: string }[] = [
  { id: 'candles', label: 'Candles' },
  { id: 'heikin', label: 'Heikin Ashi' },
  { id: 'bars', label: 'Bars' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
];

export const INDICATOR_OPTIONS: { id: IndicatorId; label: string }[] = [
  { id: 'sma20', label: 'SMA (20)' },
  { id: 'sma50', label: 'SMA (50)' },
  { id: 'ema21', label: 'EMA (21)' },
  { id: 'vwap', label: 'VWAP' },
  { id: 'bb20', label: 'Bollinger (20)' },
  { id: 'rsi14', label: 'RSI (14)' },
  { id: 'macd', label: 'MACD' },
];

export const DRAWING_TOOLS: { id: DrawingToolId; label: string; shortcut?: string }[] = [
  { id: 'none', label: 'Cursor' },
  { id: 'trendline', label: 'Trend Line', shortcut: '⌘T' },
  { id: 'horizontal', label: 'Horizontal Line', shortcut: '⌘H' },
  { id: 'support', label: 'Support / Resistance' },
  { id: 'fibonacci', label: 'Fibonacci' },
  { id: 'rectangle', label: 'Rectangle' },
  { id: 'note', label: 'Note' },
];

export const DEFAULT_VISIBLE_BARS: Partial<Record<ChartInterval, number>> = {
  '1m': 120,
  '5m': 100,
  '15m': 80,
  '30m': 70,
  '1H': 80,
  '4H': 70,
  '1D': 120,
  '1W': 104,
  '1M': 60,
  '1Y': 60,
};
