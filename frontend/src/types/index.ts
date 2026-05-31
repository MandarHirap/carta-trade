export interface Stock {
  ticker: string;
  name: string;
  price: number;
  chg: number;
  ltp: number;
}

export interface StockDetail {
  price: number;
  chg: number;
  open: number;
  high: number;
  low: number;
  close: number;
  vol: string;
  mktCap: string;
  pe: number;
  week52h: number;
  week52l: number;
}

export interface Position {
  ticker: string;
  qty: number;
  avg: number;
  ltp: number;
}

export interface MarketIndex {
  name: string;
  val: string;
  chg: number;
}

export type Timeframe = '1D' | '1W' | '1M' | '1Y';
