import { renderSceneFrame } from '../renderer/ascii-engine';
import { getTheme, THEME_CATEGORIES, THEMES } from '../themes/catalog';
import type { Preferences, ThemeCategoryId, ThemeFilterTab, ThemePalette } from '../types';

export interface ThemePickerCallbacks {
  onSelectTheme: (themeId: string) => void;
  onToggleFavorite: (themeId: string) => void;
  onTogglePause: () => void;
  onTurnOff: () => void;
  onShuffle: () => void;
  onOpenSettings: (section?: string) => void;
}

const SPARK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/></svg>`;
const SHUFFLE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>`;
const PAUSE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
const PLAY_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
const GEAR_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
const CLOSE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

export class ThemePickerUI {
  private shadow: ShadowRoot;
  private prefs: Preferences;
  private callbacks: ThemePickerCallbacks;

  private fabBtn: HTMLButtonElement;
  private panel: HTMLElement;
  private searchInput: HTMLInputElement;
  private scrollArea: HTMLDivElement;
  private subtitleEl: HTMLDivElement;
  private pauseBtn: HTMLButtonElement;
  private tabButtons = new Map<ThemeFilterTab, HTMLButtonElement>();
  private cardMap = new Map<string, HTMLButtonElement>();
  private favoriteMap = new Map<string, HTMLButtonElement>();
  private previewCanvases = new Map<string, { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; theme: ThemePalette }>();
  private sectionEls = new Map<ThemeCategoryId, { head: HTMLButtonElement; grid: HTMLDivElement; count: HTMLSpanElement; cards: HTMLButtonElement[] }>();

  private openState = false;
  private activeTab: ThemeFilterTab = 'all';
  private searchQuery = '';
  private collapsedCats = new Set<ThemeCategoryId>();
  private previewRaf = 0;
  private previewStart = 0;
  private lastPreviewTick = 0;
  private visiblePreviews = new Set<string>();
  private observer: IntersectionObserver | null = null;

  constructor(shadow: ShadowRoot, prefs: Preferences, callbacks: ThemePickerCallbacks) {
    this.shadow = shadow;
    this.prefs = prefs;
    this.callbacks = callbacks;

    // Floating Themes Button
    this.fabBtn = document.createElement('button');
    this.fabBtn.className = 'fab-btn';
    this.fabBtn.type = 'button';
    this.fabBtn.title = 'Abrir temas ASCII (Ctrl+Alt+W)';
    this.fabBtn.innerHTML = `${SPARK_ICON}<span>Themes</span><span class="fab-dot"></span>`;
    this.fabBtn.addEventListener('click', () => this.toggle());

    // Docked Right Picker Panel
    this.panel = document.createElement('aside');
    this.panel.className = 'picker';
    this.panel.setAttribute('aria-label', 'Seletor de temas AI ASCII Wallpapers');

    const header = document.createElement('div');
    header.className = 'picker-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'picker-title-wrap';
    const title = document.createElement('div');
    title.className = 'picker-title';
    title.innerHTML = `${SPARK_ICON}<span>AI ASCII Wallpapers</span>`;
    this.subtitleEl = document.createElement('div');
    this.subtitleEl.className = 'picker-subtitle';
    titleWrap.append(title, this.subtitleEl);

    const actions = document.createElement('div');
    actions.className = 'picker-actions';

    const shuffleBtn = document.createElement('button');
    shuffleBtn.className = 'icon-btn';
    shuffleBtn.type = 'button';
    shuffleBtn.title = 'Tema aleatório (Shuffle)';
    shuffleBtn.innerHTML = SHUFFLE_ICON;
    shuffleBtn.addEventListener('click', () => this.callbacks.onShuffle());

    this.pauseBtn = document.createElement('button');
    this.pauseBtn.className = 'icon-btn';
    this.pauseBtn.type = 'button';
    this.pauseBtn.title = 'Pausar / Retomar animação';
    this.pauseBtn.addEventListener('click', () => this.callbacks.onTogglePause());

    const settingsBtn = document.createElement('button');
    settingsBtn.className = 'icon-btn';
    settingsBtn.type = 'button';
    settingsBtn.title = 'Configurações (Alt+Shift+S)';
    settingsBtn.innerHTML = GEAR_ICON;
    settingsBtn.addEventListener('click', () => {
      this.setOpen(false);
      this.callbacks.onOpenSettings('wallpaper');
    });

    const closeBtn = document.createElement('button');
    closeBtn.className = 'icon-btn';
    closeBtn.type = 'button';
    closeBtn.title = 'Fechar (Esc)';
    closeBtn.innerHTML = CLOSE_ICON;
    closeBtn.addEventListener('click', () => this.setOpen(false));

    actions.append(shuffleBtn, this.pauseBtn, settingsBtn, closeBtn);
    header.append(titleWrap, actions);

    // Search + Tabs
    const controls = document.createElement('div');
    controls.className = 'picker-controls';

    this.searchInput = document.createElement('input');
    this.searchInput.className = 'search-input';
    this.searchInput.type = 'search';
    this.searchInput.placeholder = 'Buscar por nome ou tag (aurora, planet, japan, glass)...';
    this.searchInput.addEventListener('input', () => {
      this.searchQuery = this.searchInput.value.trim().toLowerCase();
      this.applyFilter();
    });

    const tabsEl = document.createElement('div');
    tabsEl.className = 'tabs';
    const tabs: Array<[ThemeFilterTab, string]> = [
      ['all', 'All'],
      ['dark', 'Dark'],
      ['light', 'Light'],
      ['minimal', 'Minimal'],
      ['favorites', 'Favorites'],
    ];
    for (const [id, label] of tabs) {
      const btn = document.createElement('button');
      btn.className = 'tab' + (id === 'all' ? ' active' : '');
      btn.type = 'button';
      btn.textContent = label;
      btn.addEventListener('click', () => {
        this.activeTab = id;
        for (const [tid, tb] of this.tabButtons) tb.classList.toggle('active', tid === id);
        this.applyFilter();
      });
      this.tabButtons.set(id, btn);
      tabsEl.appendChild(btn);
    }

    controls.append(this.searchInput, tabsEl);

    // Scrollable categorized theme list
    this.scrollArea = document.createElement('div');
    this.scrollArea.className = 'picker-scroll';

    if (typeof IntersectionObserver !== 'undefined') {
      this.observer = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            const id = (e.target as HTMLElement).dataset.themeId;
            if (!id) continue;
            if (e.isIntersecting) this.visiblePreviews.add(id);
            else this.visiblePreviews.delete(id);
          }
        },
        { root: this.scrollArea, rootMargin: '60px 0px' }
      );
    }

    this.buildSections();

    // Footer
    const footer = document.createElement('div');
    footer.className = 'picker-footer';

    const leftFooter = document.createElement('div');
    leftFooter.style.display = 'flex';
    leftFooter.style.gap = '6px';

    const customBtn = document.createElement('button');
    customBtn.className = 'pill-btn';
    customBtn.type = 'button';
    customBtn.textContent = 'Your Background';
    customBtn.addEventListener('click', () => {
      this.setOpen(false);
      this.callbacks.onOpenSettings('custom');
    });

    const offBtn = document.createElement('button');
    offBtn.className = 'pill-btn';
    offBtn.type = 'button';
    offBtn.textContent = 'Off';
    offBtn.addEventListener('click', () => this.callbacks.onTurnOff());

    leftFooter.append(customBtn, offBtn);

    const cfgBtn = document.createElement('button');
    cfgBtn.className = 'pill-btn primary';
    cfgBtn.type = 'button';
    cfgBtn.textContent = 'Settings';
    cfgBtn.addEventListener('click', () => {
      this.setOpen(false);
      this.callbacks.onOpenSettings('wallpaper');
    });

    footer.append(leftFooter, cfgBtn);
    this.panel.append(header, controls, this.scrollArea, footer);

    // Keyboard navigation inside picker
    this.panel.addEventListener('keydown', this.handleKeydown);

    this.shadow.append(this.fabBtn, this.panel);
    this.updateState(prefs);
  }

  private buildSections(): void {
    const byCat = new Map<ThemeCategoryId, ThemePalette[]>();
    for (const c of THEME_CATEGORIES) byCat.set(c.id, []);
    for (const t of THEMES) {
      const list = byCat.get(t.category) || byCat.get('abstract')!;
      list.push(t);
    }

    for (const cat of THEME_CATEGORIES) {
      const list = byCat.get(cat.id) || [];
      if (!list.length) continue;

      const head = document.createElement('button');
      head.className = 'sec-head';
      head.type = 'button';
      const chev = document.createElement('span');
      chev.textContent = '▾';
      const lbl = document.createElement('span');
      lbl.textContent = cat.label;
      const line = document.createElement('span');
      line.className = 'sec-line';
      const count = document.createElement('span');
      count.className = 'sec-cnt';
      count.textContent = String(list.length);
      head.append(chev, lbl, line, count);

      const grid = document.createElement('div');
      grid.className = 'theme-grid';

      const cards: HTMLButtonElement[] = [];
      for (const theme of list) {
        const card = document.createElement('button');
        card.className = 'choice';
        card.type = 'button';
        card.dataset.themeId = theme.id;

        const canvas = document.createElement('canvas');
        canvas.width = 160;
        canvas.height = 84;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          this.previewCanvases.set(theme.id, { canvas, ctx, theme });
          // Draw initial frame immediately so cards never look blank
          renderSceneFrame(ctx, 160, 84, theme, 1.5, 0.95, null, {
            energy: 0,
            pulse: 0,
            glyphs: 'ascii',
            scale: 'normal',
          });
        }

        const meta = document.createElement('div');
        meta.className = 'choice-meta';
        const nameEl = document.createElement('span');
        nameEl.className = 'choice-name';
        nameEl.textContent = theme.name;
        const kindEl = document.createElement('span');
        kindEl.className = 'choice-kind';
        kindEl.textContent = theme.id === 'custom' ? 'Upload' : theme.light ? 'Light' : 'Dark';
        meta.append(nameEl, kindEl);

        card.append(canvas, meta);
        card.addEventListener('click', () => {
          if (theme.id === 'custom') {
            this.callbacks.onSelectTheme('custom');
            this.setOpen(false);
            this.callbacks.onOpenSettings('custom');
            return;
          }
          this.callbacks.onSelectTheme(theme.id);
        });

        const wrapper = document.createElement('div');
        wrapper.className = 'choice-wrap';
        const favorite = document.createElement('button');
        favorite.className = 'choice-favorite';
        favorite.type = 'button';
        favorite.textContent = '☆';
        favorite.title = 'Adicionar aos favoritos';
        favorite.setAttribute('aria-label', 'Adicionar ' + theme.name + ' aos favoritos');
        favorite.setAttribute('aria-pressed', 'false');
        favorite.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          this.callbacks.onToggleFavorite(theme.id);
        });
        wrapper.append(card, favorite);
        this.observer?.observe(card);
        this.cardMap.set(theme.id, card);
        this.favoriteMap.set(theme.id, favorite);
        cards.push(card);
        grid.appendChild(wrapper);
      }

      head.addEventListener('click', () => {
        if (this.collapsedCats.has(cat.id)) {
          this.collapsedCats.delete(cat.id);
          chev.textContent = '▾';
          grid.classList.remove('collapsed');
        } else {
          this.collapsedCats.add(cat.id);
          chev.textContent = '▸';
          grid.classList.add('collapsed');
        }
      });

      this.sectionEls.set(cat.id, { head, grid, count, cards });
      this.scrollArea.append(head, grid);
    }

    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.id = 'picker-empty';
    empty.textContent = 'Nenhum tema encontrado para essa busca.';
    empty.style.display = 'none';
    this.scrollArea.appendChild(empty);
  }

  private handleKeydown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault();
      this.setOpen(false);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const active = this.shadow.activeElement;
    if (active === this.searchInput && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;

    const visibleCards = [...this.cardMap.values()].filter(
      (c) => c.style.display !== 'none' && !c.parentElement?.classList.contains('collapsed')
    );
    if (!visibleCards.length) return;
    const idx = visibleCards.indexOf(active as HTMLButtonElement);
    e.preventDefault();
    let next = 0;
    if (idx === -1) next = 0;
    else if (e.key === 'ArrowRight') next = (idx + 1) % visibleCards.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + visibleCards.length) % visibleCards.length;
    else if (e.key === 'ArrowDown') next = Math.min(visibleCards.length - 1, idx + 2);
    else if (e.key === 'ArrowUp') next = Math.max(0, idx - 2);
    visibleCards[next]?.focus();
  };

  private applyFilter(): void {
    const q = this.searchQuery;
    let totalVisible = 0;

    for (const [catId, sec] of this.sectionEls) {
      let catVisible = 0;
      for (const card of sec.cards) {
        const id = card.dataset.themeId || '';
        const theme = getTheme(id);
        let match = true;

        if (this.activeTab === 'dark' && theme.light) match = false;
        if (this.activeTab === 'light' && !theme.light) match = false;
        if (this.activeTab === 'minimal' && theme.category !== 'minimal' && theme.category !== 'glass') match = false;
        if (this.activeTab === 'favorites' && !this.prefs.favorites.includes(theme.id)) match = false;

        if (match && q) {
          const hay = `${theme.name} ${theme.id} ${theme.category} ${theme.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) match = false;
        }

        card.style.display = match ? 'flex' : 'none';
        if (card.parentElement) card.parentElement.style.display = match ? 'block' : 'none';
        if (match) catVisible++;
      }

      sec.head.style.display = catVisible > 0 ? 'flex' : 'none';
      sec.grid.style.display = catVisible > 0 ? (this.collapsedCats.has(catId) && !q ? 'none' : 'grid') : 'none';
      sec.count.textContent = String(catVisible);
      totalVisible += catVisible;
    }

    const empty = this.shadow.getElementById('picker-empty');
    if (empty) empty.style.display = totalVisible === 0 ? 'block' : 'none';
  }

  private startPreviewLoop(): void {
    if (this.previewRaf) return;
    this.previewStart = performance.now();
    this.lastPreviewTick = 0;
    const tick = (now: number) => {
      if (!this.openState) {
        this.previewRaf = 0;
        return;
      }
      if (now - this.lastPreviewTick >= 110) {
        this.lastPreviewTick = now;
        const t = 1.5 + (now - this.previewStart) / 1000;
        for (const id of this.visiblePreviews) {
          const entry = this.previewCanvases.get(id);
          if (!entry) continue;
          const card = this.cardMap.get(id);
          if (!card || card.style.display === 'none') continue;
          renderSceneFrame(entry.ctx, 160, 84, entry.theme, t, 0.92, null, {
            energy: 0,
            pulse: 0,
            glyphs: this.prefs.glyphs,
            scale: 'normal',
          });
        }
      }
      this.previewRaf = requestAnimationFrame(tick);
    };
    this.previewRaf = requestAnimationFrame(tick);
  }

  private stopPreviewLoop(): void {
    if (this.previewRaf) {
      cancelAnimationFrame(this.previewRaf);
      this.previewRaf = 0;
    }
  }

  setAgentActive(active: boolean): void {
    this.fabBtn.classList.toggle('ai-active', active);
  }

  isOpen(): boolean {
    return this.openState;
  }

  toggle(): void {
    this.setOpen(!this.openState);
  }

  setOpen(open: boolean): void {
    this.openState = open;
    this.panel.classList.toggle('open', open);
    if (open) {
      this.applyFilter();
      this.startPreviewLoop();
      setTimeout(() => this.searchInput.focus(), 60);
    } else {
      this.stopPreviewLoop();
    }
  }

  updateState(prefs: Preferences): void {
    this.prefs = prefs;
    const activeTheme = prefs.theme === 'off' ? null : getTheme(prefs.theme);
    this.subtitleEl.textContent = activeTheme
      ? `${activeTheme.name} · ${THEMES.length} temas (29 claros, 81 escuros)`
      : `Desativado · ${THEMES.length} temas disponíveis`;

    this.pauseBtn.innerHTML = prefs.paused ? PLAY_ICON : PAUSE_ICON;
    this.pauseBtn.classList.toggle('active', prefs.paused);

    if (this.activeTab === 'favorites') this.applyFilter();

    for (const [id, card] of this.cardMap) {
      card.classList.toggle('selected', id === prefs.theme);
      const favorite = this.favoriteMap.get(id);
      const isFavorite = prefs.favorites.includes(id);
      if (favorite) {
        favorite.textContent = isFavorite ? '★' : '☆';
        favorite.title = isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos';
        favorite.setAttribute('aria-label', (isFavorite ? 'Remover ' : 'Adicionar ') + getTheme(id).name + ' ' + (isFavorite ? 'dos' : 'aos') + ' favoritos');
        favorite.setAttribute('aria-pressed', String(isFavorite));
      }
    }
  }

  destroy(): void {
    this.stopPreviewLoop();
    this.observer?.disconnect();
    this.fabBtn.remove();
    this.panel.remove();
  }
}
