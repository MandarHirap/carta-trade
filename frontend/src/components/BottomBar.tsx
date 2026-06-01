import React from 'react';
import { STOCK_DETAILS, DEFAULT_STOCK } from '../data/market';
import type { StockData, StockHistoryPoint } from '../types/stocks';

interface BottomBarProps {
  ticker: string;
  quote: StockData | null;
  history: StockHistoryPoint[];
}

function formatVolume(volume: number): string {
  if (volume >= 10000000) return `${(volume / 10000000).toFixed(1)}Cr`;
  if (volume >= 100000) return `${(volume / 100000).toFixed(1)}L`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(1)}K`;
  return volume.toLocaleString('en-IN');
}

const BottomBar: React.FC<BottomBarProps> = ({ ticker, quote, history }) => {
  const fallbackData = STOCK_DETAILS[ticker] ?? DEFAULT_STOCK;
  const latest = history[history.length - 1];
  const data = {
    ...fallbackData,
    price: quote?.price ?? fallbackData.price,
    open: latest?.open ?? fallbackData.open,
    high: latest?.high ?? fallbackData.high,
    low: latest?.low ?? fallbackData.low,
    close: latest?.close ?? fallbackData.close,
    vol: quote ? formatVolume(quote.volume) : fallbackData.vol,
  };

  const ohlcv = [
    ['Open', data.open.toLocaleString('en-IN', { minimumFractionDigits: 2 })],
    ['High', data.high.toLocaleString('en-IN', { minimumFractionDigits: 2 })],
    ['Low', data.low.toLocaleString('en-IN', { minimumFractionDigits: 2 })],
    ['Close', data.close.toLocaleString('en-IN', { minimumFractionDigits: 2 })],
    ['Volume', data.vol],
    ['Mkt Cap', data.mktCap],
  ];

  const fundamentals = [
    ['P/E Ratio', data.pe.toFixed(1)],
    ['52W High', data.week52h.toLocaleString('en-IN', { minimumFractionDigits: 2 })],
    ['52W Low', data.week52l.toLocaleString('en-IN', { minimumFractionDigits: 2 })],
  ];

  const panelStyle: React.CSSProperties = {
    background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)', padding: '10px 14px',
  };

  const gridStyle: React.CSSProperties = {
    display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4,
  };

  const titleStyle: React.CSSProperties = {
    fontSize: 9, fontWeight: 600, letterSpacing: '0.8px', textTransform: 'uppercase',
    color: 'var(--text-muted)', marginBottom: 8,
  };

  return (
    <div style={{ margin: '0 6px 8px 6px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
      <div style={panelStyle}>
        <div style={titleStyle}>OHLCV</div>
        <div style={gridStyle}>
          {ohlcv.map(([label, val]) => (
            <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
              <span style={{ fontSize: 11, fontWeight: 500, fontFamily: 'IBM Plex Mono, monospace', color: 'var(--text-primary)' }}>{val}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={panelStyle}>
        <div style={titleStyle}>Fundamentals</div>
        <div style={gridStyle}>
          {fundamentals.map(([label, val]) => (
            <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
              <span style={{ fontSize: 11, fontWeight: 500, fontFamily: 'IBM Plex Mono, monospace', color: 'var(--text-primary)' }}>{val}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BottomBar;
