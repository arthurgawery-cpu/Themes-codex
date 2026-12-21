import { isSupportedMediaFile } from '../renderer/media-processor';
import { getTheme, THEMES } from '../themes/catalog';
import type {
  ChatWidthMode,
  CustomMediaMode,
  DialSortOrder,
  GlyphStyle,
  GridDensity,
  Preferences,
  StoredCustomMedia,
} from '../types';

export interface SettingsCallbacks {
  onUpdatePrefs: (patch: Partial<Preferences>) => void;
  onUploadMedia: (file: File) => Promise<void>;
  onClearMedia: () => Promise<void>;
  onOpenPicker: () => void;
  onTogglePause: () => void;
  onTurnOff: () => void;
  onCheckUpdates: () => Promise<string>;
}

interface SettingRowSpec {
  page: string;
  label: string;
  desc: string;
  keywords: string;
  render: (container: HTMLElement) => void;
}

const PAGES = [
  { id: 'wallpaper', label: 'Wallpaper' },
  { id: 'custom', label: 'Your Background' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'conversations', label: 'Conversations' },
  { id: 'activity', label: 'Activity' },
  { id: 'performance', label: 'Performance' },
  { id: 'updates', label: 'Updates' },
];

const CLOSE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

export class SettingsModalUI {
  private shadow: ShadowRoot;
  private prefs: Preferences;
  private media: StoredCustomMedia | null = null;
  private callbacks: SettingsCallbacks;

  private backdrop: HTMLDivElement;
  private bodyEl: HTMLDivElement;
  private headingEl: HTMLHeadingElement;
  private searchInput: HTMLInputElement;
  private navButtons = new Map<string, HTMLButtonElement>();
  private openState = false;
  private activePage = 'wallpaper';
  private searchQuery = '';
  private updateStatus = '';

  constructor(shadow: ShadowRoot, prefs: Preferences, callbacks: SettingsCallbacks) {
    this.shadow = shadow;
    this.prefs = prefs;
    this.callbacks = callbacks;

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.setOpen(false);
    });

    const modal = document.createElement('div');
    modal.className = 'settings-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', 'Configurações do AI ASCII Wallpapers');

    const nav = document.createElement('aside');
    nav.className = 'settings-nav';

    const brand = document.createElement('div');
    brand.className = 'settings-brand';
    brand.innerHTML = `AI ASCII Wallpapers<small>Configurações · Alt+Shift+S</small>`;

    this.searchInput = document.createElement('input');
    this.searchInput.className = 'search-input';
    this.searchInput.type = 'search';
    this.searchInput.placeholder = 'Pesquisar configuração...';
    this.searchInput.addEventListener('input', () => {
      this.searchQuery = this.searchInput.value.trim().toLowerCase();
      this.renderBody();
    });

    const navList = document.createElement('div');
    navList.className = 'nav-list';
    for (const page of PAGES) {
      const btn = document.createElement('button');
      btn.className = 'nav-item' + (page.id === this.activePage ? ' active' : '');
      btn.type = 'button';
      btn.textContent = page.label;
      btn.addEventListener('click', () => {
        this.activePage = page.id;
        this.searchQuery = '';
        this.searchInput.value = '';
        this.syncNav();
        this.renderBody();
      });
      this.navButtons.set(page.id, btn);
      navList.appendChild(btn);
    }

    nav.append(brand, this.searchInput, navList);

    const main = document.createElement('section');
    main.className = 'settings-main';

    const head = document.createElement('div');
    head.className = 'settings-head';
    this.headingEl = document.createElement('h2');
    this.headingEl.textContent = 'Wallpaper';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'icon-btn';
    closeBtn.type = 'button';
    closeBtn.title = 'Fechar (Esc)';
    closeBtn.innerHTML = CLOSE_ICON;
    closeBtn.addEventListener('click', () => this.setOpen(false));
    head.append(this.headingEl, closeBtn);

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'settings-body';

    main.append(head, this.bodyEl);
    modal.append(nav, main);
    this.backdrop.appendChild(modal);

    this.backdrop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.setOpen(false);
      }
    });

    this.shadow.appendChild(this.backdrop);
  }

  private syncNav(): void {
    for (const [id, btn] of this.navButtons) {
      btn.classList.toggle('active', id === this.activePage && !this.searchQuery);
    }
    const pageObj = PAGES.find((p) => p.id === this.activePage);
    this.headingEl.textContent = this.searchQuery
      ? `Resultados para "${this.searchQuery}"`
      : pageObj?.label || 'Configurações';
  }

  private makeRangeRow(
    page: string,
    label: string,
    desc: string,
    keywords: string,
    value: number,
    min: number,
    max: number,
    step: number,
    format: (v: number) => string,
    onChange: (v: number) => void
  ): SettingRowSpec {
    return {
      page,
      label,
      desc,
      keywords,
      render: (c) => {
        const input = document.createElement('input');
        input.type = 'range';
        input.min = String(min);
        input.max = String(max);
        input.step = String(step);
        input.value = String(value);
        const val = document.createElement('span');
        val.className = 'range-val';
        val.textContent = format(value);
        input.addEventListener('input', () => {
          const num = Number(input.value);
          val.textContent = format(num);
          onChange(num);
        });
        c.append(input, val);
      },
    };
  }

  private makeToggleRow(
    page: string,
    label: string,
    desc: string,
    keywords: string,
    checked: boolean,
    onChange: (v: boolean) => void
  ): SettingRowSpec {
    return {
      page,
      label,
      desc,
      keywords,
      render: (c) => {
        const lbl = document.createElement('label');
        lbl.className = 'switch';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = checked;
        input.addEventListener('change', () => onChange(input.checked));
        const slider = document.createElement('span');
        slider.className = 'slider';
        lbl.append(input, slider);
        c.appendChild(lbl);
      },
    };
  }

  private makeSelectRow<T extends string>(
    page: string,
    label: string,
    desc: string,
    keywords: string,
    value: T,
    options: Array<[T, string]>,
    onChange: (v: T) => void
  ): SettingRowSpec {
    return {
      page,
      label,
      desc,
      keywords,
      render: (c) => {
        const sel = document.createElement('select');
        for (const [val, text] of options) {
          const opt = document.createElement('option');
          opt.value = val;
          opt.textContent = text;
          opt.selected = val === value;
          sel.appendChild(opt);
        }
        sel.addEventListener('change', () => onChange(sel.value as T));
        c.appendChild(sel);
      },
    };
  }

  private buildRows(): SettingRowSpec[] {
    const p = this.prefs;
    const upd = (patch: Partial<Preferences>) => this.callbacks.onUpdatePrefs(patch);
    const activeTheme = p.theme === 'off' ? 'Desativado' : getTheme(p.theme).name;

    return [
      // Wallpaper page
      {
        page: 'wallpaper',
        label: `Tema atual: ${activeTheme}`,
        desc: `${THEMES.length} temas disponíveis (29 claros e 81 escuros).`,
        keywords: 'tema atual pause off picker seletor',
        render: (c) => {
          const openBtn = document.createElement('button');
          openBtn.className = 'pill-btn primary';
          openBtn.type = 'button';
          openBtn.textContent = 'Trocar';
          openBtn.addEventListener('click', () => {
            this.setOpen(false);
            this.callbacks.onOpenPicker();
          });
          const pauseBtn = document.createElement('button');
          pauseBtn.className = 'pill-btn';
          pauseBtn.type = 'button';
          pauseBtn.textContent = p.paused ? 'Retomar' : 'Pause';
          pauseBtn.addEventListener('click', () => this.callbacks.onTogglePause());
          const offBtn = document.createElement('button');
          offBtn.className = 'pill-btn';
          offBtn.type = 'button';
          offBtn.textContent = 'Off';
          offBtn.addEventListener('click', () => this.callbacks.onTurnOff());
          c.append(openBtn, pauseBtn, offBtn);
        },
      },
      this.makeSelectRow<GlyphStyle>(
        'wallpaper',
        'Estilo de caracteres',
        'Escolha o conjunto de símbolos usado para desenhar os cenários.',
        'ascii braille blocks katakana estilo caracteres glyph',
        p.glyphs,
        [
          ['ascii', 'ASCII'],
          ['braille', 'Braille'],
          ['blocks', 'Blocks'],
          ['katakana', 'Katakana'],
        ],
        (glyphs) => upd({ glyphs })
      ),
      this.makeSelectRow<GridDensity>(
        'wallpaper',
        'Densidade da grade',
        'Fine exibe mais detalhes; Chunky reduz o uso de CPU.',
        'densidade fine normal chunky grade resolução',
        p.density,
        [
          ['fine', 'Fine'],
          ['normal', 'Normal'],
          ['chunky', 'Chunky'],
        ],
        (density) => upd({ density })
      ),
      this.makeRangeRow('wallpaper', 'Intensidade', 'Força visual das camadas de caracteres.', 'intensidade strength', p.intensity, 0.1, 1.5, 0.05, (v) => `${Math.round(v * 100)}%`, (intensity) => upd({ intensity })),
      this.makeRangeRow('wallpaper', 'Velocidade', 'Velocidade global das animações.', 'velocidade speed', p.speed, 0.1, 2.5, 0.1, (v) => `${v.toFixed(1)}x`, (speed) => upd({ speed })),
      this.makeRangeRow('wallpaper', 'Brilho', 'Ajusta o brilho geral do wallpaper.', 'brilho brightness', p.brightness, 0.4, 1.6, 0.05, (v) => `${Math.round(v * 100)}%`, (brightness) => upd({ brightness })),
      this.makeRangeRow('wallpaper', 'Contraste', 'Ajusta o contraste dos caracteres.', 'contraste contrast', p.contrast, 0.5, 1.8, 0.05, (v) => `${Math.round(v * 100)}%`, (contrast) => upd({ contrast })),
      this.makeRangeRow('wallpaper', 'Saturação', 'Intensidade das cores do cenário.', 'saturação saturation cor', p.saturation, 0, 2.0, 0.05, (v) => `${Math.round(v * 100)}%`, (saturation) => upd({ saturation })),
      this.makeRangeRow('wallpaper', 'Opacidade', 'Transparência geral da camada de fundo.', 'opacidade opacity', p.opacity, 0.1, 1.0, 0.05, (v) => `${Math.round(v * 100)}%`, (opacity) => upd({ opacity })),
      this.makeSelectRow(
        'wallpaper',
        'Máscara de leitura',
        'Suaviza o wallpaper atrás da coluna de conversa para máxima legibilidade.',
        'mascara leitura legibilidade chat',
        p.maskMode,
        [
          ['chat', 'Ativa atrás do chat'],
          ['off', 'Desativada (tela cheia)'],
        ],
        (maskMode) => upd({ maskMode })
      ),

      // Your Background page
      this.makeSelectRow<CustomMediaMode>(
        'custom',
        'Modo de exibição',
        'ASCII Mode converte a mídia em caracteres coloridos. Picture Mode exibe a mídia original.',
        'ascii picture modo imagem video background',
        p.customMode,
        [
          ['ascii', 'ASCII Mode'],
          ['picture', 'Picture Mode'],
        ],
        (customMode) => upd({ customMode, theme: this.media ? 'custom' : p.theme })
      ),
      this.makeRangeRow('custom', 'Escurecimento (Picture Mode)', 'Camada escura sobre imagem ou vídeo para preservar a leitura.', 'escurecimento dim picture', p.customDim, 0, 0.85, 0.05, (v) => `${Math.round(v * 100)}%`, (customDim) => upd({ customDim })),
      this.makeRangeRow('custom', 'Contraste ASCII (Upload)', 'Ajusta o contraste na conversão de imagens e vídeos para ASCII.', 'contraste ascii upload', p.customContrast, 0.5, 2.0, 0.05, (v) => `${v.toFixed(2)}x`, (customContrast) => upd({ customContrast })),
      this.makeToggleRow('custom', 'Extração automática de paleta', 'Adapta automaticamente as cores da interface às cores da mídia enviada.', 'paleta cores automatica extrair', p.customAutoPalette, (customAutoPalette) => upd({ customAutoPalette })),

      // Appearance page
      this.makeToggleRow('appearance', 'Theme app', 'Aplica as cores do wallpaper na sidebar, cabeçalho, menus e compositor.', 'theme app cores interface wallpaper only', p.themeApp, (themeApp) => upd({ themeApp })),
      this.makeRangeRow('appearance', 'Transparência dos painéis', 'Controla o quanto do wallpaper aparece atrás da interface.', 'transparencia glass blur painel', p.transparency, 0.2, 0.98, 0.02, (v) => `${Math.round(v * 100)}%`, (transparency) => upd({ transparency })),
      this.makeSelectRow<ChatWidthMode>(
        'appearance',
        'Largura do conteúdo',
        'Ajusta a largura máxima da coluna de mensagens.',
        'largura chat width normal wide full',
        p.chatWidth,
        [
          ['normal', 'Normal'],
          ['wide', 'Wide'],
          ['full', 'Full'],
        ],
        (chatWidth) => upd({ chatWidth })
      ),
      this.makeRangeRow('appearance', 'Tamanho do texto', 'Escala o texto das mensagens quando suportado pela plataforma.', 'tamanho texto fonte scale', p.textScale, 0.85, 1.25, 0.05, (v) => `${Math.round(v * 100)}%`, (textScale) => upd({ textScale })),

      // Conversations (Dial) page
      this.makeToggleRow('conversations', 'Ativar Conversation Dial', 'Quando a sidebar estiver fechada, passe o cursor na borda esquerda para navegar entre conversas visíveis.', 'conversation dial conversas sidebar', p.dialEnabled, (dialEnabled) => upd({ dialEnabled })),
      this.makeSelectRow<DialSortOrder>(
        'conversations',
        'Ordenação do Dial',
        'Define a ordem das conversas exibidas no seletor lateral.',
        'ordenacao recent oldest a-z dial',
        p.dialSort,
        [
          ['recent', 'Recent'],
          ['oldest', 'Oldest'],
          ['alpha', 'A–Z'],
        ],
        (dialSort) => upd({ dialSort })
      ),
      this.makeToggleRow('conversations', 'Animações do Dial', 'Ativa transições suaves ao abrir e destacar conversas.', 'animacoes dial suave', p.dialAnimations, (dialAnimations) => upd({ dialAnimations })),
      this.makeRangeRow('conversations', 'Largura da área de detecção', 'Faixa sensível ao cursor na lateral esquerda.', 'borda largura edge dial', p.dialEdgeWidth, 10, 36, 2, (v) => `${v}px`, (dialEdgeWidth) => upd({ dialEdgeWidth })),

      // Activity (AI Reactivity) page
      this.makeToggleRow('activity', 'React to AI', 'Acelera e ilumina o cenário enquanto ChatGPT ou Claude estiverem gerando uma resposta.', 'react ai reatividade gerando agent', p.reactToAI, (reactToAI) => upd({ reactToAI })),
      this.makeRangeRow('activity', 'Intensidade das reações', 'Controla o quanto a animação acelera e brilha durante a geração.', 'intensidade reacao ai', p.reactionIntensity, 0.2, 2.0, 0.1, (v) => `${v.toFixed(1)}x`, (reactionIntensity) => upd({ reactionIntensity })),
      this.makeToggleRow('activity', 'Efeito de conclusão (Ripple)', 'Executa uma onda visual ao finalizar uma resposta.', 'ripple conclusao onda fim', p.completionRipple, (completionRipple) => upd({ completionRipple })),

      // Performance page
      this.makeRangeRow('performance', 'Limite de FPS', '30 FPS oferece fluidez equilibrada com baixo consumo de CPU.', 'fps quadros performance cpu', p.targetFps, 15, 60, 5, (v) => `${v} fps`, (targetFps) => upd({ targetFps })),
      this.makeToggleRow('performance', 'Reduzir em segundo plano', 'Diminui automaticamente para 10 FPS quando a aba/janela não está em foco.', 'background segundo plano cpu throttle', p.backgroundThrottle, (backgroundThrottle) => upd({ backgroundThrottle })),
      this.makeToggleRow('performance', 'Modo economia', 'Reduz resolução interna e densidade Fine para economizar bateria.', 'economia bateria leve cpu', p.economyMode, (economyMode) => upd({ economyMode })),
      this.makeToggleRow('performance', 'Respeitar Reduced Motion', 'Pausa animações automaticamente se o sistema solicitar menos movimento.', 'reduced motion acessibilidade', p.respectReducedMotion, (respectReducedMotion) => upd({ respectReducedMotion })),

      // Updates page
      {
        page: 'updates',
        label: 'AI ASCII Wallpapers v1.0.0',
        desc: 'Extensão Manifest V3 local e privada para ChatGPT e Claude. Nenhum dado de conversa é enviado para servidores externos.',
        keywords: 'versao update atualizacao info sobre',
        render: (c) => {
          const btn = document.createElement('button');
          btn.className = 'pill-btn primary';
          btn.type = 'button';
          btn.textContent = 'Verificar';
          btn.addEventListener('click', async () => {
            btn.disabled = true;
            btn.textContent = 'Verificando...';
            this.updateStatus = await this.callbacks.onCheckUpdates();
            this.renderBody();
          });
          c.appendChild(btn);
        },
      },
    ];
  }

  private renderCustomDropzone(): HTMLElement {
    const wrap = document.createElement('div');
    wrap.style.display = 'flex';
    wrap.style.flexDirection = 'column';
    wrap.style.gap = '10px';

    const drop = document.createElement('div');
    drop.className = 'dropzone';
    drop.innerHTML = `<strong>Importar imagem ou vídeo local</strong><span>PNG, JPEG, WebP, GIF, MP4 ou WebM · Armazenado localmente em IndexedDB</span>`;

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm';
    fileInput.style.display = 'none';

    const handleFile = async (file: File | undefined) => {
      if (!file) return;
      if (!isSupportedMediaFile(file)) {
        alert('Formato não suportado. Use PNG, JPEG, WebP, GIF, MP4 ou WebM.');
        return;
      }
      await this.callbacks.onUploadMedia(file);
    };

    drop.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      void handleFile(fileInput.files?.[0]);
      fileInput.value = '';
    });
    drop.addEventListener('dragover', (e) => {
      e.preventDefault();
      drop.classList.add('dragover');
    });
    drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
    drop.addEventListener('drop', (e) => {
      e.preventDefault();
      drop.classList.remove('dragover');
      void handleFile(e.dataTransfer?.files?.[0]);
    });

    wrap.append(drop, fileInput);

    if (this.media) {
      const info = document.createElement('div');
      info.className = 'setting-row';
      const meta = document.createElement('div');
      meta.className = 'setting-info';
      const sizeMb = (this.media.size / (1024 * 1024)).toFixed(2);
      meta.innerHTML = `<span class="setting-label">${escapeHtml(this.media.name)}</span><span class="setting-desc">${this.media.kind.toUpperCase()} · ${sizeMb} MB · Salvo em IndexedDB</span>`;

      if (this.media.palette?.colors?.length) {
        const sw = document.createElement('div');
        sw.className = 'swatch-row';
        for (const color of this.media.palette.colors) {
          const dot = document.createElement('span');
          dot.className = 'swatch';
          dot.style.background = color;
          dot.title = color;
          sw.appendChild(dot);
        }
        meta.appendChild(sw);
      }

      const actions = document.createElement('div');
      actions.className = 'setting-control';
      const useBtn = document.createElement('button');
      useBtn.className = 'pill-btn primary';
      useBtn.type = 'button';
      useBtn.textContent = this.prefs.theme === 'custom' ? 'Ativo' : 'Usar';
      useBtn.addEventListener('click', () => this.callbacks.onUpdatePrefs({ theme: 'custom' }));

      const rmBtn = document.createElement('button');
      rmBtn.className = 'pill-btn';
      rmBtn.type = 'button';
      rmBtn.textContent = 'Remover';
      rmBtn.addEventListener('click', async () => {
        await this.callbacks.onClearMedia();
      });

      actions.append(useBtn, rmBtn);
      info.append(meta, actions);
      wrap.appendChild(info);
    }

    return wrap;
  }

  private renderBody(): void {
    this.syncNav();
    this.bodyEl.innerHTML = '';

    if (!this.searchQuery && this.activePage === 'custom') {
      this.bodyEl.appendChild(this.renderCustomDropzone());
    }

    const q = this.searchQuery;
    const rows = this.buildRows().filter((r) => {
      if (q) {
        const hay = `${r.label} ${r.desc} ${r.keywords} ${r.page}`.toLowerCase();
        return hay.includes(q);
      }
      return r.page === this.activePage;
    });

    if (!rows.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'Nenhuma configuração encontrada.';
      this.bodyEl.appendChild(empty);
      return;
    }

    for (const spec of rows) {
      const row = document.createElement('div');
      row.className = 'setting-row';
      const info = document.createElement('div');
      info.className = 'setting-info';
      const label = document.createElement('div');
      label.className = 'setting-label';
      label.textContent = spec.label;
      const desc = document.createElement('div');
      desc.className = 'setting-desc';
      desc.textContent = spec.desc;
      info.append(label, desc);

      const ctrl = document.createElement('div');
      ctrl.className = 'setting-control';
      spec.render(ctrl);
      row.append(info, ctrl);
      this.bodyEl.appendChild(row);
    }

    if (!q && this.activePage === 'updates' && this.updateStatus) {
      const status = document.createElement('div');
      status.className = 'setting-row';
      status.innerHTML = `<div class="setting-info"><span class="setting-label">Status</span><span class="setting-desc">${escapeHtml(this.updateStatus)}</span></div>`;
      this.bodyEl.appendChild(status);
    }

    if (!q && this.activePage === 'updates') {
      const credits = document.createElement('div');
      credits.className = 'setting-row';
      credits.innerHTML = `<div class="setting-info"><span class="setting-label">Créditos & Licença MIT</span><span class="setting-desc">Baseado funcionalmente em antigravity-ascii-wallpapers (Copyright © 2026 Mix4o445). Contribuições originais de NoelDeinhammer.</span></div><span class="badge">MIT</span>`;
      this.bodyEl.appendChild(credits);
    }
  }

  isOpen(): boolean {
    return this.openState;
  }

  setOpen(open: boolean, page?: string): void {
    if (page && PAGES.some((p) => p.id === page)) {
      this.activePage = page;
      this.searchQuery = '';
      this.searchInput.value = '';
    }
    this.openState = open;
    this.backdrop.classList.toggle('open', open);
    if (open) {
      this.renderBody();
      setTimeout(() => this.searchInput.focus(), 60);
    }
  }

  updateState(prefs: Preferences, media: StoredCustomMedia | null): void {
    this.prefs = prefs;
    this.media = media;
    if (this.openState) {
      this.renderBody();
    }
  }

  destroy(): void {
    this.backdrop.remove();
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}
