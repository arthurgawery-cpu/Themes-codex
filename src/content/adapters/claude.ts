import type { CalmBounds, ConversationItem, Preferences, ThemePalette } from '../../types';
import { getChatWidthValue, hexToRgba, type PlatformAdapter } from './types';

function isElementVisible(el: Element | null): el is HTMLElement {
  if (!el || !(el instanceof HTMLElement)) return false;
  const style = getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export class ClaudeAdapter implements PlatformAdapter {
  readonly id = 'claude' as const;
  readonly label = 'Claude';

  isGenerating(): boolean {
    const selectors = [
      'button[aria-label*="Stop response" i]',
      'button[aria-label*="Stop generating" i]',
      'button[aria-label*="Parar resposta" i]',
      'button[aria-label*="Parar" i]',
      '[data-is-streaming="true"]',
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (isElementVisible(el)) return true;
    }
    return false;
  }

  isSidebarOpen(): boolean {
    const sidebar =
      document.querySelector('nav[aria-label*="Sidebar" i]') ||
      document.querySelector('aside[data-sidebar="true"]') ||
      document.querySelector('nav');
    if (!isElementVisible(sidebar)) return false;
    const rect = sidebar.getBoundingClientRect();
    return rect.width > 120 && rect.right > 80;
  }

  isEmptyChat(): boolean {
    const msgs = document.querySelectorAll('[data-testid="user-message"], .font-claude-message, [data-is-streaming]');
    return msgs.length === 0;
  }

  getCalmBounds(): CalmBounds | null {
    const main = document.querySelector('main') || document.body;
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
    const anchors = document.querySelectorAll('a[href*="/chat/"]');
    let idx = 0;
    for (const a of anchors) {
      if (!(a instanceof HTMLAnchorElement)) continue;
      const href = a.href;
      if (!href || seen.has(href)) continue;
      const match = href.match(/\/chat\/([^/?#]+)/);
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
      (document.querySelector('a[href="/new"]') as HTMLElement | null) ||
      (document.querySelector('button[aria-label*="New chat" i]') as HTMLElement | null);
    if (btn) btn.click();
    else window.location.assign('/new');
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
      main .max-w-3xl,
      main .max-w-2xl,
      [data-testid="chat-input-grid-container"] {
        max-width: ${widthCss} !important;
      }` : ''}
      ${Math.abs(textScale - 1) > 0.01 ? `
      .font-claude-message,
      [data-testid="user-message"] {
        font-size: calc(1rem * ${textScale.toFixed(2)}) !important;
      }` : ''}
    `;

    if (!prefs.themeApp) {
      return `
        html, body, main,
        [class*="bg-bg-100"],
        [class*="bg-bg-000"] {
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

      html, body {
        background-color: transparent !important;
        color: ${theme.fg} !important;
      }

      main,
      [class*="bg-bg-100"],
      [class*="bg-bg-000"] {
        background-color: transparent !important;
        background-image: none !important;
      }

      /* Sidebar theming */
      nav[aria-label*="Sidebar" i],
      aside[data-sidebar="true"],
      nav.flex.flex-col {
        background-color: ${chromeBg} !important;
        backdrop-filter: blur(14px) saturate(1.15) !important;
        border-right: 1px solid ${borderCol} !important;
        color: ${theme.fg} !important;
      }

      /* Header */
      header {
        background-color: ${hexToRgba(theme.chrome, Math.min(0.82, alpha * 0.72))} !important;
        backdrop-filter: blur(12px) !important;
        border-bottom: 1px solid ${hexToRgba(theme.border, 0.25)} !important;
      }

      /* Composer */
      fieldset,
      [data-testid="chat-input-grid-container"],
      [class*="bg-bg-000/"],
      div[contenteditable="true"] {
        color: ${theme.fg} !important;
      }
      fieldset > div,
      [data-testid="chat-input-grid-container"] {
        background-color: ${cardBg} !important;
        border-color: ${borderCol} !important;
        backdrop-filter: blur(16px) !important;
      }

      /* User message card */
      [data-testid="user-message"] {
        background-color: ${hexToRgba(theme.card, Math.min(0.92, alpha * 0.9))} !important;
        border: 1px solid ${hexToRgba(theme.border, 0.35)} !important;
        color: ${theme.fg} !important;
        border-radius: 14px !important;
      }

      .font-claude-message {
        color: ${theme.fg} !important;
      }

      /* Popovers, menus, dialogs */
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
