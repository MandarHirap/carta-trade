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

  const bg = active ? 'var(--surface-active)' : hovered ? 'var(--surface-hover)' : 'transparent';

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 14px', cursor: 'pointer', borderBottom: '1px solid var(--border-light)',
        background: bg, transition: 'background .1s', position: 'relative',
      }}
    >
      {active && (
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0,
          width: 2, background: 'var(--green)', borderRadius: '0 1px 1px 0',
        }} />
      )}

      <div>
        <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 1 }}>
          {stock.ticker}
        </div>
        <div style={{ fontSize: 10, color: 'var(--text-muted)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {stock.name}
        </div>
      </div>

      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 12, fontWeight: 500, fontFamily: 'IBM Plex Mono, monospace', color: 'var(--text-primary)' }}>
          {stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div style={{
          fontSize: 10, fontFamily: 'IBM Plex Mono, monospace',
          color: up ? 'var(--green)' : 'var(--red)',
        }}>
          {up ? '+' : ''}{stock.chg.toFixed(2)}%
        </div>
      </div>
    </div>
  );
};

export default StockCard;
