import type { CustomPaletteOverride, Preferences, StoredCustomMedia, ThemePalette } from '../types';
import type { PlatformAdapter } from './adapters/types';

export class WallpaperOverlay {
  private host: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private pictureImg: HTMLImageElement;
  private pictureVideo: HTMLVideoElement;
  private dimLayer: HTMLDivElement;
  private styleEl: HTMLStyleElement;
  private adapter: PlatformAdapter;

  constructor(adapter: PlatformAdapter) {
    this.adapter = adapter;

    this.host = document.createElement('div');
    this.host.id = 'ai-ascii-wallpapers-bg-root';
    this.host.setAttribute('aria-hidden', 'true');
    Object.assign(this.host.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      zIndex: '0',
      pointerEvents: 'none',
      overflow: 'hidden',
      display: 'none',
    });

    this.canvas = document.createElement('canvas');
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      display: 'block',
      pointerEvents: 'none',
    });

    this.pictureImg = document.createElement('img');
    Object.assign(this.pictureImg.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      display: 'none',
      pointerEvents: 'none',
    });

    this.pictureVideo = document.createElement('video');
    this.pictureVideo.muted = true;
    this.pictureVideo.loop = true;
    this.pictureVideo.playsInline = true;
    this.pictureVideo.autoplay = true;
    Object.assign(this.pictureVideo.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      display: 'none',
      pointerEvents: 'none',
    });

    this.dimLayer = document.createElement('div');
    Object.assign(this.dimLayer.style, {
      position: 'absolute',
      inset: '0',
      backgroundColor: '#000',
      opacity: '0.35',
      display: 'none',
      pointerEvents: 'none',
    });

    this.host.append(this.canvas, this.pictureImg, this.pictureVideo, this.dimLayer);
    document.body.prepend(this.host);

    this.styleEl = document.createElement('style');
    this.styleEl.id = 'ai-ascii-wallpapers-theme-style';
    document.head.appendChild(this.styleEl);
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  updatePictureMedia(media: StoredCustomMedia | null, objectUrl: string | null): void {
    if (!media || !objectUrl) {
      this.pictureImg.removeAttribute('src');
      this.pictureImg.style.display = 'none';
      this.pictureVideo.pause();
      this.pictureVideo.removeAttribute('src');
      this.pictureVideo.load();
      this.pictureVideo.style.display = 'none';
      return;
    }

    if (media.kind === 'video') {
      this.pictureImg.style.display = 'none';
      this.pictureVideo.src = objectUrl;
      this.pictureVideo.play().catch(() => {});
    } else {
      this.pictureVideo.pause();
      this.pictureVideo.style.display = 'none';
      this.pictureImg.src = objectUrl;
    }
  }

  apply(
    prefs: Preferences,
    theme: ThemePalette,
    media: StoredCustomMedia | null,
    _customPalette: CustomPaletteOverride | null
  ): void {
    if (prefs.theme === 'off') {
      this.host.style.display = 'none';
      this.styleEl.textContent = '';
      this.pictureVideo.pause();
      return;
    }

    this.host.style.display = 'block';

    const isPictureMode = prefs.theme === 'custom' && prefs.customMode === 'picture' && !!media;
    if (isPictureMode) {
      this.canvas.style.display = 'none';
      this.dimLayer.style.display = 'block';
      this.dimLayer.style.opacity = String(prefs.customDim);

      const filterParts: string[] = [];
      if (Math.abs(prefs.brightness - 1) > 0.01) filterParts.push(`brightness(${prefs.brightness.toFixed(2)})`);
      if (Math.abs(prefs.contrast - 1) > 0.01) filterParts.push(`contrast(${prefs.contrast.toFixed(2)})`);
      if (Math.abs(prefs.saturation - 1) > 0.01) filterParts.push(`saturate(${prefs.saturation.toFixed(2)})`);
      const filterStr = filterParts.join(' ');

      if (media?.kind === 'video') {
        this.pictureImg.style.display = 'none';
        this.pictureVideo.style.display = 'block';
        this.pictureVideo.style.opacity = String(prefs.opacity);
        this.pictureVideo.style.filter = filterStr;
        if (prefs.paused) this.pictureVideo.pause();
        else this.pictureVideo.play().catch(() => {});
      } else {
        this.pictureVideo.pause();
        this.pictureVideo.style.display = 'none';
        this.pictureImg.style.display = 'block';
        this.pictureImg.style.opacity = String(prefs.opacity);
        this.pictureImg.style.filter = filterStr;
      }
    } else {
      this.canvas.style.display = 'block';
      this.pictureImg.style.display = 'none';
      this.pictureVideo.pause();
      this.pictureVideo.style.display = 'none';
      this.dimLayer.style.display = 'none';
    }

    // Inject platform-specific CSS ensuring main app sits above overlay
    const baseStacking = `
      body > *:not(#ai-ascii-wallpapers-bg-root):not(#ai-ascii-wallpapers-ui-root) {
        position: relative;
        z-index: 1;
      }
    `;
    this.styleEl.textContent = baseStacking + '\n' + this.adapter.buildThemeAppCSS(theme, prefs);
  }

  destroy(): void {
    this.pictureVideo.pause();
    this.host.remove();
    this.styleEl.remove();
  }
}
