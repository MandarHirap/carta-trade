import React, { useEffect, useMemo, useState } from 'react';
import ChartEngine from '../chart/ChartEngine';
import ChartToolbar from './ChartToolbar';
import { useChartHistory } from '../hooks/useChartHistory';
import { STOCK_DETAILS, DEFAULT_STOCK } from '../data/market';
import type { StockData } from '../types/stocks';
import type { ChartDrawingShape, ChartInterval, ChartStyle, DrawingToolId, IndicatorId } from '../types/chart';
import { formatCurrency } from '../utils/format';

interface ChartSectionProps {
  ticker: string;
  quote: StockData | null;
  loading: boolean;
  error: string | null;
  isDark: boolean;
}

const ChartSection: React.FC<ChartSectionProps> = ({ ticker, quote, loading, error, isDark }) => {
  const [interval, setInterval] = useState<ChartInterval>('1D');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('candles');
  const [indicators, setIndicators] = useState<IndicatorId[]>([]);
  const [activeTool, setActiveTool] = useState<DrawingToolId>('none');
  const [drawings, setDrawings] = useState<ChartDrawingShape[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [crosshair, setCrosshair] = useState<{ price: number; time: string | number } | null>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);

  const { history, loading: historyLoading, error: historyError } = useChartHistory(ticker, interval);
  const fallbackData = STOCK_DETAILS[ticker] ?? DEFAULT_STOCK;
  const price = quote?.price ?? fallbackData.price;
  const change = quote?.changePct ?? fallbackData.chg;
  const up = change >= 0;

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === panelRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) await panelRef.current?.requestFullscreen();
    else await document.exitFullscreen();
  };

  const headerPrice = crosshair?.price ?? price;

  return (
    <div ref={panelRef} style={{
      background: 'var(--surface)', margin: isFullscreen ? 0 : '8px 6px 4px 6px',
      borderRadius: isFullscreen ? 0 : 8, border: isFullscreen ? 'none' : '1px solid var(--border)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0,
      height: isFullscreen ? '100vh' : undefined,
    }}>
      <div style={{
        padding: '12px 16px 10px', borderBottom: '1px solid var(--border-light)',
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, flexShrink: 0,
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{ticker}</span>
            <span style={{ fontSize: 22, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
              {formatCurrency(headerPrice)}
            </span>
            <span style={{
              fontSize: 11, fontFamily: 'var(--font-mono)', padding: '2px 7px', borderRadius: 4,
              background: up ? 'var(--green-bg)' : 'var(--red-bg)', color: up ? 'var(--green)' : 'var(--red)',
            }}>
              {up ? '+' : ''}{change.toFixed(2)}%
            </span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
            NSE · {interval} · {loading || historyLoading ? 'Refreshing' : error || historyError ? 'Fallback' : 'Live'}
            {crosshair && ` · Crosshair ${formatCurrency(crosshair.price)}`}
          </div>
        </div>
      </div>

      <ChartToolbar
        interval={interval}
        onIntervalChange={setInterval}
        chartStyle={chartStyle}
        onChartStyleChange={setChartStyle}
        indicators={indicators}
        onIndicatorsChange={setIndicators}
        activeTool={activeTool}
        onToolChange={setActiveTool}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
      />

      <div style={{ flex: 1, padding: '4px 8px 8px', minHeight: 0 }}>
        <ChartEngine
          ticker={ticker}
          interval={interval}
          history={history}
          chartStyle={chartStyle}
          indicators={indicators}
          isDark={isDark}
          livePrice={quote?.price}
          activeTool={activeTool}
          onToolChange={setActiveTool}
          drawings={drawings}
          onDrawingsChange={setDrawings}
          onCrosshair={setCrosshair}
        />
      </div>
    </div>
  );
};

export default ChartSection;
