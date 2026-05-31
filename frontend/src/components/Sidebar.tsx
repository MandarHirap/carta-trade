import React from 'react';
import StockCard from './StockCard';
import { WATCHLIST } from '../data/market';

interface SidebarProps {
  selected: string;
  onSelect: (ticker: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ selected, onSelect }) => (
  <aside style={{
    background: '#fff',
    borderRight: '1px solid #e8e8e4',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  }}>
    <div style={{
      padding: '10px 14px 8px',
      borderBottom: '1px solid #eeeeea',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    }}>
      <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.8px', textTransform: 'uppercase', color: '#a0a09a' }}>
        Watchlist
      </span>
      <span style={{ fontSize: 10, color: '#b0b0a8' }}>{WATCHLIST.length}</span>
    </div>

    <div style={{ flex: 1, overflowY: 'auto' }}>
      {WATCHLIST.map(stock => (
        <StockCard
          key={stock.ticker}
          stock={stock}
          active={selected === stock.ticker}
          onClick={() => onSelect(stock.ticker)}
        />
      ))}
    </div>
  </aside>
);

export default Sidebar;
