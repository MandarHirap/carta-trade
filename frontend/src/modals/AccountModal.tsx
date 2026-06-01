import React, { useEffect, useState } from 'react';
import { useAuth } from '../store/AuthContext';
import { useTrading } from '../store/TradingContext';
import { getAnalytics } from '../services/api';
import type { AnalyticsSummary } from '../types/trading';
import { formatCurrency } from '../utils/format';

interface AccountModalProps {
  onClose: () => void;
}

type Tab = 'overview' | 'analytics' | 'settings';

const AccountModal: React.FC<AccountModalProps> = ({ onClose }) => {
  const { summary, addFunds, resetPortfolio } = useTrading();
  const { user, logout } = useAuth();
  const [amount, setAmount] = useState(100000);
  const [tab, setTab] = useState<Tab>('overview');
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);

  useEffect(() => {
    getAnalytics().then(setAnalytics).catch(() => setAnalytics(null));
  }, [summary]);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(13,13,13,0.28)', display: 'flex', justifyContent: 'flex-end' }}>
      <aside style={{ width: 400, maxWidth: '100%', height: '100%', background: 'var(--surface)', borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: 16, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>{user?.name ?? 'CartaTrade User'}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{user?.email ?? 'Paper trading account'}</div>
          </div>
          <button onClick={onClose} style={{ border: '1px solid var(--border)', background: 'var(--surface)', width: 28, height: 28, borderRadius: 6 }}>×</button>
        </div>

        <div style={{ display: 'flex', gap: 4, padding: '8px 16px', borderBottom: '1px solid var(--border-light)' }}>
          {(['overview', 'analytics', 'settings'] as Tab[]).map(next => (
            <button key={next} onClick={() => setTab(next)} style={{
              padding: '4px 10px', borderRadius: 4, border: 'none', fontSize: 11, fontWeight: 600, cursor: 'pointer',
              background: tab === next ? 'var(--surface-active)' : 'transparent', color: tab === next ? 'var(--text-primary)' : 'var(--text-muted)',
              textTransform: 'capitalize',
            }}>{next}</button>
          ))}
        </div>

        <div style={{ padding: 16, overflowY: 'auto', flex: 1 }}>
          {tab === 'overview' && (
            <div style={{ display: 'grid', gap: 10 }}>
              {[['Available balance', summary.availableBalance], ['Portfolio value', summary.portfolioValue], ['Net worth', summary.netWorth], ['Total P&L', summary.totalPnl], ['Daily P&L', summary.dailyPnl]].map(([label, value]) => {
                const numeric = value as number;
                const isPnl = String(label).includes('P&L');
                return (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-light)', fontSize: 12 }}>
                    <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: isPnl ? (numeric >= 0 ? 'var(--green)' : 'var(--red)') : 'var(--text-primary)' }}>{formatCurrency(numeric)}</span>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'analytics' && analytics && (
            <div style={{ display: 'grid', gap: 10, fontSize: 12 }}>
              {[['Win rate', `${analytics.winRate}%`], ['Total trades', analytics.totalTrades], ['Open orders', analytics.openOrders], ['Executed orders', analytics.executedOrders], ['Realized P&L', formatCurrency(analytics.realizedPnl)], ['Unrealized P&L', formatCurrency(analytics.unrealizedPnl)]].map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light)', padding: '6px 0' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{label}</span><span style={{ fontFamily: 'var(--font-mono)' }}>{value}</span>
                </div>
              ))}
              {analytics.bestTrade && <div style={{ fontSize: 11, color: 'var(--green)' }}>Best trade: {analytics.bestTrade.symbol} {formatCurrency(analytics.bestTrade.realizedPnl)}</div>}
              {analytics.worstTrade && <div style={{ fontSize: 11, color: 'var(--red)' }}>Worst trade: {analytics.worstTrade.symbol} {formatCurrency(analytics.worstTrade.realizedPnl)}</div>}
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Streak: {analytics.currentStreak.count} {analytics.currentStreak.type} trades</div>
              {analytics.sectorAllocation.map(item => (
                <div key={item.sector} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span>{item.sector}</span><span>{item.weight}%</span>
                </div>
              ))}
            </div>
          )}

          {tab === 'settings' && (
            <div style={{ display: 'grid', gap: 8 }}>
              <label style={{ display: 'grid', gap: 5, fontSize: 11, color: 'var(--text-muted)' }}>Add paper balance
                <input type="number" min={1} value={amount} onChange={e => setAmount(Math.max(1, Number(e.target.value)))}
                  style={{ height: 34, border: '1px solid var(--border)', borderRadius: 5, background: 'var(--input-bg)', padding: '0 10px', fontFamily: 'var(--font-mono)' }} />
              </label>
              <button onClick={() => addFunds(amount)} style={{ height: 34, border: 'none', borderRadius: 5, background: 'var(--green)', color: '#fff', fontWeight: 600 }}>Add Balance</button>
              <button onClick={resetPortfolio} style={{ height: 34, border: '1px solid var(--border)', borderRadius: 5, background: 'var(--surface)', color: 'var(--red)', fontWeight: 600 }}>Reset Portfolio</button>
            </div>
          )}
        </div>

        <div style={{ padding: 16, borderTop: '1px solid var(--border)' }}>
          <button onClick={logout} style={{ width: '100%', height: 30, border: '1px solid var(--border)', borderRadius: 5, background: 'var(--surface)', color: 'var(--text-secondary)' }}>Logout</button>
        </div>
      </aside>
    </div>
  );
};

export default AccountModal;
