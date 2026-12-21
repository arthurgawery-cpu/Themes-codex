import type { CalmBounds, ConversationItem, PlatformId, Preferences, ThemePalette } from '../../types';

export interface PlatformAdapter {
  readonly id: PlatformId;
  readonly label: string;
  isGenerating(): boolean;
  isSidebarOpen(): boolean;
  isEmptyChat(): boolean;
  getCalmBounds(): CalmBounds | null;
  getConversations(): ConversationItem[];
  navigateTo(url: string): void;
  startNewChat(): void;
  buildThemeAppCSS(theme: ThemePalette, prefs: Preferences): string;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#000000').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

export function getChatWidthValue(mode: Preferences['chatWidth']): string {
  if (mode === 'wide') return 'min(92vw, 1120px)';
  if (mode === 'full') return 'min(97vw, 1600px)';
  return '';
}
