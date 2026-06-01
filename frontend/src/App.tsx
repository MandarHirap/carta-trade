import React, { useEffect, useMemo, useState } from 'react';
import './styles/globals.css';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ChartSection from './components/ChartSection';
import BottomBar from './components/BottomBar';
import RightPanel from './components/RightPanel';
import OrderBook from './components/OrderBook';
import AuthScreen from './components/AuthScreen';
import AccountModal from './modals/AccountModal';
import { useStockData } from './hooks/useStockData';
import { AuthProvider, useAuth } from './store/AuthContext';
import { TradingProvider, useTrading } from './store/TradingContext';
import { WatchlistProvider, useWatchlists } from './store/WatchlistContext';
import { priceSocket } from './services/websocket';
import type { StockData } from './types/stocks';

const App: React.FC = () => (
  <AuthProvider>
    <AuthGate />
  </AuthProvider>
);

const AuthGate: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', color: 'var(--text-muted)' }}>Loading account...</div>;
  }
  if (!user) return <AuthScreen />;
  return (
    <TradingProvider initialBalance={user.paperBalance}>
      <WatchlistProvider>
        <TradingShell />
      </WatchlistProvider>
    </TradingProvider>
  );
};

const TradingShell: React.FC = () => {
  const { user } = useAuth();
  const { activeWatchlist } = useWatchlists();
  const [selectedTicker, setSelectedTicker] = useState('RELIANCE');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [accountOpen, setAccountOpen] = useState(false);
  const stockData = useStockData(selectedTicker);
  const { updateMarketPrice, refresh } = useTrading();
  const isDark = theme === 'dark';

  const initials = (user?.name ?? 'CT').split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
  const liveQuote = useMemo<StockData | null>(() => stockData.quote, [stockData.quote]);

  const watchSymbols = useMemo(() => {
    const base = activeWatchlist?.symbols ?? ['RELIANCE', 'TCS', 'INFY'];
    return [...new Set([selectedTicker, ...base])];
  }, [activeWatchlist, selectedTicker]);

  useEffect(() => {
    priceSocket.connect();
    const handler = (quotes: StockData[]) => {
      quotes.forEach(q => updateMarketPrice(q.symbol, q.price));
    };
    priceSocket.subscribe(handler);
    return () => priceSocket.unsubscribe(handler);
  }, [updateMarketPrice]);

  useEffect(() => {
    priceSocket.setSymbols(watchSymbols);
  }, [watchSymbols]);

  useEffect(() => {
    const timer = window.setInterval(() => { refresh(); }, 15000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  return (
    <div data-theme={theme} style={{
      display: 'grid', gridTemplateRows: '44px 1fr', gridTemplateColumns: '220px 1fr 220px',
      height: '100vh', background: 'var(--bg)', color: 'var(--text-primary)',
    }}>
      <Navbar
        selectedTicker={selectedTicker}
        onSelectStock={setSelectedTicker}
        isDark={isDark}
        onToggleTheme={() => setTheme(isDark ? 'light' : 'dark')}
        onOpenAccount={() => setAccountOpen(true)}
        initials={initials}
      />
      <Sidebar selected={selectedTicker} onSelect={setSelectedTicker} />
      <main style={{ display: 'grid', gridTemplateRows: '1fr 140px 180px', background: 'var(--bg)', overflow: 'hidden' }}>
        <ChartSection ticker={selectedTicker} quote={liveQuote} loading={stockData.loading} error={stockData.error} isDark={isDark} />
        <BottomBar ticker={selectedTicker} quote={liveQuote} history={stockData.history} />
        <OrderBook />
      </main>
      <RightPanel ticker={selectedTicker} quote={liveQuote} history={stockData.history} loading={stockData.loading} error={stockData.error} />
      {accountOpen && <AccountModal onClose={() => setAccountOpen(false)} />}
    </div>
  );
};

export default App;
