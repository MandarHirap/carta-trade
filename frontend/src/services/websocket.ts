import { getWsUrl } from './api';
import type { StockData } from '../types/stocks';

type QuoteHandler = (quotes: StockData[]) => void;

class PriceWebSocket {
  private socket: WebSocket | null = null;
  private symbols = new Set<string>();
  private handlers = new Set<QuoteHandler>();
  private reconnectTimer: number | null = null;
  private shouldConnect = false;

  connect() {
    this.shouldConnect = true;
    if (this.socket?.readyState === WebSocket.OPEN) return;

    this.socket = new WebSocket(getWsUrl());
    this.socket.onopen = () => this.subscribe();
    this.socket.onmessage = event => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'quotes' && Array.isArray(payload.data)) {
          this.handlers.forEach(handler => handler(payload.data));
        }
      } catch {
        // ignore malformed payloads
      }
    };
    this.socket.onclose = () => {
      if (this.shouldConnect) {
        this.reconnectTimer = window.setTimeout(() => this.connect(), 2500);
      }
    };
  }

  disconnect() {
    this.shouldConnect = false;
    if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
    this.socket?.close();
    this.socket = null;
  }

  setSymbols(symbols: string[]) {
    this.symbols = new Set(symbols.map(s => s.toUpperCase()));
    this.subscribe();
  }

  subscribe(handler?: QuoteHandler) {
    if (handler) this.handlers.add(handler);
    if (this.socket?.readyState === WebSocket.OPEN && this.symbols.size > 0) {
      this.socket.send(JSON.stringify({ type: 'subscribe', symbols: [...this.symbols] }));
    }
  }

  unsubscribe(handler: QuoteHandler) {
    this.handlers.delete(handler);
  }
}

export const priceSocket = new PriceWebSocket();

export function usePriceSocketSymbols(symbols: string[]) {
  priceSocket.connect();
  priceSocket.setSymbols(symbols);
}
