import axios from 'axios';
import type { AuthResponse, AuthUser } from '../types/auth';
import type {
  AnalyticsSummary, PlaceOrderPayload, PortfolioResponse,
  TradeOrder, Watchlist,
} from '../types/trading';
import type {
  StockData, StockFundamentals, StockHistoryData, StockSearchResponse,
} from '../types/stocks';
import type { ChartDrawingShape } from '../types/chart';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000',
  timeout: 15000,
});

export default api;

export function setAuthToken(token: string | null) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
}

export async function signUp(name: string, email: string, password: string): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>('/auth/signup', { name, email, password });
  return response.data;
}

export async function signIn(email: string, password: string): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>('/auth/signin', { email, password });
  return response.data;
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await api.get<{ user: AuthUser }>('/auth/me');
  return response.data.user;
}

export async function logoutUser(): Promise<void> {
  await api.post('/auth/logout');
}

export async function getStock(symbol: string): Promise<StockData> {
  const response = await api.get<StockData>(`/stock/${encodeURIComponent(symbol)}`);
  return response.data;
}

export async function getStockHistory(symbol: string, interval = '1D'): Promise<StockHistoryData> {
  const response = await api.get<StockHistoryData>(`/stock/${encodeURIComponent(symbol)}/history`, {
    params: { interval },
  });
  return response.data;
}

export async function getStockFundamentals(symbol: string): Promise<StockFundamentals> {
  const response = await api.get<StockFundamentals>(`/stock/${encodeURIComponent(symbol)}/fundamentals`);
  return response.data;
}

export async function searchStocks(query: string, limit = 25): Promise<StockSearchResponse> {
  const response = await api.get<StockSearchResponse>('/stocks', { params: { q: query, limit } });
  return response.data;
}

export async function getWatchlists(): Promise<Watchlist[]> {
  const response = await api.get<{ watchlists: Watchlist[] }>('/watchlists');
  return response.data.watchlists;
}

export async function createWatchlist(name: string): Promise<Watchlist> {
  const response = await api.post<Watchlist>('/watchlists', { name });
  return response.data;
}

export async function renameWatchlist(id: number, name: string): Promise<Watchlist> {
  const response = await api.patch<Watchlist>(`/watchlists/${id}`, { name });
  return response.data;
}

export async function deleteWatchlist(id: number): Promise<void> {
  await api.delete(`/watchlists/${id}`);
}

export async function addToWatchlist(watchlistId: number, symbol: string): Promise<Watchlist> {
  const response = await api.post<Watchlist>(`/watchlists/${watchlistId}/symbols`, { symbol });
  return response.data;
}

export async function removeFromWatchlist(watchlistId: number, symbol: string): Promise<Watchlist> {
  const response = await api.delete<Watchlist>(`/watchlists/${watchlistId}/symbols/${symbol}`);
  return response.data;
}

export async function getPortfolio(): Promise<PortfolioResponse> {
  const response = await api.get<PortfolioResponse>('/portfolio');
  return response.data;
}

export async function placeOrder(payload: PlaceOrderPayload): Promise<TradeOrder> {
  const response = await api.post<TradeOrder>('/orders', payload);
  return response.data;
}

export async function cancelOrder(orderId: string): Promise<TradeOrder> {
  const response = await api.post<TradeOrder>(`/orders/${orderId}/cancel`);
  return response.data;
}

export async function addFunds(amount: number): Promise<number> {
  const response = await api.post<{ paperBalance: number }>('/portfolio/funds', { amount });
  return response.data.paperBalance;
}

export async function resetPortfolio(): Promise<void> {
  await api.post('/portfolio/reset');
}

export async function getAnalytics(): Promise<AnalyticsSummary> {
  const response = await api.get<AnalyticsSummary>('/analytics');
  return response.data;
}

export async function getDrawings(symbol: string): Promise<ChartDrawingShape[]> {
  const response = await api.get<{ drawings: { id: number; drawingType: string; dataJson: string }[] }>(
    `/drawings/${symbol}`,
  );
  return response.data.drawings.map(item => JSON.parse(item.dataJson) as ChartDrawingShape);
}

export async function saveDrawing(symbol: string, drawing: ChartDrawingShape): Promise<void> {
  await api.post('/drawings', {
    symbol,
    drawingType: drawing.type,
    dataJson: JSON.stringify(drawing),
  });
}

export async function deleteDrawing(id: number): Promise<void> {
  await api.delete(`/drawings/${id}`);
}

export function getWsUrl(): string {
  const base = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000';
  return base.replace(/^http/, 'ws') + '/ws/prices';
}
