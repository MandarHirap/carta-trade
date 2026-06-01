import React, { useEffect, useRef, useState } from 'react';
import type { ChartInterval, ChartStyle, DrawingToolId, IndicatorId } from '../types/chart';
import { CHART_INTERVALS, CHART_STYLES, DRAWING_TOOLS, INDICATOR_OPTIONS } from '../types/chart';
import { KeyboardShortcutManager, drawingShortcutMap } from '../chart/keyboardManager';

interface ChartToolbarProps {
  interval: ChartInterval;
  onIntervalChange: (interval: ChartInterval) => void;
  chartStyle: ChartStyle;
  onChartStyleChange: (style: ChartStyle) => void;
  indicators: IndicatorId[];
  onIndicatorsChange: (indicators: IndicatorId[]) => void;
  activeTool: DrawingToolId;
  onToolChange: (tool: DrawingToolId) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

function toggle<T extends string>(active: T[], id: T): T[] {
  return active.includes(id) ? active.filter(item => item !== id) : [...active, id];
}

const btn: React.CSSProperties = {
  padding: '4px 8px', borderRadius: 4, border: 'none', fontSize: 11, fontWeight: 500,
  cursor: 'pointer', background: 'transparent', color: 'var(--text-muted)',
};
const activeBtn: React.CSSProperties = { ...btn, background: 'var(--surface-active)', color: 'var(--text-primary)' };

function Dropdown({ label, open, onToggle, children }: React.PropsWithChildren<{ label: React.ReactNode; open: boolean; onToggle: () => void }>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onToggle(); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open, onToggle]);
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button type="button" onClick={onToggle} style={open ? activeBtn : btn}>{label}</button>
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, zIndex: 50, minWidth: 180,
          background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6,
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)', padding: 4,
        }}>{children}</div>
      )}
    </div>
  );
}

const ChartToolbar: React.FC<ChartToolbarProps> = ({
  interval, onIntervalChange, chartStyle, onChartStyleChange,
  indicators, onIndicatorsChange, activeTool, onToolChange,
  isFullscreen, onToggleFullscreen,
}) => {
  const [styleOpen, setStyleOpen] = useState(false);
  const [indOpen, setIndOpen] = useState(false);
  const [drawOpen, setDrawOpen] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = toolbarRef.current;
    if (!node) return;
    const km = new KeyboardShortcutManager();
    const map = drawingShortcutMap();
    const detach = km.attach(node);
    Object.entries(map).forEach(([combo, tool]) => {
      const parts = combo.split('+');
      km.register({ id: combo, keys: parts, handler: () => onToolChange(tool) });
    });
    km.register({ id: 'esc-tool', keys: ['esc'], handler: () => onToolChange('none') });
    return detach;
  }, [onToolChange]);

  return (
    <div ref={toolbarRef} style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
      padding: '6px 12px', borderBottom: '1px solid var(--border-light)', flexShrink: 0, flexWrap: 'wrap',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        {CHART_INTERVALS.map(item => (
          <button key={item} type="button" onClick={() => onIntervalChange(item)} style={interval === item ? activeBtn : btn}>
            {item}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <Dropdown label="Style ▾" open={styleOpen} onToggle={() => { setStyleOpen(v => !v); setIndOpen(false); setDrawOpen(false); }}>
          {CHART_STYLES.map(s => (
            <button key={s.id} type="button" onClick={() => { onChartStyleChange(s.id); setStyleOpen(false); }}
              style={{ ...btn, display: 'block', width: '100%', textAlign: 'left', padding: '6px 10px', color: chartStyle === s.id ? 'var(--green)' : 'var(--text-secondary)' }}>
              {s.label}
            </button>
          ))}
        </Dropdown>
        <Dropdown label={`Indicators${indicators.length ? ` (${indicators.length})` : ''} ▾`} open={indOpen} onToggle={() => { setIndOpen(v => !v); setStyleOpen(false); setDrawOpen(false); }}>
          {INDICATOR_OPTIONS.map(opt => (
            <label key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', fontSize: 11, cursor: 'pointer' }}>
              <input type="checkbox" checked={indicators.includes(opt.id)} onChange={() => onIndicatorsChange(toggle(indicators, opt.id))} />
              {opt.label}
            </label>
          ))}
        </Dropdown>
        <Dropdown label={`Draw${activeTool !== 'none' ? ' •' : ''} ▾`} open={drawOpen} onToggle={() => { setDrawOpen(v => !v); setStyleOpen(false); setIndOpen(false); }}>
          {DRAWING_TOOLS.map(tool => (
            <button key={tool.id} type="button" onClick={() => { onToolChange(tool.id); setDrawOpen(false); }}
              style={{ ...btn, display: 'block', width: '100%', textAlign: 'left', padding: '6px 10px', color: activeTool === tool.id ? 'var(--green)' : 'var(--text-secondary)' }}>
              {tool.label}{tool.shortcut ? ` (${tool.shortcut})` : ''}
            </button>
          ))}
        </Dropdown>
        <button type="button" onClick={onToggleFullscreen} style={{ ...btn, width: 28, height: 28, border: '1px solid var(--border-light)' }}>
          {isFullscreen ? '⤡' : '⤢'}
        </button>
      </div>
    </div>
  );
};

export default ChartToolbar;
