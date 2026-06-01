import type { DrawingToolId } from '../types/chart';

export interface ShortcutAction {
  id: string;
  keys: string[];
  handler: () => void;
  when?: () => boolean;
}

function isInputFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || (el as HTMLElement).isContentEditable;
}

function matchShortcut(event: KeyboardEvent, keys: string[]): boolean {
  const normalized = keys.map(k => k.toLowerCase());
  const needMeta = normalized.includes('cmd') || normalized.includes('ctrl');
  const needShift = normalized.includes('shift');
  const needAlt = normalized.includes('alt');
  const mainKey = normalized.find(k => !['cmd', 'ctrl', 'shift', 'alt'].includes(k));
  if (!mainKey) return false;

  const meta = event.metaKey || event.ctrlKey;
  if (needMeta && !meta) return false;
  if (!needMeta && meta && mainKey.length === 1) return false;
  if (needShift !== event.shiftKey) return false;
  if (needAlt !== event.altKey) return false;

  if (mainKey === 'space') return event.code === 'Space';
  if (mainKey === 'esc') return event.key === 'Escape';
  if (mainKey === '+' || mainKey === '=') return event.key === '+' || event.key === '=';
  if (mainKey === '-') return event.key === '-';
  if (mainKey.startsWith('arrow')) return event.key.toLowerCase() === mainKey;
  if (mainKey === 'delete') return event.key === 'Delete' || event.key === 'Backspace';
  return event.key.toLowerCase() === mainKey;
}

export class KeyboardShortcutManager {
  private actions: ShortcutAction[] = [];
  private enabled = true;
  private boundHandler = (event: KeyboardEvent) => this.handle(event);

  register(action: ShortcutAction) {
    this.actions.push(action);
  }

  setEnabled(value: boolean) {
    this.enabled = value;
  }

  attach(node: HTMLElement) {
    node.addEventListener('keydown', this.boundHandler);
    return () => node.removeEventListener('keydown', this.boundHandler);
  }

  private handle(event: KeyboardEvent) {
    if (!this.enabled || isInputFocused()) return;
    for (const action of this.actions) {
      if (action.when && !action.when()) continue;
      if (matchShortcut(event, action.keys)) {
        event.preventDefault();
        action.handler();
        return;
      }
    }
  }
}

export function drawingShortcutMap(): Record<string, DrawingToolId> {
  return {
    'cmd+t': 'trendline',
    'ctrl+t': 'trendline',
    'cmd+h': 'horizontal',
    'ctrl+h': 'horizontal',
    'alt+h': 'horizontal',
  };
}
