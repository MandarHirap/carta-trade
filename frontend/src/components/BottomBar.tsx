import React from 'react';
import { STOCK_DETAILS, DEFAULT_STOCK } from '../data/market';

interface BottomBarProps { ticker: string }

const BottomBar: React.FC<BottomBarProps> = ({ ticker }) => {
  const data = STOCK_DETAILS[ticker] ?? DEFAULT_STOCK;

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
    background: '#fff', borderRadius: 8, border: '1px solid #e8e8e4', padding: '10px 14px',
  };

  const gridStyle: React.CSSProperties = {
    display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4,
  };

  const titleStyle: React.CSSProperties = {
    fontSize: 9, fontWeight: 600, letterSpacing: '0.8px', textTransform: 'uppercase',
    color: '#a0a09a', marginBottom: 8,
  };

  return (
    <div style={{ margin: '0 6px 8px 6px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
      <div style={panelStyle}>
        <div style={titleStyle}>OHLCV</div>
        <div style={gridStyle}>
          {ohlcv.map(([label, val]) => (
            <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontSize: 9, color: '#b0b0a8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
              <span style={{ fontSize: 11, fontWeight: 500, fontFamily: 'IBM Plex Mono, monospace', color: '#0d0d0d' }}>{val}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={panelStyle}>
        <div style={titleStyle}>Fundamentals</div>
        <div style={gridStyle}>
          {fundamentals.map(([label, val]) => (
            <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontSize: 9, color: '#b0b0a8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
              <span style={{ fontSize: 11, fontWeight: 500, fontFamily: 'IBM Plex Mono, monospace', color: '#0d0d0d' }}>{val}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BottomBar;
