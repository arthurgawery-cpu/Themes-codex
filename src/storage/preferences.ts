import type { Preferences } from '../types';

export const PREFS_KEY = 'aiAsciiWallpapersPrefs.v1';

export const DEFAULT_PREFS: Preferences = {
  theme: 'aurora',
  paused: false,
  intensity: 0.92,
  brightness: 1.0,
  contrast: 1.05,
  speed: 1.0,
  opacity: 0.95,
  saturation: 1.05,
  glyphs: 'ascii',
  density: 'normal',
  maskMode: 'chat',
  favorites: ['aurora', 'jelly', 'sakura', 'koi'],

  customMode: 'ascii',
  customDim: 0.35,
  customAutoPalette: true,
  customContrast: 1.15,

  themeApp: true,
  transparency: 0.72,
  chatWidth: 'normal',
  textScale: 1.0,

  dialEnabled: true,
  dialSort: 'recent',
  dialAnimations: true,
  dialEdgeWidth: 18,

  reactToAI: true,
  reactionIntensity: 1.0,
  completionRipple: true,

  targetFps: 30,
  backgroundThrottle: true,
  economyMode: false,
  respectReducedMotion: true,

  autoCheckUpdates: false,
  lastUpdateCheck: 0,
};

export function normalizePrefs(raw: Partial<Preferences> | null | undefined): Preferences {
  const merged = { ...DEFAULT_PREFS, ...(raw || {}) };
  merged.intensity = clamp(Number(merged.intensity) || 0.92, 0.1, 1.5);
  merged.brightness = clamp(Number(merged.brightness) || 1.0, 0.4, 1.6);
  merged.contrast = clamp(Number(merged.contrast) || 1.05, 0.5, 1.8);
  merged.speed = clamp(Number(merged.speed) || 1.0, 0.1, 2.5);
  merged.opacity = clamp(Number(merged.opacity) || 0.95, 0.1, 1.0);
  merged.saturation = clamp(Number(merged.saturation) ?? 1.05, 0, 2.0);
  merged.customDim = clamp(Number(merged.customDim) ?? 0.35, 0, 0.85);
  merged.customContrast = clamp(Number(merged.customContrast) || 1.15, 0.5, 2.0);
  merged.transparency = clamp(Number(merged.transparency) || 0.72, 0.2, 0.98);
  merged.textScale = clamp(Number(merged.textScale) || 1.0, 0.85, 1.25);
  merged.dialEdgeWidth = clamp(Number(merged.dialEdgeWidth) || 18, 10, 36);
  merged.reactionIntensity = clamp(Number(merged.reactionIntensity) || 1.0, 0.2, 2.0);
  merged.targetFps = Math.round(clamp(Number(merged.targetFps) || 30, 15, 60));
  if (!Array.isArray(merged.favorites)) merged.favorites = [];
  return merged;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && !!chrome.storage?.local;
}

export async function loadPreferences(): Promise<Preferences> {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get(PREFS_KEY, (data) => {
          resolve(normalizePrefs(data?.[PREFS_KEY] as Partial<Preferences>));
        });
      } catch {
        resolve(normalizePrefs(null));
      }
    });
  }
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return normalizePrefs(raw ? (JSON.parse(raw) as Partial<Preferences>) : null);
  } catch {
    return normalizePrefs(null);
  }
}

export async function savePreferences(prefs: Preferences): Promise<void> {
  const clean = normalizePrefs(prefs);
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.set({ [PREFS_KEY]: clean }, () => resolve());
      } catch {
        resolve();
      }
    });
  }
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(clean));
  } catch {
    // ignore quota errors
  }
}

export function onPreferencesChanged(cb: (prefs: Preferences) => void): () => void {
  if (!hasChromeStorage() || !chrome.storage?.onChanged) {
    return () => {};
  }
  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area !== 'local' || !changes[PREFS_KEY]) return;
    cb(normalizePrefs(changes[PREFS_KEY].newValue as Partial<Preferences>));
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}
