import type { CalmBounds, ConversationItem, Preferences, ThemePalette } from '../../types';
import { getChatWidthValue, hexToRgba, type PlatformAdapter } from './types';

function isElementVisible(el: Element | null): el is HTMLElement {
  if (!el || !(el instanceof HTMLElement)) return false;
  const style = getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export class CodexAdapter implements PlatformAdapter {
  readonly id = 'chatgpt' as const;
  readonly label = 'Codex';

  isGenerating(): boolean {
    const selectors = [
      'button[data-testid="stop-button"]',
      'button[aria-label*="Stop" i]',
      'button[aria-label*="Cancel" i]',
      'button[aria-label*="Parar" i]',
      'button[aria-label*="Interrupt" i]',
      '[data-is-streaming="true"]',
      '[data-state="streaming"]',
    ];
    for (const sel of selectors) {
      const btn = document.querySelector(sel);
      if (isElementVisible(btn)) return true;
    }
    return false;
  }

  isSidebarOpen(): boolean {
    const sidebar =
      document.querySelector('aside[data-sidebar]') ||
      document.querySelector('nav[aria-label*="thread" i]') ||
      document.querySelector('nav[aria-label*="history" i]') ||
      document.querySelector('nav[aria-label*="Chat history" i]') ||
      document.querySelector('div[data-testid="sidebar"]') ||
      document.querySelector('aside');
    if (!isElementVisible(sidebar)) return false;
    const rect = sidebar.getBoundingClientRect();
    return rect.width > 90 && rect.right > 60;
  }

  isEmptyChat(): boolean {
    const turns = document.querySelectorAll(
      '[data-testid^="conversation-turn-"], [data-message-author-role], article, [data-thread-item]'
    );
    return turns.length === 0;
  }

  getCalmBounds(): CalmBounds | null {
    const main = document.querySelector('main') || document.querySelector('[role="main"]') || document.body;
    const rect = main.getBoundingClientRect();
    const colWidth = Math.min(rect.width * 0.72, 860);
    const center = rect.left + rect.width / 2;
    return {
      l: Math.max(rect.left, center - colWidth / 2),
      r: Math.min(rect.right, center + colWidth / 2),
      t: 44,
    };
  }

  getConversations(): ConversationItem[] {
    const seen = new Set<string>();
    const items: ConversationItem[] = [];
    const selectors = [
      'a[href*="/c/"]',
      'a[href*="/threads/"]',
      'a[href*="/thread/"]',
      'nav button[data-thread-id]',
      'aside a[href]',
    ];
    let idx = 0;
    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        const href = el instanceof HTMLAnchorElement ? el.href : '';
        const dataId = el.getAttribute('data-thread-id') || '';
        const key = href || dataId;
        if (!key || seen.has(key)) continue;
        const title = (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
        if (!title || title.length < 2 || title.length > 120) continue;
        seen.add(key);
        items.push({
          id: dataId || key,
          title: title.slice(0, 80),
          url: href || `#thread:${dataId}`,
          index: idx++,
        });
        if (items.length >= 40) return items;
      }
    }
    return items;
  }

  navigateTo(url: string): void {
    if (url.startsWith('#thread:')) {
      const id = url.slice('#thread:'.length);
      const btn = document.querySelector(`button[data-thread-id="${CSS.escape(id)}"]`) as HTMLElement | null;
      if (btn) btn.click();
      return;
    }
    const link = Array.from(document.querySelectorAll('a[href]')).find(
      (a) => a instanceof HTMLAnchorElement && a.href === url
    ) as HTMLAnchorElement | undefined;
    if (link) link.click();
    else window.location.assign(url);
  }

  startNewChat(): void {
    const btn =
      (document.querySelector('button[aria-label*="New thread" i]') as HTMLElement | null) ||
      (document.querySelector('button[aria-label*="New chat" i]') as HTMLElement | null) ||
      (document.querySelector('button[data-testid="create-new-chat-button"]') as HTMLElement | null) ||
      (document.querySelector('a[href="/"]') as HTMLElement | null);
    if (btn) btn.click();
  }

  buildThemeAppCSS(theme: ThemePalette, prefs: Preferences): string {
    const alpha = prefs.transparency;
    const panelBg = hexToRgba(theme.panel, Math.min(0.95, alpha * 0.92));
    const chromeBg = hexToRgba(theme.chrome, Math.min(0.92, alpha * 0.84));
    const cardBg = hexToRgba(theme.card, Math.min(0.96, alpha * 0.94));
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
      main [data-message-author-role],
      main pre,
      main p {
        font-size: calc(1rem * ${textScale.toFixed(2)}) !important;
      }` : ''}
    `;

    if (!prefs.themeApp) {
      return `
        html, body, #root, #__next,
        main,
        [role="main"],
        [class*="bg-token-main-surface-primary"],
        [class*="bg-surface"] {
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
        --color-token-main-surface-primary: transparent;
        --color-token-sidebar-surface-primary: ${chromeBg};
        --color-token-main-surface-secondary: ${cardBg};
      }

      html, body, #root, #__next {
        background-color: transparent !important;
        color: ${theme.fg} !important;
      }

      main,
      [role="main"],
      [class*="composer-parent"],
      [class*="bg-token-main-surface-primary"],
      .bg-token-main-surface-primary {
        background-color: transparent !important;
        background-image: none !important;
      }

      aside,
      nav[aria-label*="thread" i],
      nav[aria-label*="history" i],
      nav[aria-label*="Chat history" i],
      div[data-testid="sidebar"],
      .bg-token-sidebar-surface-primary,
      [class*="bg-token-sidebar-surface-primary"] {
        background-color: ${chromeBg} !important;
        backdrop-filter: blur(14px) saturate(1.15) !important;
        border-right: 1px solid ${borderCol} !important;
        color: ${theme.fg} !important;
      }

      header,
      main header,
      header[class*="sticky"] {
        background-color: ${hexToRgba(theme.chrome, Math.min(0.84, alpha * 0.72))} !important;
        backdrop-filter: blur(12px) !important;
        border-bottom: 1px solid ${hexToRgba(theme.border, 0.28)} !important;
      }

      main form [class*="rounded-3xl"],
      main form [class*="rounded-[28px]"],
      main form [class*="rounded-2xl"],
      [data-testid="composer-background"],
      .bg-token-main-surface-secondary,
      textarea[data-testid="prompt-textarea"] {
        background-color: ${cardBg} !important;
        border-color: ${borderCol} !important;
        backdrop-filter: blur(16px) !important;
        color: ${theme.fg} !important;
      }

      [data-message-author-role="user"] > div {
        background-color: ${hexToRgba(theme.card, Math.min(0.92, alpha * 0.9))} !important;
        border: 1px solid ${hexToRgba(theme.border, 0.35)} !important;
        color: ${theme.fg} !important;
      }

      [role="menu"],
      [role="listbox"],
      [role="dialog"],
      [data-radix-popper-content-wrapper] > div {
        background-color: ${panelBg} !important;
        border: 1px solid ${borderCol} !important;
        backdrop-filter: blur(18px) !important;
        color: ${theme.fg} !important;
      }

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
