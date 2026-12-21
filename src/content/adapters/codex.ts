import type { CalmBounds, ConversationItem, Preferences, ThemePalette } from '../../types';
import { getChatWidthValue, hexToRgba, type PlatformAdapter } from './types';

function isElementVisible(element: Element | null): element is HTMLElement {
  if (!(element instanceof HTMLElement)) return false;
  const style = getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function accessibleName(element: Element): string {
  const html = element as HTMLElement;
  return [
    element.getAttribute('aria-label'),
    element.getAttribute('title'),
    html.innerText,
    element.textContent,
  ].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

function getMainRegion(): HTMLElement | null {
  return document.querySelector('main, [role="main"]');
}

function getSidebarRegions(): HTMLElement[] {
  return Array.from(document.querySelectorAll('aside, [role="complementary"], nav, [role="navigation"]'))
    .filter((element): element is HTMLElement => element instanceof HTMLElement);
}

function isConversationRoute(href: string): boolean {
  try {
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) return false;
    return /\/(threads?|tasks?)\/[^/]+/i.test(url.pathname);
  } catch {
    return false;
  }
}

export class CodexAdapter implements PlatformAdapter {
  readonly id = 'codex' as const;
  readonly label = 'Codex';

  isGenerating(): boolean {
    const main = getMainRegion() || document.body;
    const controls = Array.from(main.querySelectorAll('button, [role="button"]'));
    return controls.some((element) => {
      if (!isElementVisible(element)) return false;
      return /\b(stop|cancel|interrupt|parar|cancelar|interromper)\b/i.test(accessibleName(element));
    });
  }

  isSidebarOpen(): boolean {
    const sidebar = getSidebarRegions().find((element) => {
      const name = accessibleName(element);
      return element.tagName === 'ASIDE' ||
        /(project|thread|task|conversation|sidebar|projeto|tarefa|conversa)/i.test(name);
    });
    if (!isElementVisible(sidebar || null)) return false;
    const rect = sidebar!.getBoundingClientRect();
    return rect.width >= 100 && rect.right > 48;
  }

  isEmptyChat(): boolean {
    const main = getMainRegion();
    if (!main) return true;
    const activity = main.querySelector(
      'article, [role="article"], [data-message-id], [data-item-id], [data-turn-id]'
    );
    if (activity) return false;
    return (main.innerText || '').trim().length < 80;
  }

  getCalmBounds(): CalmBounds | null {
    const main = getMainRegion();
    if (!main) return null;
    const rect = main.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const columnWidth = Math.min(rect.width * 0.72, 860);
    const center = rect.left + rect.width / 2;
    return {
      l: Math.max(rect.left, center - columnWidth / 2),
      r: Math.min(rect.right, center + columnWidth / 2),
      t: Math.max(0, rect.top),
    };
  }

  getConversations(): ConversationItem[] {
    const items: ConversationItem[] = [];
    const seen = new Set<string>();
    let index = 0;

    for (const region of getSidebarRegions()) {
      const elements = Array.from(region.querySelectorAll(
        'a[href], button[data-thread-id], [role="button"][data-thread-id]'
      ));
      for (const element of elements) {
        const href = element instanceof HTMLAnchorElement ? element.href : '';
        const threadId = element.getAttribute('data-thread-id') || '';
        const key = href || threadId;
        if (!key || seen.has(key) || (href && !isConversationRoute(href))) continue;
        if (!isElementVisible(element)) continue;

        const title = accessibleName(element);
        if (!title || title.length < 2 ||
            /^(new task|new thread|nova tarefa|nova conversa)$/i.test(title)) continue;

        seen.add(key);
        items.push({
          id: threadId || key,
          title: title.slice(0, 80),
          url: href || '#thread:' + encodeURIComponent(threadId),
          index: index++,
        });
        if (items.length >= 40) return items;
      }
    }
    return items;
  }

  navigateTo(url: string): void {
    if (url.startsWith('#thread:')) {
      const id = decodeURIComponent(url.slice('#thread:'.length));
      const button = Array.from(document.querySelectorAll('[data-thread-id]')).find(
        (element) => element.getAttribute('data-thread-id') === id
      ) as HTMLElement | undefined;
      if (button && isElementVisible(button)) button.click();
      return;
    }

    if (!isConversationRoute(url)) return;
    const normalized = new URL(url, window.location.href).href;
    const link = Array.from(document.querySelectorAll('a[href]')).find(
      (element) => element instanceof HTMLAnchorElement && element.href === normalized
    );
    if (link && isElementVisible(link)) link.click();
    else window.location.assign(normalized);
  }

  startNewChat(): void {
    const create = Array.from(document.querySelectorAll('button, a, [role="button"]')).find(
      (element) => isElementVisible(element) &&
        /(new task|new thread|start task|create task|nova tarefa|iniciar tarefa|criar tarefa)/i.test(accessibleName(element))
    ) as HTMLElement | undefined;
    create?.click();
  }

  buildThemeAppCSS(theme: ThemePalette, prefs: Preferences): string {
    const alpha = prefs.transparency;
    const panel = hexToRgba(theme.panel, Math.min(0.95, alpha * 0.92));
    const chrome = hexToRgba(theme.chrome, Math.min(0.92, alpha * 0.84));
    const card = hexToRgba(theme.card, Math.min(0.96, alpha * 0.94));
    const border = hexToRgba(theme.border, theme.light ? 0.55 : 0.45);
    const width = getChatWidthValue(prefs.chatWidth);
    const scale = prefs.textScale;

    const layout =
      (width
        ? 'main article, main [role="article"], main form { max-width: ' + width + ' !important; }'
        : '') +
      (Math.abs(scale - 1) > 0.01
        ? 'main article, main [role="article"], main [role="textbox"], main p, main pre { font-size: calc(1rem * ' + scale.toFixed(2) + ') !important; }'
        : '');

    if (!prefs.themeApp) {
      return 'html, body, #root, main, [role="main"] { background-color: transparent !important; background-image: none !important; }' + layout;
    }

    return [
      ':root { color-scheme: ' + (theme.light ? 'light' : 'dark') + '; --codex-wallpaper-sky: ' + theme.sky +
        '; --codex-wallpaper-panel: ' + panel + '; --codex-wallpaper-card: ' + card +
        '; --codex-wallpaper-fg: ' + theme.fg + '; --codex-wallpaper-muted: ' + theme.muted +
        '; --codex-wallpaper-border: ' + border + '; --codex-wallpaper-accent: ' + theme.accent + '; }',
      'html, body, #root, main, [role="main"] { background-color: transparent !important; background-image: none !important; color: ' + theme.fg + ' !important; }',
      'aside, [role="complementary"], nav, [role="navigation"] { background-color: ' + chrome +
        ' !important; background-image: none !important; backdrop-filter: blur(14px) saturate(1.12) !important; border-color: ' + border + ' !important; color: ' + theme.fg + ' !important; }',
      'header { background-color: ' + hexToRgba(theme.chrome, Math.min(0.84, alpha * 0.72)) +
        ' !important; backdrop-filter: blur(12px) !important; border-color: ' + hexToRgba(theme.border, 0.28) +
        ' !important; color: ' + theme.fg + ' !important; }',
      'textarea, input, [contenteditable="true"], [role="textbox"] { background-color: ' + card +
        ' !important; border-color: ' + border + ' !important; color: ' + theme.fg + ' !important; }',
      '[role="menu"], [role="listbox"], [role="dialog"], [role="popover"] { background-color: ' + panel +
        ' !important; border: 1px solid ' + border + ' !important; backdrop-filter: blur(18px) !important; color: ' + theme.fg + ' !important; }',
      '[aria-current="page"], [aria-selected="true"], [aria-pressed="true"] { outline-color: ' + theme.accent + ' !important; }',
      '::selection { background: ' + hexToRgba(theme.accent, 0.32) + ' !important; }',
      layout,
    ].join('\\n');
  }
}
