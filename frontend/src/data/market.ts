import type { Stock, StockDetail, Position, MarketIndex } from '../types';

export const WATCHLIST: Stock[] = [
  { ticker: 'RELIANCE', name: 'Reliance Industries', price: 2847.35, chg: 0.82, ltp: 2847.35 },
  { ticker: 'TCS', name: 'Tata Consultancy', price: 3612.80, chg: -0.34, ltp: 3612.80 },
  { ticker: 'INFY', name: 'Infosys Ltd.', price: 1534.15, chg: 1.23, ltp: 1534.15 },
  { ticker: 'HDFCBANK', name: 'HDFC Bank', price: 1723.60, chg: 0.61, ltp: 1723.60 },
  { ticker: 'WIPRO', name: 'Wipro Ltd.', price: 478.45, chg: -1.12, ltp: 478.45 },
  { ticker: 'ICICIBANK', name: 'ICICI Bank', price: 1198.90, chg: 0.44, ltp: 1198.90 },
  { ticker: 'BAJFINANCE', name: 'Bajaj Finance', price: 7234.50, chg: -0.78, ltp: 7234.50 },
  { ticker: 'AXISBANK', name: 'Axis Bank', price: 1089.25, chg: 0.29, ltp: 1089.25 },
  { ticker: 'SBIN', name: 'State Bank of India', price: 812.40, chg: 1.05, ltp: 812.40 },
  { ticker: 'HINDUNILVR', name: 'Hindustan Unilever', price: 2441.80, chg: -0.18, ltp: 2441.80 },
];

export const STOCK_DETAILS: Record<string, StockDetail> = {
  RELIANCE: {
    price: 2847.35, chg: 0.82,
    open: 2821.50, high: 2859.90, low: 2815.30, close: 2824.00,
    vol: '8.3M', mktCap: '19.2L Cr', pe: 24.1,
    week52h: 3024.90, week52l: 2220.30,
  },
  TCS: {
    price: 3612.80, chg: -0.34,
    open: 3628.00, high: 3635.10, low: 3601.20, close: 3625.35,
    vol: '3.1M', mktCap: '13.1L Cr', pe: 29.8,
    week52h: 4045.55, week52l: 3282.10,
  },
  INFY: {
    price: 1534.15, chg: 1.23,
    open: 1515.00, high: 1541.80, low: 1511.70, close: 1515.60,
    vol: '6.7M', mktCap: '6.4L Cr', pe: 22.4,
    week52h: 1741.35, week52l: 1358.35,
  },
  HDFCBANK: {
    price: 1723.60, chg: 0.61,
    open: 1712.50, high: 1731.40, low: 1709.30, close: 1713.10,
    vol: '10.2M', mktCap: '13.1L Cr', pe: 18.7,
    week52h: 1880.20, week52l: 1363.55,
  },
};

export const DEFAULT_STOCK: StockDetail = STOCK_DETAILS['RELIANCE'];

export const POSITIONS: Position[] = [
  { ticker: 'TCS', qty: 10, avg: 3540.00, ltp: 3612.80 },
  { ticker: 'INFY', qty: 25, avg: 1498.50, ltp: 1534.15 },
  { ticker: 'AXISBANK', qty: 50, avg: 1102.00, ltp: 1089.25 },
];

export const INDICES: MarketIndex[] = [
  { name: 'NIFTY 50', val: '24,412.40', chg: 0.68 },
  { name: 'SENSEX', val: '80,248.35', chg: 0.72 },
  { name: 'BANK NIFTY', val: '52,841.15', chg: 0.31 },
  { name: 'NIFTY IT', val: '38,124.60', chg: -0.44 },
];
