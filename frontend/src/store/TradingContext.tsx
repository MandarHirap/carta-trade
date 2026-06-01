import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  addFunds as apiAddFunds, cancelOrder as apiCancelOrder,
  getPortfolio, placeOrder as apiPlaceOrder, resetPortfolio as apiResetPortfolio,
} from '../services/api';
import type {
  AccountSummary, HoldingView, OrderStatus, PlaceOrderPayload, TradeOrder,
} from '../types/trading';

interface TradingState {
  cash: number;
  orders: TradeOrder[];
  holdings: HoldingView[];
  marketPrices: Record<string, number>;
  summary: AccountSummary;
  loading: boolean;
  refresh: () => Promise<void>;
  addFunds: (amount: number) => Promise<void>;
  resetPortfolio: () => Promise<void>;
  updateMarketPrice: (symbol: string, price: number) => void;
  executeOrder: (order: PlaceOrderPayload) => Promise<TradeOrder>;
  cancelOrder: (orderId: string) => Promise<void>;
  getHolding: (symbol: string) => HoldingView | undefined;
  getOrdersByStatus: (status: OrderStatus) => TradeOrder[];
}

const TradingContext = createContext<TradingState | null>(null);

function rebuildSummary(
  cash: number,
  holdings: HoldingView[],
  orders: TradeOrder[],
): AccountSummary {
  const investedAmount = holdings.reduce((sum, h) => sum + h.quantity * h.averagePrice, 0);
  const portfolioValue = holdings.reduce((sum, h) => sum + h.currentValue, 0);
  const realizedPnl = orders.filter(o => o.status === 'EXECUTED').reduce((sum, o) => sum + o.realizedPnl, 0);
  const unrealizedPnl = holdings.reduce((sum, h) => sum + h.unrealizedPnl, 0);
  return {
    availableBalance: cash,
    investedAmount,
    portfolioValue,
    totalPnl: realizedPnl + unrealizedPnl,
    dailyPnl: unrealizedPnl,
    netWorth: cash + portfolioValue,
    realizedPnl,
    unrealizedPnl,
  };
}

interface TradingProviderProps extends React.PropsWithChildren {
  initialBalance?: number;
}

export const TradingProvider: React.FC<TradingProviderProps> = ({ children, initialBalance = 1_000_000 }) => {
  const [cash, setCash] = useState(initialBalance);
  const [orders, setOrders] = useState<TradeOrder[]>([]);
  const [holdings, setHoldings] = useState<HoldingView[]>([]);
  const [marketPrices, setMarketPrices] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const portfolio = await getPortfolio();
      setCash(portfolio.summary.availableBalance);
      setOrders(portfolio.orders);
      setHoldings(portfolio.holdings);
      const prices: Record<string, number> = {};
      portfolio.holdings.forEach(h => { prices[h.symbol] = h.currentPrice; });
      setMarketPrices(prices);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const holdingsWithPrices = useMemo(() => holdings.map(holding => {
    const currentPrice = marketPrices[holding.symbol] ?? holding.currentPrice;
    const currentValue = holding.quantity * currentPrice;
    const unrealizedPnl = currentValue - holding.quantity * holding.averagePrice;
    const totalPnl = holding.realizedPnl + unrealizedPnl;
    return {
      ...holding,
      currentPrice,
      currentValue,
      unrealizedPnl,
      totalPnl,
      returnPct: holding.investedValue > 0 ? (totalPnl / holding.investedValue) * 100 : 0,
    };
  }), [holdings, marketPrices]);

  const summary = useMemo(
    () => rebuildSummary(cash, holdingsWithPrices, orders),
    [cash, holdingsWithPrices, orders],
  );

  const updateMarketPrice = useCallback((symbol: string, price: number) => {
    if (!Number.isFinite(price) || price <= 0) return;
    setMarketPrices(prev => ({ ...prev, [symbol.toUpperCase()]: price }));
  }, []);

  const addFunds = useCallback(async (amount: number) => {
    const balance = await apiAddFunds(amount);
    setCash(balance);
    await refresh();
  }, [refresh]);

  const resetPortfolio = useCallback(async () => {
    await apiResetPortfolio();
    setCash(initialBalance);
    setOrders([]);
    setHoldings([]);
    setMarketPrices({});
    await refresh();
  }, [initialBalance, refresh]);

  const executeOrder = useCallback(async (input: PlaceOrderPayload) => {
    const order = await apiPlaceOrder(input);
    await refresh();
    updateMarketPrice(input.symbol, order.price);
    return order;
  }, [refresh, updateMarketPrice]);

  const cancelOrder = useCallback(async (orderId: string) => {
    await apiCancelOrder(orderId);
    await refresh();
  }, [refresh]);

  const value = useMemo<TradingState>(() => ({
    cash,
    orders,
    holdings: holdingsWithPrices,
    marketPrices,
    summary,
    loading,
    refresh,
    addFunds,
    resetPortfolio,
    updateMarketPrice,
    executeOrder,
    cancelOrder,
    getHolding: symbol => holdingsWithPrices.find(h => h.symbol === symbol.toUpperCase()),
    getOrdersByStatus: status => orders.filter(o => o.status === status),
  }), [addFunds, cancelOrder, cash, executeOrder, holdingsWithPrices, loading, marketPrices, orders, refresh, resetPortfolio, summary, updateMarketPrice]);

  return <TradingContext.Provider value={value}>{children}</TradingContext.Provider>;
};

export function useTrading() {
  const context = useContext(TradingContext);
  if (!context) throw new Error('useTrading must be used inside TradingProvider');
  return context;
}
