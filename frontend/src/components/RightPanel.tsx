import React, { useState } from 'react';
import { INDICES, STOCK_DETAILS, DEFAULT_STOCK } from '../data/market';
import OrderModal from '../modals/OrderModal';
import { useTrading } from '../store/TradingContext';
import type { OrderSide } from '../types/trading';
import type { StockData, StockHistoryPoint } from '../types/stocks';
import { formatCurrency } from '../utils/format';

interface RightPanelProps {
  ticker: string;
  quote: StockData | null;
  history: StockHistoryPoint[];
  loading: boolean;
  error: string | null;
}

function formatVolume(volume: number): string {
  if (volume >= 10000000) return `${(volume / 10000000).toFixed(1)}Cr`;
  if (volume >= 100000) return `${(volume / 100000).toFixed(1)}L`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(1)}K`;
  return volume.toLocaleString('en-IN');
}

function getChangePercent(history: StockHistoryPoint[], fallback: number): number {
  if (history.length < 2) return fallback;
  const prev = history[history.length - 2].close;
  const latest = history[history.length - 1].close;
  return ((latest - prev) / prev) * 100;
}

const RightPanel: React.FC<RightPanelProps> = ({ ticker, quote, history, loading, error }) => {
  const { holdings, summary } = useTrading();
  const [orderSide, setOrderSide] = useState<OrderSide | null>(null);
  const fallbackData = STOCK_DETAILS[ticker] ?? DEFAULT_STOCK;
  const change = getChangePercent(history, fallbackData.chg);
  const data = {
    ...fallbackData,
    price: quote?.price ?? fallbackData.price,
    chg: change,
    vol: quote ? formatVolume(quote.volume) : fallbackData.vol,
  };
  const up = data.chg >= 0;
  const visibleHoldings = holdings.slice(0, 6);

  return (
    <>
      <aside style={{
        background: 'var(--surface)',
        borderLeft: '1px solid var(--border)',
        display: 'grid',
        gridTemplateRows: 'auto auto 1fr',
        overflow: 'hidden',
      }}>
      {/* Market indices */}
      <section style={{ borderBottom: '1px solid var(--border)', padding: '10px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 7px',
            borderRadius: 12, fontSize: 10, fontWeight: 500, background: 'var(--green-bg)', color: 'var(--green)',
          }}>
            <div style={{
              width: 5, height: 5, borderRadius: '50%', background: 'var(--green)',
              animation: 'none', boxShadow: '0 0 0 2px var(--green-bg)',
            }} />
            Market Open
          </div>
        </div>
        {INDICES.map(idx => (
          <div key={idx.name} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '4px 0', borderBottom: '1px solid var(--border-light)',
          }}>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{idx.name}</span>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, fontFamily: 'IBM Plex Mono, monospace', fontWeight: 500, color: 'var(--text-primary)' }}>
                {idx.val}
              </div>
              <div style={{
                fontSize: 10, fontFamily: 'IBM Plex Mono, monospace',
                color: idx.chg >= 0 ? 'var(--green)' : 'var(--red)',
              }}>
                {idx.chg >= 0 ? '+' : ''}{idx.chg.toFixed(2)}%
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Quick trade */}
      <section style={{ borderBottom: '1px solid var(--border)', padding: '10px 14px' }}>
        <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.8px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
          Quick Trade · {ticker}
        </div>
        <div style={{ fontSize: 10, color: error ? 'var(--red)' : 'var(--text-muted)', marginBottom: 6 }}>
          {loading ? 'Syncing backend quote...' : error ? 'Using fallback market data' : 'Synced with backend'}
        </div>
        {[
          ['LTP', data.price.toLocaleString('en-IN', { minimumFractionDigits: 2 }), ''],
          ['Change', `${up ? '+' : ''}${data.chg.toFixed(2)}%`, up ? 'var(--green)' : 'var(--red)'],
          ['Volume', data.vol, ''],
        ].map(([label, val, color]) => (
          <div key={label} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '3px 0', borderBottom: '1px solid var(--border-light)',
          }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</span>
            <span style={{
              fontSize: 11, fontWeight: 500, fontFamily: 'IBM Plex Mono, monospace',
              color: (color as string) || 'var(--text-primary)',
            }}>{val}</span>
          </div>
        ))}
        <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
          {(['BUY', 'SELL'] as OrderSide[]).map(action => (
            <button key={action} style={{
              flex: 1, height: 28, background: action === 'BUY' ? 'var(--green)' : 'var(--red)',
              color: '#fff', border: 'none', borderRadius: 5, fontSize: 12, fontWeight: 500,
              cursor: 'pointer', transition: 'filter .12s',
            }}
              onClick={() => setOrderSide(action)}
              onMouseEnter={e => (e.currentTarget.style.filter = 'brightness(0.9)')}
              onMouseLeave={e => (e.currentTarget.style.filter = 'none')}
            >{action}</button>
          ))}
        </div>
        <div style={{
          display: 'flex', justifyContent: 'space-between', marginTop: 8,
          fontSize: 10, color: 'var(--text-muted)',
        }}>
          <span>Available</span>
          <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{formatCurrency(summary.availableBalance)}</span>
        </div>
      </section>

      {/* Positions */}
      <section style={{ padding: '10px 14px', overflowY: 'auto' }}>
        <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.8px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
          Positions
        </div>
        {visibleHoldings.length === 0 && (
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            No active holdings. Use BUY to create a paper position.
          </div>
        )}
        {visibleHoldings.map(p => {
          const posUp = p.unrealizedPnl >= 0;
          return (
            <div key={p.symbol} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '5px 4px', borderBottom: '1px solid var(--border-light)', cursor: 'pointer', borderRadius: 3,
              margin: '0 -4px',
            }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>{p.symbol}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{p.quantity} shares · avg {p.averagePrice.toFixed(2)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, fontWeight: 500, fontFamily: 'IBM Plex Mono, monospace', color: posUp ? 'var(--green)' : 'var(--red)' }}>
                  {posUp ? '+' : ''}₹{Math.abs(p.unrealizedPnl).toFixed(0)}
                </div>
                <div style={{ fontSize: 10, fontFamily: 'IBM Plex Mono, monospace', color: posUp ? 'var(--green)' : 'var(--red)' }}>
                  {posUp ? '+' : ''}{p.returnPct.toFixed(2)}%
                </div>
              </div>
            </div>
          );
        })}
      </section>
      </aside>

      {orderSide && (
        <OrderModal
          symbol={ticker}
          side={orderSide}
          price={data.price}
          onClose={() => setOrderSide(null)}
        />
      )}
    </>
  );
};

export default RightPanel;
