import React from 'react';
import type { Stock } from '../types';

interface StockCardProps {
  stock: Stock;
  active: boolean;
  onClick: () => void;
}

const StockCard: React.FC<StockCardProps> = ({ stock, active, onClick }) => {
  const up = stock.chg >= 0;
  const [hovered, setHovered] = React.useState(false);

  const bg = active ? '#f5f5f2' : hovered ? '#f9f9f7' : 'transparent';

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 14px', cursor: 'pointer', borderBottom: '1px solid #f2f2ee',
        background: bg, transition: 'background .1s', position: 'relative',
      }}
    >
      {active && (
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0,
          width: 2, background: '#2d6a4f', borderRadius: '0 1px 1px 0',
        }} />
      )}

      <div>
        <div style={{ fontSize: 12, fontWeight: 500, color: '#0d0d0d', marginBottom: 1 }}>
          {stock.ticker}
        </div>
        <div style={{ fontSize: 10, color: '#a0a09a', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {stock.name}
        </div>
      </div>

      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 12, fontWeight: 500, fontFamily: 'IBM Plex Mono, monospace', color: '#0d0d0d' }}>
          {stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div style={{
          fontSize: 10, fontFamily: 'IBM Plex Mono, monospace',
          color: up ? '#2d6a4f' : '#c0392b',
        }}>
          {up ? '+' : ''}{stock.chg.toFixed(2)}%
        </div>
      </div>
    </div>
  );
};

export default StockCard;
