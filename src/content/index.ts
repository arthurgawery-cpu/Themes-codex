import { ConversationDialUI } from '../components/conversation-dial';
import { SettingsModalUI } from '../components/settings';
import { applyShadowThemeVars, SHARED_SHADOW_CSS } from '../components/shadow-styles';
import { ThemePickerUI } from '../components/theme-picker';
import { CanvasRenderer } from '../renderer/canvas-renderer';
import { CustomMediaController, isSupportedMediaFile } from '../renderer/media-processor';
import { clearCustomMedia, loadCustomMedia, saveCustomMedia } from '../storage/indexed-db';
import { loadPreferences, normalizePrefs, onPreferencesChanged, savePreferences } from '../storage/preferences';
import { THEMES } from '../themes/catalog';
import type { Preferences, StoredCustomMedia } from '../types';
import { ChatGPTAdapter } from './adapters/chatgpt';
import { ClaudeAdapter } from './adapters/claude';
import type { PlatformAdapter } from './adapters/types';
import { WallpaperOverlay } from './overlay';

function detectPlatform(): PlatformAdapter | null {
  const host = window.location.hostname.toLowerCase();
  if (host === 'chatgpt.com' || host.endsWith('.chatgpt.com')) return new ChatGPTAdapter();
  if (host === 'claude.ai' || host.endsWith('.claude.ai')) return new ClaudeAdapter();
  return null;
}

async function bootstrap(): Promise<void> {
  if (window.self !== window.top) return;
  const marker = '__aiAsciiWallpapersLoaded';
  if ((window as unknown as Record<string, boolean>)[marker]) return;
  (window as unknown as Record<string, boolean>)[marker] = true;

  const adapter = detectPlatform();
  if (!adapter) return;

  let prefs: Preferences = await loadPreferences();
  let activeMedia: StoredCustomMedia | null = null;

  // Create overlay layer behind app content
  const overlay = new WallpaperOverlay(adapter);

  // Create Shadow DOM host for isolated extension UI
  const uiHost = document.createElement('div');
  uiHost.id = 'ai-ascii-wallpapers-ui-root';
  document.body.appendChild(uiHost);
  const shadow = uiHost.attachShadow({ mode: 'open' });
  const shadowStyle = document.createElement('style');
  shadowStyle.textContent = SHARED_SHADOW_CSS;
  shadow.appendChild(shadowStyle);

  // Media controller for "Your Background" (ASCII & Picture modes)
  const mediaCtrl = new CustomMediaController();
  mediaCtrl.setContrast(prefs.customContrast);

  // Canvas renderer
  const renderer = new CanvasRenderer(overlay.getCanvas(), prefs, {
    getCalmBounds: () => adapter.getCalmBounds(),
    isEmptyChat: () => adapter.isEmptyChat(),
  });

  mediaCtrl.onPalette((pal) => {
    renderer.setCustomPalette(pal);
    syncAll();
  });

  // Load any stored custom media from IndexedDB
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
    // IndexedDB unavailable or empty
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
    if (prefs.theme === 'custom') {
      updatePrefs({ theme: 'aurora' });
    } else {
      syncAll();
    }
  };

  const shuffleTheme = () => {
    const pool = THEMES.filter((t) => t.id !== 'custom' && t.id !== prefs.theme);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen) updatePrefs({ theme: chosen.id, paused: false });
  };

  // UI Components (all inside Shadow DOM)
  const picker = new ThemePickerUI(shadow, prefs, {
    onSelectTheme: (themeId) => updatePrefs({ theme: themeId, paused: false }),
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
    onCheckUpdates: async () => {
      const version = chrome.runtime?.getManifest?.().version || '1.0.0';
      return `Versão instalada: v${version}. Nenhuma atualização externa é consultada automaticamente para preservar sua privacidade.`;
    },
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

  // Keyboard shortcuts (Ctrl+Alt+W for picker, Alt+Shift+S for settings)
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

  // Sync changes from popup or other tabs
  onPreferencesChanged((next) => {
    prefs = next;
    syncAll();
  });

  // Listen to messages from popup / service worker
  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'toggle-picker') {
        picker.toggle();
        sendResponse({ ok: true });
      } else if (msg.type === 'open-settings') {
        settings.setOpen(true, msg.page || 'wallpaper');
        sendResponse({ ok: true });
      } else if (msg.type === 'shuffle-theme') {
        shuffleTheme();
        sendResponse({ ok: true, theme: prefs.theme });
      } else if (msg.type === 'get-status') {
        sendResponse({
          platform: adapter.label,
          theme: prefs.theme,
          paused: prefs.paused,
          generating: adapter.isGenerating(),
        });
      }
    });
  }

  // Reliable DOM-based AI generation detection (polls visible buttons every 450ms)
  let lastGenerating = false;
  const pollTimer = window.setInterval(() => {
    const generating = adapter.isGenerating();
    if (generating !== lastGenerating) {
      lastGenerating = generating;
      renderer.setAgentActive(generating);
      picker.setAgentActive(generating);
    }
  }, 450);

  // Re-apply calm bounds smoothly on SPA route transitions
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

void bootstrap();
