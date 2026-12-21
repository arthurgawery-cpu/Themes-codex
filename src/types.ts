export type PlatformId = 'chatgpt' | 'claude' | 'unknown';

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

export type ThemeFilterTab = 'all' | 'dark' | 'light' | 'minimal';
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
  // Wallpaper
  theme: string; // theme id or 'off'
  paused: boolean;
  intensity: number; // 0.1 - 1.5
  brightness: number; // 0.4 - 1.6
  contrast: number; // 0.5 - 1.8
  speed: number; // 0.1 - 2.5
  opacity: number; // 0.1 - 1.0
  saturation: number; // 0 - 2.0
  glyphs: GlyphStyle;
  density: GridDensity;
  maskMode: MaskMode;
  favorites: string[];

  // Your Background
  customMode: CustomMediaMode;
  customDim: number; // 0 - 0.85
  customAutoPalette: boolean;
  customContrast: number; // 0.5 - 2.0

  // Appearance
  themeApp: boolean;
  transparency: number; // 0.2 - 0.98
  chatWidth: ChatWidthMode;
  textScale: number; // 0.85 - 1.25

  // Conversations (Dial)
  dialEnabled: boolean;
  dialSort: DialSortOrder;
  dialAnimations: boolean;
  dialEdgeWidth: number; // 10 - 36 px

  // Activity (AI Reactivity)
  reactToAI: boolean;
  reactionIntensity: number; // 0.2 - 2.0
  completionRipple: boolean;

  // Performance
  targetFps: number; // 15 - 60 (default 30)
  backgroundThrottle: boolean; // lower FPS when hidden/unfocused
  economyMode: boolean; // reduce density/effects
  respectReducedMotion: boolean;

  // Updates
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
