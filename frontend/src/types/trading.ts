export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT' | 'SL' | 'SL-M';
export type OrderStatus = 'OPEN' | 'EXECUTED' | 'CANCELLED' | 'REJECTED';

export interface TradeOrder {
  id: string;
  symbol: string;
  side: OrderSide;
  type: OrderType;
  quantity: number;
  price: number;
  limitPrice?: number | null;
  stopPrice?: number | null;
  targetPrice?: number | null;
  status: OrderStatus;
  timestamp: string;
  executedAt?: string | null;
  rejectionReason?: string;
  realizedPnl: number;
}

export interface Holding {
  symbol: string;
  quantity: number;
  averagePrice: number;
  investedValue: number;
  realizedPnl: number;
}

export interface HoldingView extends Holding {
  currentPrice: number;
  currentValue: number;
  unrealizedPnl: number;
  totalPnl: number;
  returnPct: number;
}

export interface AccountSummary {
  availableBalance: number;
  investedAmount: number;
  portfolioValue: number;
  totalPnl: number;
  dailyPnl: number;
  netWorth: number;
  realizedPnl?: number;
  unrealizedPnl?: number;
}

export interface PortfolioResponse {
  summary: AccountSummary;
  holdings: HoldingView[];
  orders: TradeOrder[];
}

export interface AnalyticsSummary {
  realizedPnl: number;
  unrealizedPnl: number;
  dailyPnl: number;
  monthlyPnl: { month: string; pnl: number }[];
  winRate: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  bestTrade: TradeHighlight | null;
  worstTrade: TradeHighlight | null;
  currentStreak: { type: string; count: number };
  sectorAllocation: { sector: string; weight: number }[];
  portfolioCurve: { date: string; netWorth: number; totalPnl: number }[];
  openOrders: number;
  executedOrders: number;
  cancelledOrders: number;
  rejectedOrders: number;
}

export interface TradeHighlight {
  symbol: string;
  side: string;
  quantity: number;
  price: number;
  realizedPnl: number;
  executedAt: string;
}

export interface Watchlist {
  id: number;
  name: string;
  sortOrder: number;
  isPinned: boolean;
  symbols: string[];
  itemCount: number;
}

export interface PlaceOrderPayload {
  symbol: string;
  side: OrderSide;
  type: OrderType;
  quantity: number;
  limitPrice?: number;
  stopPrice?: number;
  targetPrice?: number;
}
