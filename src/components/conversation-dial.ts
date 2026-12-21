import type { PlatformAdapter } from '../content/adapters/types';
import type { ConversationItem, DialSortOrder, Preferences } from '../types';

export interface ConversationDialCallbacks {
  onChangeSort: (sort: DialSortOrder) => void;
  onOpenSettings: (section?: string) => void;
}

export class ConversationDialUI {
  private shadow: ShadowRoot;
  private adapter: PlatformAdapter;
  private prefs: Preferences;
  private callbacks: ConversationDialCallbacks;

  private zone: HTMLDivElement;
  private panel: HTMLDivElement;
  private listEl: HTMLDivElement;
  private sortBtns = new Map<DialSortOrder, HTMLButtonElement>();
  private hideTimer = 0;
  private openState = false;

  constructor(
    shadow: ShadowRoot,
    adapter: PlatformAdapter,
    prefs: Preferences,
    callbacks: ConversationDialCallbacks
  ) {
    this.shadow = shadow;
    this.adapter = adapter;
    this.prefs = prefs;
    this.callbacks = callbacks;

    this.zone = document.createElement('div');
    this.zone.className = 'dial-zone';
    this.zone.addEventListener('pointerenter', () => this.tryOpen());

    this.panel = document.createElement('div');
    this.panel.className = 'dial-panel';
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-label', 'Conversation Dial do Codex');
    this.panel.addEventListener('pointerenter', () => this.cancelHide());
    this.panel.addEventListener('pointerleave', () => this.scheduleHide());
    this.zone.addEventListener('pointerleave', () => this.scheduleHide());

    const header = document.createElement('div');
    header.className = 'dial-header';

    const title = document.createElement('div');
    title.className = 'dial-title';
    title.textContent = `Conversas · ${adapter.label}`;

    const newBtn = document.createElement('button');
    newBtn.className = 'pill-btn primary';
    newBtn.type = 'button';
    newBtn.textContent = '+ Nova';
    newBtn.addEventListener('click', () => {
      this.setOpen(false);
      this.adapter.startNewChat();
    });

    header.append(title, newBtn);

    this.listEl = document.createElement('div');
    this.listEl.className = 'dial-list';

    const sortBar = document.createElement('div');
    sortBar.className = 'dial-sort';
    const sorts: Array<[DialSortOrder, string]> = [
      ['recent', 'Recent'],
      ['oldest', 'Oldest'],
      ['alpha', 'A–Z'],
    ];
    for (const [id, label] of sorts) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.addEventListener('click', () => this.callbacks.onChangeSort(id));
      this.sortBtns.set(id, btn);
      sortBar.appendChild(btn);
    }

    const cfgBtn = document.createElement('button');
    cfgBtn.className = 'pill-btn';
    cfgBtn.type = 'button';
    cfgBtn.style.width = '100%';
    cfgBtn.style.justifyContent = 'center';
    cfgBtn.textContent = 'Configurar Dial';
    cfgBtn.addEventListener('click', () => {
      this.setOpen(false);
      this.callbacks.onOpenSettings('conversations');
    });

    this.panel.append(header, this.listEl, sortBar, cfgBtn);
    this.shadow.append(this.zone, this.panel);
    this.updateState(prefs);
  }

  private tryOpen(): void {
    if (!this.prefs.dialEnabled) return;
    if (this.adapter.isSidebarOpen()) return;
    this.cancelHide();
    this.populate();
    this.setOpen(true);
  }

  private cancelHide(): void {
    if (this.hideTimer) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = 0;
    }
  }

  private scheduleHide(): void {
    this.cancelHide();
    this.hideTimer = window.setTimeout(() => this.setOpen(false), 260);
  }

  private setOpen(open: boolean): void {
    this.openState = open;
    this.panel.classList.toggle('open', open);
  }

  private sortItems(items: ConversationItem[]): ConversationItem[] {
    const copy = items.slice();
    if (this.prefs.dialSort === 'oldest') {
      return copy.reverse();
    }
    if (this.prefs.dialSort === 'alpha') {
      return copy.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
    }
    return copy;
  }

  private populate(): void {
    this.listEl.innerHTML = '';
    const items = this.sortItems(this.adapter.getConversations());
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.style.padding = '16px 8px';
      empty.textContent = 'Nenhuma conversa visível na interface.';
      this.listEl.appendChild(empty);
      return;
    }

    for (const item of items) {
      const btn = document.createElement('button');
      btn.className = 'dial-item';
      btn.type = 'button';
      btn.textContent = item.title;
      btn.title = item.title;
      btn.addEventListener('click', () => {
        this.setOpen(false);
        this.adapter.navigateTo(item.url);
      });
      this.listEl.appendChild(btn);
    }
  }

  updateState(prefs: Preferences): void {
    this.prefs = prefs;
    this.zone.style.width = `${prefs.dialEdgeWidth}px`;
    this.zone.style.display = prefs.dialEnabled ? 'block' : 'none';
    this.panel.classList.toggle('no-anim', !prefs.dialAnimations);
    for (const [id, btn] of this.sortBtns) {
      btn.classList.toggle('active', id === prefs.dialSort);
    }
    if (this.openState) this.populate();
  }

  destroy(): void {
    this.cancelHide();
    this.zone.remove();
    this.panel.remove();
  }
}
