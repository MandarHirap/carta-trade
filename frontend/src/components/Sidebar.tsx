import React, { useMemo, useState } from 'react';
import StockCard from './StockCard';
import { useWatchlistQuotes } from '../hooks/useStockData';
import { useWatchlists } from '../store/WatchlistContext';
import { WATCHLIST } from '../data/market';

interface SidebarProps {
  selected: string;
  onSelect: (ticker: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ selected, onSelect }) => {
  const {
    watchlists, activeWatchlist, activeWatchlistId, setActiveWatchlistId,
    create, rename, remove, removeSymbol, loading,
  } = useWatchlists();
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const symbols = activeWatchlist?.symbols ?? WATCHLIST.map(s => s.ticker);
  const { quotes } = useWatchlistQuotes(symbols);

  const rows = useMemo(() => symbols.map(symbol => {
    const quote = quotes[symbol];
    const fallback = WATCHLIST.find(s => s.ticker === symbol);
    const change = quote?.changePct ?? fallback?.chg ?? 0;
    return {
      ticker: symbol,
      name: fallback?.name ?? symbol,
      price: quote?.price ?? fallback?.price ?? 0,
      chg: change,
      ltp: quote?.price ?? fallback?.ltp ?? 0,
    };
  }), [symbols, quotes]);

  async function handleCreate() {
    if (!newName.trim()) return;
    await create(newName.trim());
    setNewName('');
    setCreating(false);
  }

  return (
    <aside style={{
      background: 'var(--surface)', borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <div style={{
        padding: '10px 14px 8px', borderBottom: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.8px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Watchlists
          </span>
          <button onClick={() => setCreating(v => !v)} style={{
            border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-secondary)',
            width: 22, height: 22, borderRadius: 4, fontSize: 14, lineHeight: 1,
          }}>+</button>
        </div>

        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {watchlists.map(list => (
            <button key={list.id} onClick={() => setActiveWatchlistId(list.id)} style={{
              padding: '3px 8px', borderRadius: 4, border: '1px solid',
              borderColor: activeWatchlistId === list.id ? 'var(--text-primary)' : 'var(--border-light)',
              background: activeWatchlistId === list.id ? 'var(--text-primary)' : 'transparent',
              color: activeWatchlistId === list.id ? 'var(--surface)' : 'var(--text-muted)',
              fontSize: 10, fontWeight: 600,
            }}>
              {list.name}{list.isPinned ? ' ★' : ''}
            </button>
          ))}
        </div>

        {creating && (
          <div style={{ display: 'flex', gap: 4 }}>
            <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Watchlist name"
              style={{ flex: 1, height: 26, border: '1px solid var(--border)', borderRadius: 4, fontSize: 11, padding: '0 8px', background: 'var(--input-bg)' }} />
            <button onClick={handleCreate} style={{ height: 26, padding: '0 8px', borderRadius: 4, border: 'none', background: 'var(--green)', color: '#fff', fontSize: 11 }}>Add</button>
          </div>
        )}

        {activeWatchlist && (
          <div style={{ display: 'flex', gap: 4 }}>
            <button onClick={() => {
              const name = window.prompt('Rename watchlist', activeWatchlist.name);
              if (name) rename(activeWatchlist.id, name);
            }} style={{ fontSize: 10, color: 'var(--text-muted)', border: 'none', background: 'transparent', cursor: 'pointer' }}>Rename</button>
            <button onClick={() => remove(activeWatchlist.id)} style={{ fontSize: 10, color: 'var(--red)', border: 'none', background: 'transparent', cursor: 'pointer' }}>Delete</button>
          </div>
        )}
      </div>

      <div style={{ padding: '6px 14px', borderBottom: '1px solid var(--border-light)', fontSize: 10, color: 'var(--text-muted)' }}>
        {loading ? 'Loading…' : `${activeWatchlist?.name ?? 'Watchlist'} · ${rows.length} symbols`}
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {rows.map(stock => (
          <div key={stock.ticker} style={{ position: 'relative' }}>
            <StockCard stock={stock} active={selected === stock.ticker} onClick={() => onSelect(stock.ticker)} />
            {activeWatchlist && (
              <button
                onClick={() => removeSymbol(activeWatchlist.id, stock.ticker)}
                title="Remove from watchlist"
                style={{
                  position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                  border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer',
                }}
              >×</button>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
};

export default Sidebar;
