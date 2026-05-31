import React from 'react';
import { INDICES, POSITIONS, STOCK_DETAILS, DEFAULT_STOCK } from '../data/market';

interface RightPanelProps { ticker: string }

const RightPanel: React.FC<RightPanelProps> = ({ ticker }) => {
  const data = STOCK_DETAILS[ticker] ?? DEFAULT_STOCK;
  const up = data.chg >= 0;

  return (
    <aside style={{
      background: '#fff',
      borderLeft: '1px solid #e8e8e4',
      display: 'grid',
      gridTemplateRows: 'auto auto 1fr',
      overflow: 'hidden',
    }}>
      {/* Market indices */}
      <section style={{ borderBottom: '1px solid #eeeeea', padding: '10px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 7px',
            borderRadius: 12, fontSize: 10, fontWeight: 500, background: '#e8f5ed', color: '#2d6a4f',
          }}>
            <div style={{
              width: 5, height: 5, borderRadius: '50%', background: '#2d6a4f',
              animation: 'none', boxShadow: '0 0 0 2px #b7dfcc',
            }} />
            Market Open
          </div>
        </div>
        {INDICES.map(idx => (
          <div key={idx.name} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '4px 0', borderBottom: '1px solid #f5f5f2',
          }}>
            <span style={{ fontSize: 11, color: '#555' }}>{idx.name}</span>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, fontFamily: 'IBM Plex Mono, monospace', fontWeight: 500, color: '#0d0d0d' }}>
                {idx.val}
              </div>
              <div style={{
                fontSize: 10, fontFamily: 'IBM Plex Mono, monospace',
                color: idx.chg >= 0 ? '#2d6a4f' : '#c0392b',
              }}>
                {idx.chg >= 0 ? '+' : ''}{idx.chg.toFixed(2)}%
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Quick trade */}
      <section style={{ borderBottom: '1px solid #eeeeea', padding: '10px 14px' }}>
        <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.8px', textTransform: 'uppercase', color: '#a0a09a', marginBottom: 8 }}>
          Quick Trade · {ticker}
        </div>
        {[
          ['LTP', data.price.toLocaleString('en-IN', { minimumFractionDigits: 2 }), ''],
          ['Change', `${up ? '+' : ''}${data.chg.toFixed(2)}%`, up ? '#2d6a4f' : '#c0392b'],
          ['Volume', data.vol, ''],
        ].map(([label, val, color]) => (
          <div key={label} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '3px 0', borderBottom: '1px solid #f5f5f2',
          }}>
            <span style={{ fontSize: 11, color: '#888' }}>{label}</span>
            <span style={{
              fontSize: 11, fontWeight: 500, fontFamily: 'IBM Plex Mono, monospace',
              color: (color as string) || '#0d0d0d',
            }}>{val}</span>
          </div>
        ))}
        <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
          {['Buy', 'Sell'].map(action => (
            <button key={action} style={{
              flex: 1, height: 28, background: action === 'Buy' ? '#2d6a4f' : '#c0392b',
              color: '#fff', border: 'none', borderRadius: 5, fontSize: 12, fontWeight: 500,
              cursor: 'pointer', transition: 'filter .12s',
            }}
              onMouseEnter={e => (e.currentTarget.style.filter = 'brightness(0.9)')}
              onMouseLeave={e => (e.currentTarget.style.filter = 'none')}
            >{action}</button>
          ))}
        </div>
      </section>

      {/* Positions */}
      <section style={{ padding: '10px 14px', overflowY: 'auto' }}>
        <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.8px', textTransform: 'uppercase', color: '#a0a09a', marginBottom: 8 }}>
          Positions
        </div>
        {POSITIONS.map(p => {
          const pnl = (p.ltp - p.avg) * p.qty;
          const pct = (p.ltp / p.avg - 1) * 100;
          const posUp = pnl >= 0;
          return (
            <div key={p.ticker} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '5px 4px', borderBottom: '1px solid #f5f5f2', cursor: 'pointer', borderRadius: 3,
              margin: '0 -4px',
            }}
              onMouseEnter={e => (e.currentTarget.style.background = '#f9f9f7')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 500, color: '#0d0d0d' }}>{p.ticker}</div>
                <div style={{ fontSize: 10, color: '#a0a09a' }}>{p.qty} shares · avg {p.avg.toFixed(2)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, fontWeight: 500, fontFamily: 'IBM Plex Mono, monospace', color: posUp ? '#2d6a4f' : '#c0392b' }}>
                  {posUp ? '+' : ''}₹{Math.abs(pnl).toFixed(0)}
                </div>
                <div style={{ fontSize: 10, fontFamily: 'IBM Plex Mono, monospace', color: posUp ? '#2d6a4f' : '#c0392b' }}>
                  {posUp ? '+' : ''}{pct.toFixed(2)}%
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </aside>
  );
};

export default RightPanel;
