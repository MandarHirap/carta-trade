# CartaTrade

A professional fintech trading dashboard inspired by Zerodha Kite and TradingView.

## Stack

- React 18 + TypeScript
- Vite 5
- IBM Plex Mono (data typography) + DM Sans (UI typography)
- No CSS framework — plain inline styles + one global CSS file

## Getting Started

```bash
npm install
npm run dev
```

## Project Structure

```
src/
  components/
    Navbar.tsx        # Top bar: logo, search, profile
    Sidebar.tsx       # Watchlist panel (left)
    StockCard.tsx     # Individual watchlist row
    ChartSection.tsx  # Main chart area + timeframe selectors
    BottomBar.tsx     # OHLCV + fundamentals panels
    RightPanel.tsx    # Indices, quick trade, positions
  data/
    market.ts         # Sample data (replace with API calls)
  hooks/
    useChartData.ts   # Chart path generation (replace with real data)
  types/
    index.ts          # TypeScript interfaces
  styles/
    globals.css       # Global resets + CSS variables
  App.tsx
  main.tsx
```

## Connecting a Real Backend

### WebSocket for live prices
Replace the static `WATCHLIST` in `data/market.ts` with a WebSocket subscription:

```ts
// hooks/useLivePrice.ts
const ws = new WebSocket('wss://your-broker-api/stream');
ws.onmessage = (e) => {
  const { ticker, ltp, chg } = JSON.parse(e.data);
  setStocks(prev => prev.map(s => s.ticker === ticker ? { ...s, price: ltp, chg } : s));
};
```

### Chart data
The `useChartData` hook returns a generated SVG path. Replace with real OHLC candle data and integrate `lightweight-charts` (TradingView):

```bash
npm install lightweight-charts
```

```ts
// In ChartSection.tsx
import { createChart } from 'lightweight-charts';
const chart = createChart(containerRef.current, { width: 600, height: 200 });
const series = chart.addLineSeries({ color: '#2d6a4f' });
series.setData(ohlcData); // { time: '2024-01-01', value: 2847.35 }[]
```

### REST API for stock details
Replace `STOCK_DETAILS` with fetch calls to your broker's quote API.

## Design Tokens

All color primitives are in `src/styles/globals.css` as CSS variables:

| Variable        | Value      | Usage                      |
|-----------------|------------|----------------------------|
| `--green`       | `#2d6a4f`  | Positive price movement    |
| `--red`         | `#c0392b`  | Negative price movement    |
| `--surface`     | `#ffffff`  | Panel backgrounds          |
| `--bg`          | `#f5f5f2`  | Page background            |
| `--border`      | `#e8e8e4`  | Panel borders              |
| `--text-muted`  | `#a0a09a`  | Labels, metadata           |
| `--font-mono`   | IBM Plex Mono | Prices, percentages     |
