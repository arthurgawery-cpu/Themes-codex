import type { CalmBounds, ConversationItem, Preferences, ThemePalette } from '../../types';
import { getChatWidthValue, hexToRgba, type PlatformAdapter } from './types';

function isElementVisible(el: Element | null): el is HTMLElement {
  if (!el || !(el instanceof HTMLElement)) return false;
  const style = getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export class ChatGPTAdapter implements PlatformAdapter {
  readonly id = 'chatgpt' as const;
  readonly label = 'ChatGPT';

  isGenerating(): boolean {
    const selectors = [
      'button[data-testid="stop-button"]',
      'button[aria-label*="Stop generating" i]',
      'button[aria-label*="Stop streaming" i]',
      'button[aria-label*="Parar de gerar" i]',
      'button[aria-label*="Parar" i][data-testid]',
    ];
    for (const sel of selectors) {
      const btn = document.querySelector(sel);
      if (isElementVisible(btn)) return true;
    }
    return false;
  }

  isSidebarOpen(): boolean {
    const sidebar =
      document.querySelector('nav[aria-label*="Chat history" i]') ||
      document.querySelector('#stage-slideover-sidebar') ||
      document.querySelector('div[data-testid="sidebar"]') ||
      document.querySelector('aside');
    if (!isElementVisible(sidebar)) return false;
    const rect = sidebar.getBoundingClientRect();
    return rect.width > 90 && rect.right > 60;
  }

  isEmptyChat(): boolean {
    const turns = document.querySelectorAll('[data-testid^="conversation-turn-"], article[data-scroll-anchor]');
    return turns.length === 0;
  }

  getCalmBounds(): CalmBounds | null {
    const main = document.querySelector('main');
    if (!main) return null;
    const rect = main.getBoundingClientRect();
    const colWidth = Math.min(rect.width * 0.72, 820);
    const center = rect.left + rect.width / 2;
    return {
      l: Math.max(rect.left, center - colWidth / 2),
      r: Math.min(rect.right, center + colWidth / 2),
      t: 52,
    };
  }

  getConversations(): ConversationItem[] {
    const seen = new Set<string>();
    const items: ConversationItem[] = [];
    const anchors = document.querySelectorAll('a[href*="/c/"]');
    let idx = 0;
    for (const a of anchors) {
      if (!(a instanceof HTMLAnchorElement)) continue;
      const href = a.href;
      if (!href || seen.has(href)) continue;
      const match = href.match(/\/c\/([^/?#]+)/);
      if (!match) continue;
      const id = match[1];
      const title = (a.innerText || a.textContent || a.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
      if (!title || title.length < 1) continue;
      seen.add(href);
      items.push({ id, title: title.slice(0, 80), url: href, index: idx++ });
      if (items.length >= 40) break;
    }
    return items;
  }

  navigateTo(url: string): void {
    const link = Array.from(document.querySelectorAll('a[href]')).find(
      (a) => a instanceof HTMLAnchorElement && a.href === url
    ) as HTMLAnchorElement | undefined;
    if (link) {
      link.click();
    } else {
      window.location.assign(url);
    }
  }

  startNewChat(): void {
    const btn =
      (document.querySelector('a[href="/"]') as HTMLElement | null) ||
      (document.querySelector('button[data-testid="create-new-chat-button"]') as HTMLElement | null) ||
      (document.querySelector('a[data-testid="create-new-chat-button"]') as HTMLElement | null);
    if (btn) btn.click();
    else window.location.assign('/');
  }

  buildThemeAppCSS(theme: ThemePalette, prefs: Preferences): string {
    const alpha = prefs.transparency;
    const panelBg = hexToRgba(theme.panel, Math.min(0.95, alpha * 0.92));
    const chromeBg = hexToRgba(theme.chrome, Math.min(0.92, alpha * 0.85));
    const cardBg = hexToRgba(theme.card, Math.min(0.96, alpha * 0.95));
    const borderCol = hexToRgba(theme.border, theme.light ? 0.55 : 0.45);
    const widthCss = getChatWidthValue(prefs.chatWidth);
    const textScale = prefs.textScale;

    const layoutRules = `
      ${widthCss ? `
      main [data-testid^="conversation-turn-"] > div,
      main article > div,
      main form {
        max-width: ${widthCss} !important;
      }` : ''}
      ${Math.abs(textScale - 1) > 0.01 ? `
      main .markdown,
      main [data-message-author-role] {
        font-size: calc(1rem * ${textScale.toFixed(2)}) !important;
      }` : ''}
    `;

    if (!prefs.themeApp) {
      // Wallpaper-only mode: make outer backdrops translucent so wallpaper shows behind original UI
      return `
        html, body, #__next,
        main,
        [class*="bg-token-main-surface-primary"],
        [class*="composer-parent"] {
          background-color: transparent !important;
          background-image: none !important;
        }
        ${layoutRules}
      `;
    }

    return `
      :root {
        --ai-ascii-sky: ${theme.sky};
        --ai-ascii-panel: ${panelBg};
        --ai-ascii-card: ${cardBg};
        --ai-ascii-fg: ${theme.fg};
        --ai-ascii-muted: ${theme.muted};
        --ai-ascii-border: ${borderCol};
        --ai-ascii-accent: ${theme.accent};
      }

      html, body, #__next {
        background-color: transparent !important;
        color: ${theme.fg} !important;
      }

      /* Keep main viewport transparent over ASCII canvas */
      main,
      [class*="composer-parent"],
      [class*="bg-token-main-surface-primary"],
      .bg-token-main-surface-primary {
        background-color: transparent !important;
        background-image: none !important;
      }

      /* Sidebar theming */
      nav[aria-label*="Chat history" i],
      #stage-slideover-sidebar,
      div[data-testid="sidebar"],
      .bg-token-sidebar-surface-primary,
      [class*="bg-token-sidebar-surface-primary"] {
        background-color: ${chromeBg} !important;
        backdrop-filter: blur(14px) saturate(1.15) !important;
        border-right: 1px solid ${borderCol} !important;
        color: ${theme.fg} !important;
      }

      /* Header / sticky top bar */
      main header,
      header[class*="sticky"],
      #page-header {
        background-color: ${hexToRgba(theme.chrome, Math.min(0.82, alpha * 0.72))} !important;
        backdrop-filter: blur(12px) !important;
        border-bottom: 1px solid ${hexToRgba(theme.border, 0.25)} !important;
      }

      /* Composer input surface */
      main form [class*="rounded-3xl"],
      main form [class*="rounded-[28px]"],
      #prompt-textarea-wrapper,
      [data-testid="composer-background"],
      .bg-token-main-surface-secondary {
        background-color: ${cardBg} !important;
        border-color: ${borderCol} !important;
        backdrop-filter: blur(16px) !important;
        color: ${theme.fg} !important;
      }

      /* User message bubbles & assistant readable scrim */
      [data-message-author-role="user"] > div {
        background-color: ${hexToRgba(theme.card, Math.min(0.92, alpha * 0.9))} !important;
        border: 1px solid ${hexToRgba(theme.border, 0.35)} !important;
        color: ${theme.fg} !important;
      }

      [data-message-author-role="assistant"] {
        color: ${theme.fg} !important;
      }

      /* Menus, popovers, dialogs */
      [role="menu"],
      [role="listbox"],
      [role="dialog"],
      [data-radix-popper-content-wrapper] > div {
        background-color: ${panelBg} !important;
        border: 1px solid ${borderCol} !important;
        backdrop-filter: blur(18px) !important;
        color: ${theme.fg} !important;
      }

      /* Subtle themed scrollbar */
      ::-webkit-scrollbar-thumb {
        background-color: ${hexToRgba(theme.muted, 0.35)} !important;
        border-radius: 999px !important;
      }
      ::-webkit-scrollbar-track {
        background: transparent !important;
      }

      ${layoutRules}
    `;
  }
}
