import React, { useState } from 'react';
import { useTrading } from '../store/TradingContext';
import type { OrderStatus } from '../types/trading';
import { formatCurrency } from '../utils/format';

const TABS = ['Holdings', 'Open', 'Executed', 'Cancelled', 'Rejected'] as const;

const OrderBook: React.FC = () => {
  const { holdings, orders, cancelOrder } = useTrading();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Holdings');

  const filteredOrders = orders.filter(order => {
    const map: Record<(typeof TABS)[number], OrderStatus | null> = {
      Holdings: null, Open: 'OPEN', Executed: 'EXECUTED', Cancelled: 'CANCELLED', Rejected: 'REJECTED',
    };
    const status = map[tab];
    return status ? order.status === status : false;
  });

  return (
    <div style={{ margin: '0 6px 8px 6px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', minHeight: 0 }}>
      <div style={{ height: 34, borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 10px' }}>
        <div style={{ display: 'flex', gap: 4, overflowX: 'auto' }}>
          {TABS.map(nextTab => (
            <button key={nextTab} onClick={() => setTab(nextTab)} style={{
              height: 24, padding: '0 9px', borderRadius: 4, whiteSpace: 'nowrap',
              border: `1px solid ${tab === nextTab ? 'var(--text-primary)' : 'transparent'}`,
              background: tab === nextTab ? 'var(--text-primary)' : 'transparent',
              color: tab === nextTab ? 'var(--surface)' : 'var(--text-muted)', fontSize: 11, fontWeight: 600,
            }}>{nextTab}</button>
          ))}
        </div>
        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Order book</div>
      </div>

      <div style={{ maxHeight: 126, overflowY: 'auto' }}>
        {tab === 'Holdings' ? (
          holdings.length === 0 ? <Empty label="No holdings yet. Place a BUY order to start paper trading." /> :
          holdings.map(holding => (
            <div key={holding.symbol} style={rowStyle}>
              <div>
                <div style={titleStyle}>{holding.symbol}</div>
                <div style={subStyle}>{holding.quantity} qty · avg {formatCurrency(holding.averagePrice)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={titleStyle}>{formatCurrency(holding.currentValue)}</div>
                <div style={{ ...subStyle, color: holding.unrealizedPnl >= 0 ? 'var(--green)' : 'var(--red)' }}>
                  {formatCurrency(holding.unrealizedPnl)} · {holding.returnPct.toFixed(2)}%
                </div>
              </div>
            </div>
          ))
        ) : filteredOrders.length === 0 ? (
          <Empty label={`No ${tab.toLowerCase()} orders.`} />
        ) : filteredOrders.map(order => (
          <div key={order.id} style={rowStyle}>
            <div>
              <div style={titleStyle}>
                <span style={{ color: order.side === 'BUY' ? 'var(--green)' : 'var(--red)' }}>{order.side}</span> {order.symbol} · {order.type}
              </div>
              <div style={subStyle}>{order.quantity} qty · {new Date(order.timestamp).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={titleStyle}>{formatCurrency(order.price)}</div>
              {order.status === 'OPEN' ? (
                <button onClick={() => cancelOrder(order.id)} style={{ border: 'none', background: 'transparent', color: 'var(--red)', fontSize: 10, cursor: 'pointer' }}>Cancel</button>
              ) : (
                <div style={{ ...subStyle, color: order.realizedPnl >= 0 ? 'var(--green)' : 'var(--red)' }}>
                  {order.status === 'REJECTED' ? order.rejectionReason : formatCurrency(order.realizedPnl)}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const rowStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderBottom: '1px solid var(--border-light)', gap: 10 };
const titleStyle: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' };
const subStyle: React.CSSProperties = { fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' };
const Empty: React.FC<{ label: string }> = ({ label }) => <div style={{ padding: 14, fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>;

export default OrderBook;
