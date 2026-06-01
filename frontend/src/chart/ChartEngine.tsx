import { useEffect, useRef, useState } from 'react';
import {
  createChart,
  CandlestickSeries,
  BarSeries,
  LineSeries,
  AreaSeries,
  HistogramSeries,
  type IChartApi,
  type ISeriesApi,
  type Time,
} from 'lightweight-charts';
import type { ChartInterval, ChartStyle, IndicatorId, ChartDrawingShape } from '../types/chart';
import type { StockHistoryPoint } from '../types/stocks';
import { applyVisibleRange, generateFallbackOhlc, toCandleBars, toHeikinAshi } from './chartData';
import { buildChartOptions, getChartPalette } from '../utils/chartTheme';
import {
  computeBollinger, computeEma, computeMacd, computeRsi, computeSma, computeVwap,
} from './indicators';
import { DrawingManager, renderDrawingsOverlay } from './drawingManager';
import { KeyboardShortcutManager } from './keyboardManager';

interface ChartEngineProps {
  ticker: string;
  interval: ChartInterval;
  history: StockHistoryPoint[];
  chartStyle: ChartStyle;
  indicators: IndicatorId[];
  isDark: boolean;
  livePrice?: number;
  activeTool: ChartDrawingShape['type'] | 'none';
  onToolChange: (tool: ChartDrawingShape['type'] | 'none') => void;
  drawings: ChartDrawingShape[];
  onDrawingsChange: (drawings: ChartDrawingShape[]) => void;
  onCrosshair?: (payload: { price: number; time: string | number } | null) => void;
}

const OVERLAY_COLORS = { sma20: '#2962FF', sma50: '#FF6D00', ema21: '#AA00FF', vwap: '#00897B' };

export default function ChartEngine({
  ticker, interval, history, chartStyle, indicators, isDark, livePrice = 0,
  activeTool, onToolChange, drawings, onDrawingsChange, onCrosshair,
}: ChartEngineProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainSeriesRef = useRef<ISeriesApi<'Candlestick'> | ISeriesApi<'Line'> | ISeriesApi<'Area'> | null>(null);
  const drawingManagerRef = useRef(new DrawingManager());
  const [panMode, setPanMode] = useState(false);
  const intervalRef = useRef(interval);

  useEffect(() => { intervalRef.current = interval; }, [interval]);
  useEffect(() => { drawingManagerRef.current.load(drawings); }, [drawings]);
  useEffect(() => { drawingManagerRef.current.setTool(activeTool); }, [activeTool]);

  useEffect(() => {
    const container = containerRef.current;
    const wrap = wrapRef.current;
    if (!container || !wrap) return;

    chartRef.current?.remove();
    chartRef.current = null;

    const bars = history.length > 1 ? toCandleBars(history) : generateFallbackOhlc(ticker);
    const displayBars = chartStyle === 'heikin' ? toHeikinAshi(bars) : bars;
    const palette = getChartPalette(isDark);
    const chart = createChart(container, { ...buildChartOptions(isDark), autoSize: true });
    chartRef.current = chart;

    const hasRsi = indicators.includes('rsi14');
    const hasMacd = indicators.includes('macd');
    if (hasRsi || hasMacd) chart.panes()[0].setStretchFactor(0.58);
    if (hasRsi) chart.addPane().setStretchFactor(0.21);
    if (hasMacd) chart.addPane().setStretchFactor(0.21);
    const rsiPane = hasRsi ? 1 : -1;
    const macdPane = hasRsi ? (hasMacd ? 2 : -1) : (hasMacd ? 1 : -1);

    const ohlc = displayBars.map(b => ({ time: b.time as Time, open: b.open, high: b.high, low: b.low, close: b.close }));

    if (chartStyle === 'candles' || chartStyle === 'heikin') {
      const s = chart.addSeries(CandlestickSeries, {
        upColor: palette.up, downColor: palette.down,
        borderUpColor: palette.up, borderDownColor: palette.down,
        wickUpColor: palette.up, wickDownColor: palette.down,
      }, 0);
      s.setData(ohlc);
      mainSeriesRef.current = s;
    } else if (chartStyle === 'bars') {
      const s = chart.addSeries(BarSeries, { upColor: palette.up, downColor: palette.down }, 0);
      s.setData(ohlc);
      mainSeriesRef.current = s as unknown as ISeriesApi<'Candlestick'>;
    } else if (chartStyle === 'line') {
      const s = chart.addSeries(LineSeries, { color: palette.up, lineWidth: 2 }, 0);
      s.setData(displayBars.map(b => ({ time: b.time as Time, value: b.close })));
      mainSeriesRef.current = s;
    } else {
      const s = chart.addSeries(AreaSeries, {
        lineColor: palette.up,
        topColor: isDark ? 'rgba(96,185,130,0.28)' : 'rgba(45,106,79,0.22)',
        bottomColor: 'rgba(0,0,0,0)',
        lineWidth: 2,
      }, 0);
      s.setData(displayBars.map(b => ({ time: b.time as Time, value: b.close })));
      mainSeriesRef.current = s;
    }

    const vol = chart.addSeries(HistogramSeries, { priceFormat: { type: 'volume' }, priceScaleId: 'volume' }, 0);
    vol.setData(displayBars.map(b => ({
      time: b.time as Time, value: b.volume,
      color: b.close >= b.open ? palette.volumeUp : palette.volumeDown,
    })));
    vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });

    if (indicators.includes('sma20')) chart.addSeries(LineSeries, { color: OVERLAY_COLORS.sma20, lineWidth: 1, title: 'SMA 20', priceLineVisible: false, lastValueVisible: false }, 0).setData(computeSma(bars, 20).map(p => ({ ...p, time: p.time as Time })));
    if (indicators.includes('sma50')) chart.addSeries(LineSeries, { color: OVERLAY_COLORS.sma50, lineWidth: 1, title: 'SMA 50', priceLineVisible: false, lastValueVisible: false }, 0).setData(computeSma(bars, 50).map(p => ({ ...p, time: p.time as Time })));
    if (indicators.includes('ema21')) chart.addSeries(LineSeries, { color: OVERLAY_COLORS.ema21, lineWidth: 1, title: 'EMA 21', priceLineVisible: false, lastValueVisible: false }, 0).setData(computeEma(bars, 21).map(p => ({ ...p, time: p.time as Time })));
    if (indicators.includes('vwap')) chart.addSeries(LineSeries, { color: OVERLAY_COLORS.vwap, lineWidth: 1, title: 'VWAP', priceLineVisible: false, lastValueVisible: false }, 0).setData(computeVwap(bars).map(p => ({ ...p, time: p.time as Time })));
    if (indicators.includes('bb20')) {
      const bb = computeBollinger(bars);
      chart.addSeries(LineSeries, { color: '#787B86', lineWidth: 1, title: 'BB Upper', priceLineVisible: false, lastValueVisible: false }, 0).setData(bb.upper.map(p => ({ ...p, time: p.time as Time })));
      chart.addSeries(LineSeries, { color: '#787B86', lineWidth: 1, title: 'BB Mid', priceLineVisible: false, lastValueVisible: false }, 0).setData(bb.middle.map(p => ({ ...p, time: p.time as Time })));
      chart.addSeries(LineSeries, { color: '#787B86', lineWidth: 1, title: 'BB Lower', priceLineVisible: false, lastValueVisible: false }, 0).setData(bb.lower.map(p => ({ ...p, time: p.time as Time })));
    }
    if (hasRsi && rsiPane >= 0) {
      const rsi = chart.addSeries(LineSeries, { color: '#7E57C2', lineWidth: 1, title: 'RSI 14' }, rsiPane);
      rsi.setData(computeRsi(bars).map(p => ({ ...p, time: p.time as Time })));
    }
    if (hasMacd && macdPane >= 0) {
      const { macd, signal, histogram } = computeMacd(bars);
      chart.addSeries(HistogramSeries, {}, macdPane).setData(histogram.map(p => ({ ...p, time: p.time as Time })));
      chart.addSeries(LineSeries, { color: '#2962FF', lineWidth: 1 }, macdPane).setData(macd.map(p => ({ ...p, time: p.time as Time })));
      chart.addSeries(LineSeries, { color: '#FF6D00', lineWidth: 1 }, macdPane).setData(signal.map(p => ({ ...p, time: p.time as Time })));
    }

    applyVisibleRange(chart.timeScale(), displayBars.length, intervalRef.current);

    chart.subscribeCrosshairMove(param => {
      if (!param.time || !param.seriesData.size) {
        onCrosshair?.(null);
        return;
      }
      const series = mainSeriesRef.current;
      if (!series) return;
      const data = param.seriesData.get(series);
      if (!data) return;
      const price = 'close' in data ? Number(data.close) : Number((data as { value: number }).value);
      onCrosshair?.({ price, time: param.time as string | number });
    });

    const redraw = () => {
      const overlay = overlayRef.current;
      const chartApi = chartRef.current;
      const series = mainSeriesRef.current;
      if (!overlay || !chartApi || !series) return;
      overlay.width = wrap.clientWidth;
      overlay.height = wrap.clientHeight;
      const dm = drawingManagerRef.current;
      renderDrawingsOverlay(overlay, dm.drawings, dm.draft, point => {
        const x = chartApi.timeScale().timeToCoordinate(point.time as Time);
        const y = series.priceToCoordinate(point.price);
        if (x == null || y == null) return null;
        return { x, y };
      });
    };

    chart.timeScale().subscribeVisibleLogicalRangeChange(redraw);
    const ro = new ResizeObserver(redraw);
    ro.observe(wrap);

    const km = new KeyboardShortcutManager();
    const detach = km.attach(wrap);
    km.register({ id: 'esc', keys: ['esc'], handler: () => { drawingManagerRef.current.cancelDraft(); onToolChange('none'); redraw(); } });
    km.register({ id: 'delete', keys: ['delete'], handler: () => { drawingManagerRef.current.deleteSelected(); onDrawingsChange([...drawingManagerRef.current.drawings]); redraw(); } });
    km.register({ id: 'undo', keys: ['cmd', 'z'], handler: () => { drawingManagerRef.current.undo(); onDrawingsChange([...drawingManagerRef.current.drawings]); redraw(); } });
    km.register({ id: 'redo', keys: ['cmd', 'shift', 'z'], handler: () => { drawingManagerRef.current.redo(); onDrawingsChange([...drawingManagerRef.current.drawings]); redraw(); } });
    km.register({ id: 'pan', keys: ['space'], handler: () => setPanMode(true) });
    km.register({ id: 'zoom-in', keys: ['='], handler: () => chart.timeScale().scrollToPosition(chart.timeScale().scrollPosition() + 5, false) });
    km.register({ id: 'zoom-out', keys: ['-'], handler: () => chart.timeScale().scrollToPosition(chart.timeScale().scrollPosition() - 5, false) });

    wrap.addEventListener('keyup', e => { if (e.code === 'Space') setPanMode(false); });

    return () => {
      detach();
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [ticker, history, chartStyle, indicators, isDark]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const bars = history.length > 1 ? toCandleBars(history) : generateFallbackOhlc(ticker);
    applyVisibleRange(chart.timeScale(), bars.length, interval);
  }, [interval, history, ticker]);

  useEffect(() => {
    if (!livePrice || !mainSeriesRef.current || !history.length) return;
    const last = history[history.length - 1];
    const next = {
      time: last.time as Time,
      open: last.open,
      high: Math.max(last.high, livePrice),
      low: Math.min(last.low, livePrice),
      close: livePrice,
    };
    if (chartStyle === 'candles' || chartStyle === 'heikin') {
      (mainSeriesRef.current as ISeriesApi<'Candlestick'>).update(next);
    } else {
      (mainSeriesRef.current as ISeriesApi<'Line'>).update({ time: last.time as Time, value: livePrice });
    }
  }, [livePrice, history, chartStyle]);

  return (
    <div ref={wrapRef} style={{ width: '100%', height: '100%', minHeight: 280, position: 'relative', cursor: panMode ? 'grab' : 'crosshair' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      <canvas ref={overlayRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
    </div>
  );
}
