import React, { useMemo, useState } from 'react';
import { useTrading } from '../store/TradingContext';
import type { OrderSide, OrderType } from '../types/trading';
import { formatCurrency } from '../utils/format';

interface OrderModalProps {
  symbol: string;
  side: OrderSide;
  price: number;
  onClose: () => void;
}

const ORDER_TYPES: OrderType[] = ['MARKET', 'LIMIT', 'SL', 'SL-M'];

const OrderModal: React.FC<OrderModalProps> = ({ symbol, side, price, onClose }) => {
  const { executeOrder, summary, getHolding } = useTrading();
  const [quantity, setQuantity] = useState(1);
  const [orderType, setOrderType] = useState<OrderType>('MARKET');
  const [limitPrice, setLimitPrice] = useState(price);
  const [stopPrice, setStopPrice] = useState(price * 0.98);
  const [targetPrice, setTargetPrice] = useState(price * 1.02);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const holding = getHolding(symbol);
  const isBuy = side === 'BUY';

  const executionPrice = useMemo(() => {
    if (orderType === 'MARKET') return price;
    if (orderType === 'LIMIT') return limitPrice;
    return stopPrice;
  }, [orderType, price, limitPrice, stopPrice]);

  const estimatedValue = quantity * executionPrice;

  async function submitOrder() {
    setSubmitting(true);
    setMessage('');
    try {
      const order = await executeOrder({
        symbol,
        side,
        type: orderType,
        quantity,
        limitPrice: orderType === 'LIMIT' ? limitPrice : undefined,
        stopPrice: orderType === 'SL' || orderType === 'SL-M' ? stopPrice : undefined,
        targetPrice: targetPrice || undefined,
      });
      if (order.status === 'EXECUTED' || order.status === 'OPEN') {
        onClose();
        return;
      }
      setMessage(order.rejectionReason ?? 'Order rejected');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Order failed');
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(13,13,13,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ width: 440, maxWidth: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, boxShadow: '0 18px 45px rgba(0,0,0,0.20)', overflow: 'hidden' }}>
        <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>{side} {symbol}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>NSE · Paper order · LTP {formatCurrency(price)}</div>
          </div>
          <button onClick={onClose} style={{ border: '1px solid var(--border)', background: 'var(--surface)', width: 28, height: 28, borderRadius: 6 }}>×</button>
        </div>

        <div style={{ padding: 14, display: 'grid', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {ORDER_TYPES.map(type => (
              <button key={type} onClick={() => setOrderType(type)} style={{
                height: 30, borderRadius: 5, border: `1px solid ${orderType === type ? 'var(--text-primary)' : 'var(--border)'}`,
                background: orderType === type ? 'var(--text-primary)' : 'var(--surface)',
                color: orderType === type ? 'var(--surface)' : 'var(--text-secondary)', fontSize: 11, fontWeight: 600,
              }}>{type}</button>
            ))}
          </div>

          <label style={{ display: 'grid', gap: 5, fontSize: 11, color: 'var(--text-muted)' }}>Quantity
            <input type="number" min={1} value={quantity} onChange={e => setQuantity(Math.max(1, Number(e.target.value)))}
              style={{ height: 34, border: '1px solid var(--border)', borderRadius: 5, background: 'var(--input-bg)', padding: '0 10px', fontFamily: 'var(--font-mono)' }} />
          </label>

          {orderType === 'LIMIT' && (
            <label style={{ display: 'grid', gap: 5, fontSize: 11, color: 'var(--text-muted)' }}>Limit price
              <input type="number" min={0.05} step={0.05} value={limitPrice} onChange={e => setLimitPrice(Number(e.target.value))}
                style={{ height: 34, border: '1px solid var(--border)', borderRadius: 5, background: 'var(--input-bg)', padding: '0 10px', fontFamily: 'var(--font-mono)' }} />
            </label>
          )}

          {(orderType === 'SL' || orderType === 'SL-M') && (
            <label style={{ display: 'grid', gap: 5, fontSize: 11, color: 'var(--text-muted)' }}>Stop loss trigger
              <input type="number" min={0.05} step={0.05} value={stopPrice} onChange={e => setStopPrice(Number(e.target.value))}
                style={{ height: 34, border: '1px solid var(--border)', borderRadius: 5, background: 'var(--input-bg)', padding: '0 10px', fontFamily: 'var(--font-mono)' }} />
            </label>
          )}

          <label style={{ display: 'grid', gap: 5, fontSize: 11, color: 'var(--text-muted)' }}>Target price (optional)
            <input type="number" min={0.05} step={0.05} value={targetPrice} onChange={e => setTargetPrice(Number(e.target.value))}
              style={{ height: 34, border: '1px solid var(--border)', borderRadius: 5, background: 'var(--input-bg)', padding: '0 10px', fontFamily: 'var(--font-mono)' }} />
          </label>

          <div style={{ border: '1px solid var(--border-light)', borderRadius: 6, padding: 10, display: 'grid', gap: 7 }}>
            {[['Estimated value', formatCurrency(estimatedValue)], ['Available balance', formatCurrency(summary.availableBalance)], ['Current holding', `${holding?.quantity ?? 0} shares`]].map(([label, value]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{value}</span>
              </div>
            ))}
          </div>

          {message && <div style={{ fontSize: 11, color: 'var(--red)' }}>{message}</div>}

          {!confirmOpen ? (
            <button onClick={() => setConfirmOpen(true)} style={{ height: 36, border: 'none', borderRadius: 5, background: isBuy ? 'var(--green)' : 'var(--red)', color: '#fff', fontWeight: 600 }}>
              Review {side} Order
            </button>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                Confirm {orderType} {side} {quantity} {symbol} @ {formatCurrency(executionPrice)}?
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button onClick={() => setConfirmOpen(false)} style={{ height: 34, border: '1px solid var(--border)', borderRadius: 5, background: 'var(--surface)' }}>Back</button>
                <button onClick={submitOrder} disabled={submitting} style={{ height: 34, border: 'none', borderRadius: 5, background: isBuy ? 'var(--green)' : 'var(--red)', color: '#fff', fontWeight: 600 }}>
                  {submitting ? 'Placing…' : `Confirm ${side}`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderModal;
