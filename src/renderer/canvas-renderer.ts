import { getTheme } from '../themes/catalog';
import type { CalmBounds, CustomPaletteOverride, Preferences, ThemePalette } from '../types';
import { applyCustomPaletteToScene, renderSceneFrame } from './ascii-engine';

declare global {
  // eslint-disable-next-line no-var
  var __aiAsciiBgMask: string | undefined;
  // eslint-disable-next-line no-var
  var __aiAsciiIsEmptyChat: boolean | undefined;
}

export interface CanvasRendererHooks {
  getCalmBounds: () => CalmBounds | null;
  isEmptyChat: () => boolean;
}

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private prefs: Preferences;
  private customPalette: CustomPaletteOverride | null = null;
  private hooks: CanvasRendererHooks;

  private rafId = 0;
  private running = false;
  private lastFrameTime = 0;
  private elapsedSeconds = 0;
  private width = 0;
  private height = 0;
  private dpr = 1;

  // Reactivity state
  private agentActive = false;
  private energy = 0;
  private pulse = 0; // 1.0 -> 0.0 completion ripple
  private pendingRipple = false;
  private prefersReducedMotion = false;
  private mediaQuery: MediaQueryList | null = null;

  constructor(canvas: HTMLCanvasElement, prefs: Preferences, hooks: CanvasRendererHooks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.prefs = prefs;
    this.hooks = hooks;

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.prefersReducedMotion = this.mediaQuery.matches;
      this.mediaQuery.addEventListener?.('change', this.handleMotionChange);
    }

    document.addEventListener('visibilitychange', this.handleVisibility);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  private handleMotionChange = (e: MediaQueryListEvent): void => {
    this.prefersReducedMotion = e.matches;
  };

  private handleVisibility = (): void => {
    if (!document.hidden && this.pendingRipple) {
      this.pendingRipple = false;
      this.triggerRipple();
    }
    if (!document.hidden && this.running && !this.rafId) {
      this.lastFrameTime = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  setPreferences(prefs: Preferences): void {
    this.prefs = prefs;
    globalThis.__aiAsciiBgMask = prefs.maskMode;
    this.applyCanvasFilters();
    if (prefs.theme === 'off') {
      this.stop();
    } else {
      this.start();
      if (prefs.paused || this.shouldFreeze()) {
        this.renderOnce();
      }
    }
  }

  setCustomPalette(pal: CustomPaletteOverride | null): void {
    this.customPalette = pal;
    if (pal) {
      applyCustomPaletteToScene(pal);
    }
    if (this.prefs.theme === 'custom') {
      this.renderOnce();
    }
  }

  getActiveTheme(): ThemePalette {
    const base = getTheme(this.prefs.theme);
    if (base.id === 'custom' && this.customPalette && this.prefs.customAutoPalette) {
      return {
        ...base,
        light: this.customPalette.light,
        sky: this.customPalette.sky,
        floor: this.customPalette.floor,
        beam: this.customPalette.beam,
        chrome: this.customPalette.chrome,
        panel: this.customPalette.panel,
        card: this.customPalette.card,
        fg: this.customPalette.fg,
        muted: this.customPalette.muted,
        border: this.customPalette.border,
        accent: this.customPalette.accent,
        ink: this.customPalette.ink,
        glyph: this.customPalette.glyph,
      };
    }
    return base;
  }

  setAgentActive(active: boolean): void {
    const wasActive = this.agentActive;
    this.agentActive = active;
    if (wasActive && !active && this.prefs.reactToAI && this.prefs.completionRipple) {
      if (document.hidden) {
        this.pendingRipple = true;
      } else {
        this.triggerRipple();
      }
    }
  }

  triggerRipple(): void {
    this.pulse = 1.0;
    if (this.prefs.paused && this.prefs.theme !== 'off') {
      this.renderOnce();
    }
  }

  private applyCanvasFilters(): void {
    const b = this.prefs.brightness;
    const c = this.prefs.contrast;
    const s = this.prefs.saturation;
    const parts: string[] = [];
    if (Math.abs(b - 1) > 0.01) parts.push(`brightness(${b.toFixed(2)})`);
    if (Math.abs(c - 1) > 0.01) parts.push(`contrast(${c.toFixed(2)})`);
    if (Math.abs(s - 1) > 0.01) parts.push(`saturate(${s.toFixed(2)})`);
    this.canvas.style.filter = parts.length ? parts.join(' ') : '';
    this.canvas.style.opacity = String(this.prefs.opacity);
  }

  resize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const maxDpr = this.prefs.economyMode ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.dpr = maxDpr;
    this.canvas.width = Math.max(1, Math.floor(w * maxDpr));
    this.canvas.height = Math.max(1, Math.floor(h * maxDpr));
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    if (this.ctx) {
      this.ctx.setTransform(maxDpr, 0, 0, maxDpr, 0, 0);
    }
    this.applyCanvasFilters();
    if (this.prefs.theme !== 'off') {
      this.renderOnce();
    }
  };

  private shouldFreeze(): boolean {
    return this.prefs.respectReducedMotion && this.prefersReducedMotion;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastFrameTime = performance.now();
    this.renderOnce();
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  renderOnce(): void {
    if (!this.ctx || this.width <= 0 || this.height <= 0) return;
    if (this.prefs.theme === 'off') return;

    const theme = this.getActiveTheme();
    globalThis.__aiAsciiBgMask = this.prefs.maskMode;
    globalThis.__aiAsciiIsEmptyChat = this.hooks.isEmptyChat();

    const scale = this.prefs.economyMode && this.prefs.density === 'fine'
      ? 'normal'
      : this.prefs.density;

    const calm = this.prefs.maskMode === 'off' ? null : this.hooks.getCalmBounds();

    renderSceneFrame(this.ctx, this.width, this.height, theme, this.elapsedSeconds, this.prefs.intensity, calm, {
      energy: this.energy,
      pulse: this.pulse,
      glyphs: this.prefs.glyphs,
      scale,
    });
  }

  private tick = (now: number): void => {
    if (!this.running) {
      this.rafId = 0;
      return;
    }

    if (document.hidden) {
      this.rafId = 0;
      return;
    }

    const isFocused = typeof document.hasFocus === 'function' ? document.hasFocus() : true;
    const baseFps = this.prefs.economyMode ? Math.min(20, this.prefs.targetFps) : this.prefs.targetFps;
    const effectiveFps = this.prefs.backgroundThrottle && !isFocused ? Math.min(10, baseFps) : baseFps;
    const interval = 1000 / Math.max(5, effectiveFps);

    const deltaMs = now - this.lastFrameTime;
    if (deltaMs < interval) {
      this.rafId = requestAnimationFrame(this.tick);
      return;
    }

    const dt = Math.min(0.12, deltaMs / 1000);
    this.lastFrameTime = now - (deltaMs % interval);

    // Smooth energy & completion ripple
    const targetEnergy = this.prefs.reactToAI && this.agentActive
      ? Math.min(1.5, 0.75 * this.prefs.reactionIntensity)
      : 0;
    this.energy += (targetEnergy - this.energy) * Math.min(1, dt * 4.2);
    if (this.energy < 0.005 && targetEnergy === 0) this.energy = 0;

    if (this.pulse > 0) {
      this.pulse = Math.max(0, this.pulse - dt * 0.78);
    }

    const frozen = this.prefs.paused || this.shouldFreeze();
    if (!frozen) {
      const boost = 1 + this.energy * 0.42;
      this.elapsedSeconds += dt * this.prefs.speed * boost;
    }

    // Picture mode hides the ASCII canvas directly via overlay, skip heavy drawing
    const skipAscii = this.prefs.theme === 'custom' && this.prefs.customMode === 'picture';
    if (!skipAscii && (!frozen || this.pulse > 0 || this.energy > 0.01)) {
      this.renderOnce();
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  destroy(): void {
    this.stop();
    document.removeEventListener('visibilitychange', this.handleVisibility);
    window.removeEventListener('resize', this.resize);
    this.mediaQuery?.removeEventListener?.('change', this.handleMotionChange);
  }
}
