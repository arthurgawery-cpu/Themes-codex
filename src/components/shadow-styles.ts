export const SHARED_SHADOW_CSS = `
  :host {
    --panel: rgba(14, 19, 28, 0.9);
    --card: rgba(24, 32, 46, 0.85);
    --card-hover: rgba(34, 45, 64, 0.92);
    --fg: #eef2f7;
    --muted: #9aa7b8;
    --border: rgba(148, 163, 184, 0.24);
    --accent: #7cf2b4;
    --accent-fg: #08121a;
    --shadow: 0 22px 60px rgba(0, 0, 0, 0.48), 0 2px 10px rgba(0, 0, 0, 0.28);
    --radius: 14px;
    --font: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
    all: initial;
    font-family: var(--font);
    color: var(--fg);
  }

  *, *::before, *::after {
    box-sizing: border-box;
    font-family: var(--font);
  }

  /* Floating Themes Button */
  .fab-btn {
    position: fixed;
    top: 62px;
    right: 16px;
    z-index: 2147483600;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 34px;
    padding: 0 13px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--fg);
    font-size: 12.5px;
    font-weight: 550;
    letter-spacing: 0.01em;
    backdrop-filter: blur(16px) saturate(1.2);
    box-shadow: 0 6px 22px rgba(0, 0, 0, 0.28);
    cursor: pointer;
    transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;
    pointer-events: auto;
  }

  .fab-btn:hover {
    transform: translateY(-1px);
    border-color: var(--accent);
    background: var(--card-hover);
  }

  .fab-btn:active {
    transform: translateY(0);
  }

  .fab-btn svg {
    width: 14px;
    height: 14px;
    color: var(--accent);
  }

  .fab-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--accent);
    box-shadow: 0 0 8px var(--accent);
    display: none;
  }

  .fab-btn.ai-active .fab-dot {
    display: inline-block;
    animation: aiPulse 1.1s ease-in-out infinite;
  }

  @keyframes aiPulse {
    0%, 100% { opacity: 0.45; transform: scale(0.9); }
    50% { opacity: 1; transform: scale(1.25); }
  }

  /* Docked Right Theme Picker */
  .picker {
    position: fixed;
    top: 104px;
    right: 16px;
    bottom: 16px;
    width: min(370px, calc(100vw - 32px));
    z-index: 2147483610;
    display: flex;
    flex-direction: column;
    border-radius: 16px;
    border: 1px solid var(--border);
    background: var(--panel);
    backdrop-filter: blur(22px) saturate(1.25);
    box-shadow: var(--shadow);
    overflow: hidden;
    opacity: 0;
    transform: translateX(18px) scale(0.985);
    pointer-events: none;
    transition: opacity 0.18s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .picker.open {
    opacity: 1;
    transform: translateX(0) scale(1);
    pointer-events: auto;
  }

  .picker-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px 10px;
    border-bottom: 1px solid var(--border);
    gap: 8px;
  }

  .picker-title-wrap {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .picker-title {
    font-size: 13.5px;
    font-weight: 650;
    color: var(--fg);
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .picker-subtitle {
    font-size: 11px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .picker-actions {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .icon-btn {
    width: 28px;
    height: 28px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
  }

  .icon-btn:hover {
    background: var(--card);
    color: var(--fg);
    border-color: var(--border);
  }

  .icon-btn.active {
    color: var(--accent);
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, transparent);
  }

  .icon-btn svg {
    width: 15px;
    height: 15px;
  }

  .picker-controls {
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    border-bottom: 1px solid var(--border);
  }

  .search-input {
    width: 100%;
    height: 32px;
    padding: 0 11px;
    border-radius: 9px;
    border: 1px solid var(--border);
    background: var(--card);
    color: var(--fg);
    font-size: 12.5px;
    outline: none;
    transition: border-color 0.14s ease;
  }

  .search-input::placeholder {
    color: var(--muted);
  }

  .search-input:focus {
    border-color: var(--accent);
  }

  .tabs {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 4px;
    background: var(--card);
    padding: 3px;
    border-radius: 9px;
    border: 1px solid var(--border);
  }

  .tab {
    height: 24px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--muted);
    font-size: 11.5px;
    font-weight: 550;
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease;
  }

  .tab.active {
    background: var(--accent);
    color: var(--accent-fg);
  }

  .picker-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 8px 12px 14px;
    scrollbar-width: thin;
  }

  .sec-head {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 2px 6px;
    background: none;
    border: none;
    color: var(--muted);
    font-size: 11px;
    font-weight: 650;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    cursor: pointer;
  }

  .sec-head:hover {
    color: var(--fg);
  }

  .sec-line {
    flex: 1;
    height: 1px;
    background: var(--border);
  }

  .sec-cnt {
    font-size: 10.5px;
    color: var(--muted);
  }

  .theme-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
    margin-bottom: 6px;
  }

  .theme-grid.collapsed {
    display: none;
  }

  .choice-wrap {
    position: relative;
    min-width: 0;
  }

  .choice-favorite {
    position: absolute;
    top: 5px;
    right: 5px;
    z-index: 2;
    width: 25px;
    height: 25px;
    border: 1px solid rgba(255,255,255,0.24);
    border-radius: 7px;
    background: rgba(8,12,18,0.72);
    color: #fff;
    font-size: 17px;
    line-height: 1;
    cursor: pointer;
    backdrop-filter: blur(8px);
  }

  .choice-favorite[aria-pressed="true"] {
    color: #ffd166;
    border-color: rgba(255,209,102,0.7);
  }

  .choice-favorite:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .choice {
    width: 100%;
    position: relative;
    display: flex;
    flex-direction: column;
    border-radius: 11px;
    overflow: hidden;
    border: 1.5px solid var(--border);
    background: var(--card);
    padding: 0;
    cursor: pointer;
    text-align: left;
    transition: transform 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
  }

  .choice:hover, .choice:focus-visible {
    outline: none;
    border-color: var(--accent);
    transform: translateY(-1px);
  }

  .choice.selected {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent);
  }

  .choice canvas {
    width: 100%;
    height: 76px;
    display: block;
    background: #070b12;
  }

  .choice-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 8px;
    gap: 4px;
  }

  .choice-name {
    font-size: 11.5px;
    font-weight: 550;
    color: var(--fg);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .choice-kind {
    font-size: 9.5px;
    color: var(--muted);
    flex-shrink: 0;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .empty-state {
    padding: 32px 12px;
    text-align: center;
    color: var(--muted);
    font-size: 12.5px;
  }

  .picker-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 9px 12px;
    border-top: 1px solid var(--border);
    background: color-mix(in srgb, var(--panel) 85%, transparent);
  }

  .pill-btn {
    height: 28px;
    padding: 0 10px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--card);
    color: var(--fg);
    font-size: 11.5px;
    font-weight: 550;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: border-color 0.14s ease, background 0.14s ease;
  }

  .pill-btn:hover {
    border-color: var(--accent);
    background: var(--card-hover);
  }

  .pill-btn.primary {
    background: var(--accent);
    color: var(--accent-fg);
    border-color: var(--accent);
  }

  /* Settings Modal */
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2147483620;
    background: rgba(0, 0, 0, 0.46);
    backdrop-filter: blur(6px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.18s ease;
  }

  .modal-backdrop.open {
    opacity: 1;
    pointer-events: auto;
  }

  .settings-modal {
    width: min(820px, 100%);
    height: min(610px, calc(100vh - 40px));
    border-radius: 18px;
    border: 1px solid var(--border);
    background: var(--panel);
    backdrop-filter: blur(26px) saturate(1.25);
    box-shadow: var(--shadow);
    display: grid;
    grid-template-columns: 220px 1fr;
    overflow: hidden;
    transform: scale(0.975);
    transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .modal-backdrop.open .settings-modal {
    transform: scale(1);
  }

  .settings-nav {
    border-right: 1px solid var(--border);
    padding: 16px 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: color-mix(in srgb, var(--card) 45%, transparent);
  }

  .settings-brand {
    font-size: 13.5px;
    font-weight: 700;
    color: var(--fg);
    padding: 0 6px;
  }

  .settings-brand small {
    display: block;
    font-weight: 450;
    font-size: 10.5px;
    color: var(--muted);
    margin-top: 2px;
  }

  .nav-list {
    display: flex;
    flex-direction: column;
    gap: 3px;
    overflow-y: auto;
  }

  .nav-item {
    height: 33px;
    padding: 0 10px;
    border-radius: 9px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    font-size: 12.5px;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 8px;
    transition: background 0.14s ease, color 0.14s ease;
  }

  .nav-item:hover {
    background: var(--card);
    color: var(--fg);
  }

  .nav-item.active {
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    border-color: color-mix(in srgb, var(--accent) 42%, transparent);
    color: var(--accent);
    font-weight: 600;
  }

  .settings-main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  .settings-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 18px;
    border-bottom: 1px solid var(--border);
  }

  .settings-head h2 {
    margin: 0;
    font-size: 15px;
    font-weight: 650;
    color: var(--fg);
  }

  .settings-body {
    flex: 1;
    overflow-y: auto;
    padding: 16px 20px 24px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .setting-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 11px 13px;
    border-radius: 11px;
    background: var(--card);
    border: 1px solid var(--border);
  }

  .setting-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .setting-label {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--fg);
  }

  .setting-desc {
    font-size: 11px;
    color: var(--muted);
    line-height: 1.35;
  }

  .setting-control {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .range-val {
    min-width: 38px;
    text-align: right;
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }

  input[type="range"] {
    width: 128px;
    accent-color: var(--accent);
    cursor: pointer;
  }

  select {
    height: 30px;
    padding: 0 9px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--fg);
    font-size: 12px;
    outline: none;
    cursor: pointer;
  }

  .switch {
    position: relative;
    width: 38px;
    height: 22px;
    display: inline-block;
  }

  .switch input {
    opacity: 0;
    width: 0;
    height: 0;
  }

  .slider {
    position: absolute;
    inset: 0;
    background: rgba(148, 163, 184, 0.28);
    border-radius: 999px;
    transition: background 0.16s ease;
    cursor: pointer;
  }

  .slider::before {
    content: "";
    position: absolute;
    width: 16px;
    height: 16px;
    left: 3px;
    top: 3px;
    border-radius: 50%;
    background: #fff;
    transition: transform 0.16s ease;
  }

  .switch input:checked + .slider {
    background: var(--accent);
  }

  .switch input:checked + .slider::before {
    transform: translateX(16px);
    background: var(--accent-fg);
  }

  .dropzone {
    border: 1.5px dashed var(--border);
    border-radius: 12px;
    padding: 18px;
    text-align: center;
    background: color-mix(in srgb, var(--card) 60%, transparent);
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease;
  }

  .dropzone:hover, .dropzone.dragover {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 8%, var(--card));
  }

  .dropzone strong {
    display: block;
    font-size: 13px;
    color: var(--fg);
    margin-bottom: 4px;
  }

  .dropzone span {
    font-size: 11px;
    color: var(--muted);
  }

  .swatch-row {
    display: flex;
    gap: 6px;
    margin-top: 6px;
  }

  .swatch {
    width: 22px;
    height: 22px;
    border-radius: 6px;
    border: 1px solid var(--border);
  }

  .badge {
    display: inline-flex;
    align-items: center;
    height: 20px;
    padding: 0 7px;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 600;
    background: color-mix(in srgb, var(--accent) 18%, transparent);
    color: var(--accent);
  }

  /* Conversation Dial (left edge) */
  .dial-zone {
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    width: 18px;
    z-index: 2147483590;
    pointer-events: auto;
  }

  .dial-panel {
    position: fixed;
    left: 10px;
    top: 50%;
    transform: translateY(-50%) translateX(-16px) scale(0.96);
    width: min(340px, calc(100vw - 24px), calc(100vh - 24px));
    height: auto;
    aspect-ratio: 1;
    z-index: 2147483615;
    border-radius: 50%;
    border: 1px solid var(--border);
    background: var(--panel);
    backdrop-filter: blur(22px) saturate(1.25);
    box-shadow: var(--shadow);
    padding: clamp(24px, 7%, 34px);
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    opacity: 0;
    pointer-events: none;
    overflow: hidden;
    transition: opacity 0.16s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .dial-panel.no-anim {
    transition: none;
  }

  .dial-panel.open {
    opacity: 1;
    transform: translateY(-50%) translateX(0) scale(1);
    pointer-events: auto;
  }

  .dial-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .dial-title {
    font-size: 12px;
    font-weight: 650;
    color: var(--fg);
  }

  .dial-list {
    position: relative;
    overflow-y: auto;
    min-height: 0;
    flex: 1;
    max-height: none;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 2px 5px;
    border-left: 0;
    scrollbar-width: thin;
  }

  .dial-item {
    border: 1px solid transparent;
    background: transparent;
    color: var(--fg);
    padding: 7px 10px;
    border-radius: 10px;
    text-align: center;
    font-size: 12px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
    transition: transform 0.14s ease, background 0.14s ease, border-color 0.14s ease;
  }

  .dial-item:hover {
    background: var(--card-hover);
    border-color: var(--accent);
    transform: scale(1.015);
  }

  .dial-sort {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;
    background: var(--card);
    padding: 3px;
    border-radius: 9px;
    border: 1px solid var(--border);
  }

  .dial-sort button {
    height: 24px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--muted);
    font-size: 11px;
    font-weight: 550;
    cursor: pointer;
  }

  .dial-sort button.active {
    background: var(--accent);
    color: var(--accent-fg);
  }
`;

export function applyShadowThemeVars(
  host: HTMLElement,
  theme: { panel: string; card: string; fg: string; muted: string; border: string; accent: string; light: boolean }
): void {
  const s = host.style;
  s.setProperty('--panel', theme.light ? `${theme.panel}e6` : `${theme.panel}e6`);
  s.setProperty('--card', theme.light ? `${theme.card}e0` : `${theme.card}d9`);
  s.setProperty('--card-hover', theme.light ? `${theme.card}f5` : `${theme.card}f2`);
  s.setProperty('--fg', theme.fg);
  s.setProperty('--muted', theme.muted);
  s.setProperty('--border', theme.light ? `${theme.border}aa` : `${theme.border}88`);
  s.setProperty('--accent', theme.accent);
  s.setProperty('--accent-fg', theme.light ? '#ffffff' : '#08121a');
}
