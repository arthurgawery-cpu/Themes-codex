export type PlatformId = 'codex';

export type GlyphStyle = 'ascii' | 'braille' | 'blocks' | 'katakana';
export type GridDensity = 'fine' | 'normal' | 'chunky';
export type ThemeCategoryId =
  | 'nature'
  | 'space'
  | 'sea'
  | 'abstract'
  | 'minimal'
  | 'glass'
  | 'solarsystem'
  | 'weather'
  | 'technology';

export type ThemeFilterTab = 'all' | 'dark' | 'light' | 'minimal' | 'favorites';
export type CustomMediaMode = 'ascii' | 'picture';
export type DialSortOrder = 'recent' | 'oldest' | 'alpha';
export type ChatWidthMode = 'normal' | 'wide' | 'full';
export type MaskMode = 'chat' | 'off';

export interface ThemePalette {
  id: string;
  name: string;
  light: boolean;
  custom?: boolean;
  category: ThemeCategoryId;
  tags: string[];
  sky: string;
  floor: string;
  beam: string;
  chrome: string;
  panel: string;
  card: string;
  fg: string;
  muted: string;
  border: string;
  accent: string;
  ink: string;
  glyph: string;
}

export interface CustomPaletteOverride {
  sky: string;
  floor: string;
  beam: string;
  chrome: string;
  panel: string;
  card: string;
  fg: string;
  muted: string;
  border: string;
  accent: string;
  ink: string;
  glyph: string;
  light: boolean;
  colors: string[];
}

export interface Preferences {
  theme: string;
  paused: boolean;
  intensity: number;
  brightness: number;
  contrast: number;
  speed: number;
  opacity: number;
  saturation: number;
  glyphs: GlyphStyle;
  density: GridDensity;
  maskMode: MaskMode;
  favorites: string[];

  customMode: CustomMediaMode;
  customDim: number;
  customAutoPalette: boolean;
  customContrast: number;

  themeApp: boolean;
  transparency: number;
  chatWidth: ChatWidthMode;
  textScale: number;

  dialEnabled: boolean;
  dialSort: DialSortOrder;
  dialAnimations: boolean;
  dialEdgeWidth: number;

  reactToAI: boolean;
  reactionIntensity: number;
  completionRipple: boolean;

  targetFps: number;
  backgroundThrottle: boolean;
  economyMode: boolean;
  respectReducedMotion: boolean;

  autoCheckUpdates: boolean;
  lastUpdateCheck: number;
}

export interface ConversationItem {
  id: string;
  title: string;
  url: string;
  index: number;
}

export interface StoredCustomMedia {
  id: 'active';
  name: string;
  mimeType: string;
  kind: 'image' | 'video';
  size: number;
  blob: Blob;
  updatedAt: number;
  palette?: CustomPaletteOverride;
}

export interface AsciiSampleBuffer {
  cols: number;
  rows: number;
  lum: Float32Array;
  idx: Uint8Array;
}

export interface RenderFxOptions {
  energy: number;
  pulse: number;
  glyphs: GlyphStyle;
  scale: GridDensity;
}

export interface CalmBounds {
  l: number;
  r: number;
  t?: number;
}
