import React, { useEffect, useRef, useState } from 'react';
import { useStockSearch } from '../hooks/useStockData';
import { useWatchlists } from '../store/WatchlistContext';

interface NavbarProps {
  selectedTicker: string;
  onSelectStock: (ticker: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenAccount: () => void;
  initials: string;
}

const Navbar: React.FC<NavbarProps> = ({ selectedTicker, onSelectStock, isDark, onToggleTheme, onOpenAccount, initials }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const { results, loading, error } = useStockSearch(query, open);
  const { watchlists, addSymbol } = useWatchlists();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuFor) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuFor(null);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuFor]);

  return (
    <nav style={{
      gridColumn: '1 / -1', background: 'var(--surface)', borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', padding: '0 16px', gap: 12, height: 44, zIndex: 10,
    }}>
      <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: '-0.3px', whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>
        Carta<span style={{ color: '#2d6a4f' }}>Trade</span>
      </div>

      <div style={{ flex: 1, maxWidth: 420, margin: '0 auto', position: 'relative' }}>
        <span style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 14 }}>⌕</span>
        <input
          placeholder="Search stocks, ETFs, indices…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          style={{
            width: '100%', height: 28, border: '1px solid var(--border)', borderRadius: 6,
            padding: '0 10px 0 30px', fontSize: 12, background: 'var(--input-bg)', color: 'var(--text-primary)',
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
        {open && (
          <div style={{
            position: 'absolute', top: 34, left: 0, right: 0, zIndex: 20,
            background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6,
            boxShadow: '0 10px 30px rgba(13, 13, 13, 0.10)', overflow: 'hidden',
          }}>
            <div style={{ padding: '7px 10px', borderBottom: '1px solid var(--border-light)', fontSize: 10, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
              <span>NSE Equity</span><span>{loading ? 'Loading' : `${results.length} results`}</span>
            </div>
            <div style={{ maxHeight: 360, overflowY: 'auto' }}>
              {error && <div style={{ padding: 10, fontSize: 11, color: 'var(--red)' }}>Could not load NSE stocks</div>}
              {!error && !loading && results.length === 0 && <div style={{ padding: 10, fontSize: 11, color: 'var(--text-muted)' }}>No stocks found</div>}
              {results.map(stock => (
                <div key={stock.symbol} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                  padding: '8px 10px', borderBottom: '1px solid var(--border-light)',
                  background: stock.symbol === selectedTicker ? 'var(--surface-active)' : 'var(--surface)',
                }}>
                  <button
                    onMouseDown={e => { e.preventDefault(); onSelectStock(stock.symbol); setQuery(stock.symbol); setOpen(false); }}
                    style={{ flex: 1, border: 'none', background: 'transparent', textAlign: 'left', cursor: 'pointer', padding: 0 }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{stock.symbol}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{stock.name}</div>
                  </button>
                  <div ref={menuFor === stock.symbol ? menuRef : undefined} style={{ position: 'relative' }}>
                    <button
                      onMouseDown={e => { e.preventDefault(); setMenuFor(menuFor === stock.symbol ? null : stock.symbol); }}
                      style={{ border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-secondary)', borderRadius: 4, fontSize: 10, padding: '4px 8px', cursor: 'pointer' }}
                    >
                      Add ▾
                    </button>
                    {menuFor === stock.symbol && (
                      <div style={{
                        position: 'absolute', top: 'calc(100% + 4px)', right: 0, minWidth: 140, zIndex: 30,
                        background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6, boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                      }}>
                        {watchlists.map(list => (
                          <button key={list.id} onMouseDown={async e => {
                            e.preventDefault();
                            await addSymbol(list.id, stock.symbol);
                            setMenuFor(null);
                          }} style={{
                            display: 'block', width: '100%', textAlign: 'left', border: 'none', background: 'transparent',
                            padding: '7px 10px', fontSize: 11, color: 'var(--text-secondary)', cursor: 'pointer',
                          }}>
                            {list.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
        <button type="button" aria-label="Toggle dark theme" aria-pressed={isDark} onClick={onToggleTheme} style={{
          width: 44, height: 24, border: '1px solid var(--border)', borderRadius: 999,
          background: isDark ? '#263241' : '#edf0e9', padding: 2, display: 'flex', alignItems: 'center', justifyContent: isDark ? 'flex-end' : 'flex-start',
        }}>
          <span style={{ width: 18, height: 18, borderRadius: '50%', background: isDark ? '#f4f5f7' : '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10 }}>
            {isDark ? '☾' : '☼'}
          </span>
        </button>
        <button onClick={onOpenAccount} style={{
          width: 28, height: 28, borderRadius: '50%', background: 'var(--text-primary)', color: 'var(--surface)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 500, border: 'none', cursor: 'pointer',
        }}>{initials}</button>
      </div>
    </nav>
  );
};

export default Navbar;
