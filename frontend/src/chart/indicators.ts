import type { BollingerResult, CandleBar, LinePoint, MacdResult } from '../types/chart';

function closes(bars: CandleBar[]) {
  return bars.map(bar => ({ time: bar.time, close: bar.close }));
}

export function computeSma(bars: CandleBar[], period: number): LinePoint[] {
  const data = closes(bars);
  if (data.length < period) return [];
  const result: LinePoint[] = [];
  for (let i = period - 1; i < data.length; i += 1) {
    const slice = data.slice(i - period + 1, i + 1);
    result.push({ time: data[i].time, value: slice.reduce((s, p) => s + p.close, 0) / period });
  }
  return result;
}

export function computeEma(bars: CandleBar[], period: number): LinePoint[] {
  const data = closes(bars);
  if (data.length < period) return [];
  const k = 2 / (period + 1);
  let ema = data.slice(0, period).reduce((s, p) => s + p.close, 0) / period;
  const result: LinePoint[] = [{ time: data[period - 1].time, value: ema }];
  for (let i = period; i < data.length; i += 1) {
    ema = data[i].close * k + ema * (1 - k);
    result.push({ time: data[i].time, value: ema });
  }
  return result;
}

export function computeVwap(bars: CandleBar[]): LinePoint[] {
  let cumulativeVolume = 0;
  let cumulativeValue = 0;
  return bars.map(bar => {
    const typical = (bar.high + bar.low + bar.close) / 3;
    cumulativeVolume += bar.volume;
    cumulativeValue += typical * bar.volume;
    return { time: bar.time, value: cumulativeVolume ? cumulativeValue / cumulativeVolume : typical };
  });
}

export function computeBollinger(bars: CandleBar[], period = 20, stdDev = 2): BollingerResult {
  const data = closes(bars);
  const upper: LinePoint[] = [];
  const middle: LinePoint[] = [];
  const lower: LinePoint[] = [];
  for (let i = period - 1; i < data.length; i += 1) {
    const slice = data.slice(i - period + 1, i + 1);
    const mean = slice.reduce((s, p) => s + p.close, 0) / period;
    const variance = slice.reduce((s, p) => s + (p.close - mean) ** 2, 0) / period;
    const sd = Math.sqrt(variance);
    const time = data[i].time;
    middle.push({ time, value: mean });
    upper.push({ time, value: mean + stdDev * sd });
    lower.push({ time, value: mean - stdDev * sd });
  }
  return { upper, middle, lower };
}

export function computeRsi(bars: CandleBar[], period = 14): LinePoint[] {
  const data = closes(bars);
  if (data.length <= period) return [];
  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i += 1) {
    const change = data[i].close - data[i - 1].close;
    if (change >= 0) avgGain += change;
    else avgLoss -= change;
  }
  avgGain /= period;
  avgLoss /= period;
  const result: LinePoint[] = [];
  const firstRsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  result.push({ time: data[period].time, value: firstRsi });
  for (let i = period + 1; i < data.length; i += 1) {
    const change = data[i].close - data[i - 1].close;
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? -change : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    result.push({
      time: data[i].time,
      value: avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss),
    });
  }
  return result;
}

function emaFromValues(values: number[], period: number): number[] {
  if (values.length < period) return [];
  const k = 2 / (period + 1);
  let ema = values.slice(0, period).reduce((s, v) => s + v, 0) / period;
  const result = [ema];
  for (let i = period; i < values.length; i += 1) {
    ema = values[i] * k + ema * (1 - k);
    result.push(ema);
  }
  return result;
}

export function computeMacd(bars: CandleBar[], fastPeriod = 12, slowPeriod = 26, signalPeriod = 9): MacdResult {
  const data = closes(bars);
  const closeValues = data.map(p => p.close);
  if (closeValues.length < slowPeriod + signalPeriod) return { macd: [], signal: [], histogram: [] };

  const fastEma = emaFromValues(closeValues, fastPeriod);
  const slowEma = emaFromValues(closeValues, slowPeriod);
  const slowOffset = slowPeriod - fastPeriod;
  const macdRaw: { time: string | number; value: number }[] = [];
  for (let i = 0; i < slowEma.length; i += 1) {
    const fastIndex = i + slowOffset;
    if (fastIndex >= fastEma.length) break;
    macdRaw.push({ time: data[i + slowPeriod - 1].time, value: fastEma[fastIndex] - slowEma[i] });
  }
  const signalValues = emaFromValues(macdRaw.map(p => p.value), signalPeriod);
  const signalOffset = signalPeriod - 1;
  const macd = macdRaw.slice(signalOffset);
  const signal = signalValues.map((value, index) => ({ time: macdRaw[index + signalOffset].time, value }));
  const histogram = macd.map((point, index) => ({
    time: point.time,
    value: point.value - signal[index].value,
    color: point.value - signal[index].value >= 0 ? '#26a69a' : '#ef5350',
  }));
  return { macd, signal, histogram };
}
