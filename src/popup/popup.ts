import { loadPreferences, savePreferences } from '../storage/preferences';
import { getTheme, THEMES } from '../themes/catalog';

async function initPopup(): Promise<void> {
  const statusEl = document.getElementById('status')!;
  const activeThemeEl = document.getElementById('active-theme')!;
  const pauseBtn = document.getElementById('btn-pause') as HTMLButtonElement;
  const versionEl = document.getElementById('version')!;

  versionEl.textContent = `v${chrome.runtime.getManifest().version}`;

  let prefs = await loadPreferences();
  const render = () => {
    activeThemeEl.textContent = prefs.theme === 'off' ? 'Desativado' : getTheme(prefs.theme).name;
    pauseBtn.textContent = prefs.paused ? 'Play' : 'Pause';
  };
  render();

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const isSupported = !!tab?.url && (tab.url.startsWith('https://chatgpt.com/') || tab.url.startsWith('https://claude.ai/'));
  statusEl.textContent = isSupported
    ? tab.url!.startsWith('https://chatgpt.com/')
      ? 'Conectado ao ChatGPT'
      : 'Conectado ao Claude'
    : 'Abra chatgpt.com ou claude.ai';

  const sendToTab = async (payload: Record<string, unknown>) => {
    if (!isSupported || !tab?.id) return;
    try {
      await chrome.tabs.sendMessage(tab.id, payload);
    } catch {
      // ignore if tab needs reload
    }
  };

  document.getElementById('btn-picker')?.addEventListener('click', async () => {
    await sendToTab({ type: 'toggle-picker' });
    window.close();
  });

  document.getElementById('btn-settings')?.addEventListener('click', async () => {
    await sendToTab({ type: 'open-settings', page: 'wallpaper' });
    window.close();
  });

  document.getElementById('btn-shuffle')?.addEventListener('click', async () => {
    const pool = THEMES.filter((t) => t.id !== 'custom' && t.id !== prefs.theme);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen) {
      prefs = { ...prefs, theme: chosen.id, paused: false };
      await savePreferences(prefs);
      render();
    }
  });

  pauseBtn.addEventListener('click', async () => {
    prefs = { ...prefs, paused: !prefs.paused };
    await savePreferences(prefs);
    render();
  });

  document.getElementById('btn-off')?.addEventListener('click', async () => {
    prefs = { ...prefs, theme: 'off' };
    await savePreferences(prefs);
    render();
  });
}

void initPopup();
