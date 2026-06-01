export interface StockData {
  symbol: string;
  price: number;
  volume: number;
  change?: number;
  changePct?: number;
  open?: number;
  high?: number;
  low?: number;
}

export interface StockHistoryPoint {
  time: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockHistoryData {
  symbol: string;
  interval: string;
  history: StockHistoryPoint[];
}

export interface StockSearchResult {
  symbol: string;
  name: string;
  series: string;
}

export interface StockSearchResponse {
  count: number;
  stocks: StockSearchResult[];
}

export interface StockFundamentals {
  symbol: string;
  marketCap?: number;
  peRatio?: number;
  sector?: string;
  industry?: string;
  week52High?: number;
  week52Low?: number;
  avgVolume?: number;
}
