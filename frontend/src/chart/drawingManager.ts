import type { ChartDrawingShape, DrawingToolId } from '../types/chart';

export class DrawingManager {
  drawings: ChartDrawingShape[] = [];
  activeTool: DrawingToolId = 'none';
  draft: ChartDrawingShape | null = null;
  selectedId: string | null = null;
  undoStack: ChartDrawingShape[][] = [];
  redoStack: ChartDrawingShape[][] = [];

  setTool(tool: DrawingToolId) {
    this.activeTool = tool;
    this.draft = null;
  }

  load(drawings: ChartDrawingShape[]) {
    this.drawings = drawings;
  }

  startDrawing(symbol: string, point: { time: string | number; price: number }) {
    if (this.activeTool === 'none') return;
    this.pushUndo();
    const id = `draw-${Date.now()}`;
    this.draft = {
      id,
      type: this.activeTool,
      symbol,
      points: [point],
      color: '#2962FF',
    };
  }

  updateDraft(point: { time: string | number; price: number }) {
    if (!this.draft) return;
    if (this.draft.type === 'horizontal' || this.draft.type === 'support') {
      this.draft.points = [this.draft.points[0], { time: point.time, price: this.draft.points[0].price }];
    } else if (this.draft.points.length === 1) {
      this.draft.points = [this.draft.points[0], point];
    } else {
      this.draft.points = [this.draft.points[0], point];
    }
  }

  finishDrawing(label?: string) {
    if (!this.draft) return null;
    if (this.draft.type === 'note') {
      this.draft.label = label ?? 'Note';
    }
    this.drawings = [...this.drawings, this.draft];
    const finished = this.draft;
    this.draft = null;
    return finished;
  }

  cancelDraft() {
    this.draft = null;
  }

  deleteSelected() {
    if (!this.selectedId) return;
    this.pushUndo();
    this.drawings = this.drawings.filter(d => d.id !== this.selectedId);
    this.selectedId = null;
  }

  undo() {
    const prev = this.undoStack.pop();
    if (!prev) return;
    this.redoStack.push(this.drawings);
    this.drawings = prev;
  }

  redo() {
    const next = this.redoStack.pop();
    if (!next) return;
    this.undoStack.push(this.drawings);
    this.drawings = next;
  }

  private pushUndo() {
    this.undoStack.push([...this.drawings]);
    this.redoStack = [];
  }
}

export function renderDrawingsOverlay(
  canvas: HTMLCanvasElement,
  drawings: ChartDrawingShape[],
  draft: ChartDrawingShape | null,
  project: (point: { time: string | number; price: number }) => { x: number; y: number } | null,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const all = draft ? [...drawings, draft] : drawings;

  for (const drawing of all) {
    if (drawing.points.length === 0) continue;
    ctx.strokeStyle = drawing.color ?? '#2962FF';
    ctx.fillStyle = 'rgba(41, 98, 255, 0.08)';
    ctx.lineWidth = 1.5;

    const p1 = project(drawing.points[0]);
    const p2 = drawing.points[1] ? project(drawing.points[1]) : null;
    if (!p1) continue;

    if (drawing.type === 'horizontal' || drawing.type === 'support') {
      ctx.beginPath();
      ctx.moveTo(0, p1.y);
      ctx.lineTo(canvas.width, p1.y);
      ctx.stroke();
      continue;
    }

    if (p2) {
      if (drawing.type === 'rectangle') {
        ctx.fillRect(Math.min(p1.x, p2.x), Math.min(p1.y, p2.y), Math.abs(p2.x - p1.x), Math.abs(p2.y - p1.y));
        ctx.strokeRect(Math.min(p1.x, p2.x), Math.min(p1.y, p2.y), Math.abs(p2.x - p1.x), Math.abs(p2.y - p1.y));
      } else if (drawing.type === 'fibonacci') {
        const top = Math.min(p1.y, p2.y);
        const bottom = Math.max(p1.y, p2.y);
        const levels = [0, 0.236, 0.382, 0.5, 0.618, 1];
        levels.forEach(level => {
          const y = top + (bottom - top) * level;
          ctx.beginPath();
          ctx.moveTo(Math.min(p1.x, p2.x), y);
          ctx.lineTo(Math.max(p1.x, p2.x), y);
          ctx.stroke();
        });
      } else {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }

    if (drawing.type === 'note' && drawing.label) {
      ctx.fillStyle = '#2962FF';
      ctx.fillRect(p1.x, p1.y - 18, ctx.measureText(drawing.label).width + 10, 18);
      ctx.fillStyle = '#fff';
      ctx.font = '11px IBM Plex Mono, monospace';
      ctx.fillText(drawing.label, p1.x + 5, p1.y - 5);
    }
  }
}
