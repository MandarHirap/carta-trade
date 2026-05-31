import React, { useState } from 'react';
import { useChartData } from '../hooks/useChartData';
import { STOCK_DETAILS, DEFAULT_STOCK } from '../data/market';
import type { Timeframe } from '../types';

const TIMEFRAMES: Timeframe[] = ['1D', '1W', '1M', '1Y'];

interface ChartSVGProps { ticker: string; tf: Timeframe }

const ChartSVG: React.FC<ChartSVGProps> = ({ ticker, tf }) => {
  const { linePath, areaPath, isUp } = useChartData(ticker, tf);
  const lineColor = isUp ? '#2d6a4f' : '#c0392b';
  const gradId = `grad-${ticker}-${tf}`;

  return (
    <svg viewBox="0 0 600 190" preserveAspectRatio="none" style={{ width: '100%', height: '100%', display: 'block' }}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={lineColor} stopOpacity="0.10" />
          <stop offset="100%" stopColor={lineColor} stopOpacity="0.00" />
        </linearGradient>
      </defs>
      {[0.2, 0.4, 0.6, 0.8].map(y => (
        <line key={y} x1="0" y1={y * 190} x2="600" y2={y * 190} stroke="#f0f0ec" strokeWidth="1" />
      ))}
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path d={linePath} fill="none" stroke={lineColor} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
};

interface ChartSectionProps { ticker: string }

const ChartSection: React.FC<ChartSectionProps> = ({ ticker }) => {
  const [tf, setTf] = useState<Timeframe>('1D');
  const data = STOCK_DETAILS[ticker] ?? DEFAULT_STOCK;
  const up = data.chg >= 0;

  return (
    <div style={{
      background: '#fff', margin: '8px 6px 4px 6px', borderRadius: 8,
      border: '1px solid #e8e8e4', display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px 10px', borderBottom: '1px solid #f0f0ec',
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8,
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.3px' }}>{ticker}</span>
            <span style={{
              fontSize: 22, fontWeight: 600, fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '-0.5px',
            }}>
              {data.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <span style={{
              fontSize: 11, fontFamily: 'IBM Plex Mono, monospace', padding: '2px 7px',
              borderRadius: 4, background: up ? '#e8f5ed' : '#fde8e8', color: up ? '#2d6a4f' : '#c0392b',
            }}>
              {up ? '+' : ''}{data.chg.toFixed(2)}%
            </span>
          </div>
          <div style={{ fontSize: 11, color: '#a0a09a', marginTop: 2 }}>NSE · Equity · Real-time</div>
        </div>

        {/* Timeframe selectors */}
        <div style={{ display: 'flex', gap: 2 }}>
          {TIMEFRAMES.map(t => (
            <button
              key={t}
              onClick={() => setTf(t)}
              style={{
                padding: '3px 9px', borderRadius: 4, border: '1px solid transparent',
                fontSize: 11, fontWeight: 500, cursor: 'pointer', transition: 'all .12s',
                background: tf === t ? '#0d0d0d' : 'transparent',
                color: tf === t ? '#fff' : '#888',
                borderColor: tf === t ? '#0d0d0d' : 'transparent',
              }}
            >{t}</button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div style={{ flex: 1, padding: '8px 16px 0', minHeight: 0 }}>
        <ChartSVG key={`${ticker}-${tf}`} ticker={ticker} tf={tf} />
      </div>
    </div>
  );
};

export default ChartSection;
