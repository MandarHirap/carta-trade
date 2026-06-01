import type { DeepPartial, ChartOptions } from 'lightweight-charts';

export interface ChartPalette {
  background: string;
  text: string;
  grid: string;
  border: string;
  crosshair: string;
  up: string;
  down: string;
  volumeUp: string;
  volumeDown: string;
}

export function getChartPalette(isDark: boolean): ChartPalette {
  if (isDark) {
    return {
      background: '#17191d',
      text: '#858b96',
      grid: '#22262d',
      border: '#2a2e35',
      crosshair: '#858b96',
      up: '#60b982',
      down: '#e06b5f',
      volumeUp: 'rgba(96, 185, 130, 0.45)',
      volumeDown: 'rgba(224, 107, 95, 0.45)',
    };
  }

  return {
    background: '#ffffff',
    text: '#a0a09a',
    grid: '#f0f0ec',
    border: '#e8e8e4',
    crosshair: '#6b6b66',
    up: '#2d6a4f',
    down: '#c0392b',
    volumeUp: 'rgba(45, 106, 79, 0.35)',
    volumeDown: 'rgba(192, 57, 43, 0.35)',
  };
}

export function buildChartOptions(isDark: boolean): DeepPartial<ChartOptions> {
  const palette = getChartPalette(isDark);

  return {
    layout: {
      background: { color: palette.background },
      textColor: palette.text,
      fontFamily: 'IBM Plex Mono, monospace',
      fontSize: 11,
      attributionLogo: false,
    },
    grid: {
      vertLines: { color: palette.grid },
      horzLines: { color: palette.grid },
    },
    crosshair: {
      mode: 1,
      vertLine: { color: palette.crosshair, width: 1, style: 2, labelBackgroundColor: palette.border },
      horzLine: { color: palette.crosshair, width: 1, style: 2, labelBackgroundColor: palette.border },
    },
    rightPriceScale: {
      borderColor: palette.border,
      scaleMargins: { top: 0.08, bottom: 0.22 },
      autoScale: true,
    },
    timeScale: {
      borderColor: palette.border,
      timeVisible: true,
      secondsVisible: false,
      fixLeftEdge: false,
      fixRightEdge: false,
      rightOffset: 8,
      barSpacing: 8,
      minBarSpacing: 2,
      maxBarSpacing: 40,
    },
    handleScroll: {
      mouseWheel: false,
      pressedMouseMove: true,
      horzTouchDrag: true,
      vertTouchDrag: false,
    },
    handleScale: {
      axisPressedMouseMove: { time: true, price: true },
      axisDoubleClickReset: { time: true, price: true },
      mouseWheel: true,
      pinch: true,
    },
  };
}
