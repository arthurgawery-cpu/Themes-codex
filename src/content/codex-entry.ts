import { ConversationDialUI } from '../components/conversation-dial';
import { SettingsModalUI } from '../components/settings';
import { applyShadowThemeVars, SHARED_SHADOW_CSS } from '../components/shadow-styles';
import { ThemePickerUI } from '../components/theme-picker';
import { CanvasRenderer } from '../renderer/canvas-renderer';
import { CustomMediaController, isSupportedMediaFile } from '../renderer/media-processor';
import { clearCustomMedia, loadCustomMedia, saveCustomMedia } from '../storage/indexed-db';
import { loadPreferences, normalizePrefs, savePreferences } from '../storage/preferences';
import { THEMES } from '../themes/catalog';
import type { Preferences, StoredCustomMedia } from '../types';
import { CodexAdapter } from './adapters/codex';
import { WallpaperOverlay } from './overlay';

async function bootstrapCodex(): Promise<void> {
  if (window.self !== window.top) return;
  const marker = '__aiAsciiWallpapersCodexLoaded';
  if ((window as unknown as Record<string, boolean>)[marker]) return;
  (window as unknown as Record<string, boolean>)[marker] = true;

  if (!document.body) {
    await new Promise<void>((resolve) => {
      document.addEventListener('DOMContentLoaded', () => resolve(), { once: true });
    });
  }

  const adapter = new CodexAdapter();
  let prefs: Preferences = await loadPreferences();
  let activeMedia: StoredCustomMedia | null = null;

  const overlay = new WallpaperOverlay(adapter);

  const uiHost = document.createElement('div');
  uiHost.id = 'ai-ascii-wallpapers-ui-root';
  document.body.appendChild(uiHost);
  const shadow = uiHost.attachShadow({ mode: 'open' });
  const shadowStyle = document.createElement('style');
  shadowStyle.textContent = SHARED_SHADOW_CSS;
  shadow.appendChild(shadowStyle);

  const mediaCtrl = new CustomMediaController();
  mediaCtrl.setContrast(prefs.customContrast);

  const renderer = new CanvasRenderer(overlay.getCanvas(), prefs, {
    getCalmBounds: () => adapter.getCalmBounds(),
    isEmptyChat: () => adapter.isEmptyChat(),
  });

  mediaCtrl.onPalette((pal) => {
    renderer.setCustomPalette(pal);
    syncAll();
  });

  try {
    activeMedia = await loadCustomMedia();
    if (activeMedia) {
      const pal = await mediaCtrl.load(activeMedia);
      if (pal && !activeMedia.palette) {
        activeMedia = { ...activeMedia, palette: pal };
      }
      overlay.updatePictureMedia(activeMedia, mediaCtrl.getObjectUrl());
    }
  } catch {
    // IndexedDB empty or unavailable
  }

  const updatePrefs = (patch: Partial<Preferences>) => {
    prefs = normalizePrefs({ ...prefs, ...patch });
    void savePreferences(prefs);
    syncAll();
  };

  const handleUploadMedia = async (file: File) => {
    const kind = isSupportedMediaFile(file);
    if (!kind) return;
    const record: StoredCustomMedia = {
      id: 'active',
      name: file.name,
      mimeType: file.type || (kind === 'video' ? 'video/mp4' : 'image/png'),
      kind,
      size: file.size,
      blob: file,
      updatedAt: Date.now(),
    };
    const pal = await mediaCtrl.load(record);
    if (pal) record.palette = pal;
    activeMedia = record;
    await saveCustomMedia(record);
    overlay.updatePictureMedia(activeMedia, mediaCtrl.getObjectUrl());
    updatePrefs({ theme: 'custom' });
  };

  const handleClearMedia = async () => {
    activeMedia = null;
    await clearCustomMedia();
    await mediaCtrl.load(null);
    overlay.updatePictureMedia(null, null);
    renderer.setCustomPalette(null);
    if (prefs.theme === 'custom') updatePrefs({ theme: 'aurora' });
    else syncAll();
  };

  const shuffleTheme = () => {
    const pool = THEMES.filter((t) => t.id !== 'custom' && t.id !== prefs.theme);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen) updatePrefs({ theme: chosen.id, paused: false });
  };

  const picker = new ThemePickerUI(shadow, prefs, {
    onSelectTheme: (themeId) => updatePrefs({ theme: themeId, paused: false }),
    onToggleFavorite: (themeId) => {
      const favorites = prefs.favorites.includes(themeId)
        ? prefs.favorites.filter((id) => id !== themeId)
        : [...prefs.favorites, themeId];
      updatePrefs({ favorites });
    },
    onTogglePause: () => updatePrefs({ paused: !prefs.paused }),
    onTurnOff: () => updatePrefs({ theme: 'off' }),
    onShuffle: shuffleTheme,
    onOpenSettings: (section) => settings.setOpen(true, section),
  });

  const settings = new SettingsModalUI(shadow, prefs, {
    onUpdatePrefs: updatePrefs,
    onUploadMedia: handleUploadMedia,
    onClearMedia: handleClearMedia,
    onOpenPicker: () => picker.setOpen(true),
    onTogglePause: () => updatePrefs({ paused: !prefs.paused }),
    onTurnOff: () => updatePrefs({ theme: 'off' }),
    onCheckUpdates: async () =>
      'AI ASCII Wallpapers para Codex Desktop v1.0.0 — injetado em runtime via CDP (sem modificar app.asar).',
  });

  const dial = new ConversationDialUI(shadow, adapter, prefs, {
    onChangeSort: (dialSort) => updatePrefs({ dialSort }),
    onOpenSettings: (section) => settings.setOpen(true, section),
  });

  const syncAll = () => {
    mediaCtrl.setContrast(prefs.customContrast);
    mediaCtrl.setPaused(prefs.paused || prefs.theme !== 'custom');
    renderer.setPreferences(prefs);
    const activeTheme = renderer.getActiveTheme();
    applyShadowThemeVars(uiHost, activeTheme);
    overlay.apply(prefs, activeTheme, activeMedia, null);
    picker.updateState(prefs);
    settings.updateState(prefs, activeMedia);
    dial.updateState(prefs);
  };

  syncAll();

  window.addEventListener(
    'keydown',
    (e) => {
      if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        picker.toggle();
      } else if (e.altKey && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        settings.setOpen(!settings.isOpen());
      }
    },
    true
  );

  // Expose helper API for CDP commands
  (window as unknown as Record<string, unknown>).__aiAsciiCodex = {
    openPicker: () => picker.setOpen(true),
    togglePicker: () => picker.toggle(),
    openSettings: (page?: string) => settings.setOpen(true, page),
    setTheme: (id: string) => updatePrefs({ theme: id, paused: false }),
    shuffle: shuffleTheme,
    off: () => updatePrefs({ theme: 'off' }),
    getState: () => ({ theme: prefs.theme, paused: prefs.paused, themeApp: prefs.themeApp }),
  };

  let lastGenerating = false;
  const pollTimer = window.setInterval(() => {
    const generating = adapter.isGenerating();
    if (generating !== lastGenerating) {
      lastGenerating = generating;
      renderer.setAgentActive(generating);
      picker.setAgentActive(generating);
    }
  }, 450);

  let lastHref = window.location.href;
  const routeObserver = new MutationObserver(() => {
    if (window.location.href !== lastHref) {
      lastHref = window.location.href;
      renderer.renderOnce();
    }
  });
  routeObserver.observe(document.body, { childList: true, subtree: true });

  window.addEventListener('beforeunload', () => {
    window.clearInterval(pollTimer);
    routeObserver.disconnect();
    renderer.destroy();
    mediaCtrl.destroy();
    picker.destroy();
    settings.destroy();
    dial.destroy();
    overlay.destroy();
    uiHost.remove();
  });
}

void bootstrapCodex();
