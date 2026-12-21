import type { AsciiSampleBuffer, CustomPaletteOverride, StoredCustomMedia } from '../types';

declare global {
  // eslint-disable-next-line no-var
  var __aiAsciiCustomSample: ((cols: number, rows: number, cellAspect: number) => AsciiSampleBuffer | null) | undefined;
}

const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm'];

export function isSupportedMediaFile(file: File): 'image' | 'video' | null {
  const mime = (file.type || '').toLowerCase();
  if (ACCEPTED_IMAGE_TYPES.includes(mime)) return 'image';
  if (ACCEPTED_VIDEO_TYPES.includes(mime)) return 'video';
  const name = file.name.toLowerCase();
  if (/\.(png|jpe?g|webp|gif)$/.test(name)) return 'image';
  if (/\.(mp4|webm)$/.test(name)) return 'video';
  return null;
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

export function extractPaletteFromCanvas(canvas: HTMLCanvasElement): CustomPaletteOverride {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = 64;
  const h = 40;
  const sample = document.createElement('canvas');
  sample.width = w;
  sample.height = h;
  const sctx = sample.getContext('2d', { willReadFrequently: true });
  if (!ctx || !sctx) {
    return buildFallbackPalette();
  }
  sctx.drawImage(canvas, 0, 0, w, h);
  const data = sctx.getImageData(0, 0, w, h).data;

  // Bucket quantization (fast, deterministic, zero network)
  const buckets = new Map<number, { r: number; g: number; b: number; count: number; sat: number }>();
  let totalLum = 0;
  let totalCount = 0;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 120) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    totalLum += luminance(r, g, b);
    totalCount++;
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    const existing = buckets.get(key);
    if (existing) {
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.sat += sat;
      existing.count++;
    } else {
      buckets.set(key, { r, g, b, sat, count: 1 });
    }
  }

  const sorted = [...buckets.values()]
    .map((b) => ({
      r: b.r / b.count,
      g: b.g / b.count,
      b: b.b / b.count,
      sat: b.sat / b.count,
      count: b.count,
      lum: luminance(b.r / b.count, b.g / b.count, b.b / b.count),
    }))
    .sort((a, b) => b.count - a.count);

  if (!sorted.length) return buildFallbackPalette();

  // Sort 6 representative colors by luminance for ASCII palette ramp
  const top = sorted.slice(0, Math.min(10, sorted.length));
  const rampSource = [...top].sort((a, b) => a.lum - b.lum);
  const colors: string[] = [];
  for (let i = 0; i < 6; i++) {
    const idx = Math.min(rampSource.length - 1, Math.floor((i / 5) * (rampSource.length - 1)));
    const p = rampSource[idx];
    colors.push(rgbToHex(p.r, p.g, p.b));
  }

  // Pick most vibrant color for accent
  const accentObj = [...top].sort((a, b) => b.sat * Math.sqrt(b.count) - a.sat * Math.sqrt(a.count))[0] || sorted[0];
  const rawAccent = rgbToHex(accentObj.r, accentObj.g, accentObj.b);

  const avgLum = totalCount ? totalLum / totalCount : 0.25;
  const isLight = avgLum > 0.62;
  const dom = rgbToHex(sorted[0].r, sorted[0].g, sorted[0].b);

  if (isLight) {
    const sky = mixHex(dom, '#f4f7fb', 0.55);
    const floor = mixHex(dom, '#e8eef5', 0.65);
    const panel = mixHex(dom, '#ffffff', 0.88);
    const card = mixHex(dom, '#f5f8fc', 0.82);
    const border = mixHex(dom, '#94a3b8', 0.45);
    return {
      light: true,
      sky,
      floor,
      beam: rawAccent,
      chrome: mixHex(dom, '#f0f4f8', 0.7),
      panel,
      card,
      fg: '#1a202c',
      muted: '#4a5568',
      border,
      accent: mixHex(rawAccent, '#1e293b', 0.22),
      ink: '#ffffff',
      glyph: mixHex(dom, '#475569', 0.35),
      colors,
    };
  }

  const sky = mixHex(dom, '#060910', 0.65);
  const floor = mixHex(dom, '#03050a', 0.75);
  const panel = mixHex(dom, '#0a0f18', 0.8);
  const card = mixHex(dom, '#131b29', 0.72);
  const border = mixHex(rawAccent, '#334155', 0.58);
  return {
    light: false,
    sky,
    floor,
    beam: rawAccent,
    chrome: mixHex(dom, '#080c14', 0.72),
    panel,
    card,
    fg: '#f1f5f9',
    muted: '#a4b2c6',
    border,
    accent: mixHex(rawAccent, '#ffffff', 0.2),
    ink: '#f8fafc',
    glyph: colors[1] || '#1e293b',
    colors,
  };
}

function buildFallbackPalette(): CustomPaletteOverride {
  return {
    light: false,
    sky: '#0b0f16',
    floor: '#05070b',
    beam: '#61708c',
    chrome: '#0d111a',
    panel: '#111622',
    card: '#1a2233',
    fg: '#eef2f9',
    muted: '#94a3b8',
    border: '#2d3952',
    accent: '#8d9cb8',
    ink: '#eef2f9',
    glyph: '#262b36',
    colors: ['#262b36', '#3d4659', '#61708c', '#8d9cb8', '#c3cee2', '#eef2f9'],
  };
}

export class CustomMediaController {
  private media: StoredCustomMedia | null = null;
  private objectUrl: string | null = null;
  private imageEl: HTMLImageElement | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private sampleCanvas: HTMLCanvasElement;
  private sampleCtx: CanvasRenderingContext2D | null;
  private paletteRgb: Array<[number, number, number]> = [];
  private contrast = 1.15;
  private ready = false;
  private lumBuf = new Float32Array(0);
  private idxBuf = new Uint8Array(0);
  private onPaletteCallback: ((pal: CustomPaletteOverride) => void) | null = null;

  constructor() {
    this.sampleCanvas = document.createElement('canvas');
    this.sampleCtx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });
    globalThis.__aiAsciiCustomSample = (cols, rows, cellAspect) =>
      this.sampleFrame(cols, rows, cellAspect);
  }

  onPalette(cb: (pal: CustomPaletteOverride) => void): void {
    this.onPaletteCallback = cb;
  }

  setContrast(value: number): void {
    this.contrast = Math.max(0.5, Math.min(2.0, value));
  }

  getMedia(): StoredCustomMedia | null {
    return this.media;
  }

  getObjectUrl(): string | null {
    return this.objectUrl;
  }

  getVideoElement(): HTMLVideoElement | null {
    return this.videoEl;
  }

  isReady(): boolean {
    return this.ready;
  }

  async load(media: StoredCustomMedia | null): Promise<CustomPaletteOverride | null> {
    this.disposeElement();
    this.media = media;
    this.ready = false;
    if (!media) return null;

    const url = URL.createObjectURL(media.blob);
    this.objectUrl = url;

    if (media.kind === 'video') {
      const video = document.createElement('video');
      video.src = url;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.autoplay = true;
      video.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        const done = () => resolve();
        video.onloadeddata = done;
        video.onerror = done;
        setTimeout(done, 2500);
      });
      video.play().catch(() => {});
      this.videoEl = video;
      this.ready = video.readyState >= 2;
      let pal = media.palette || null;
      if (!pal && this.ready && this.sampleCtx) {
        this.sampleCanvas.width = 96;
        this.sampleCanvas.height = 60;
        this.sampleCtx.drawImage(video, 0, 0, 96, 60);
        pal = extractPaletteFromCanvas(this.sampleCanvas);
      }
      if (pal) {
        this.applyPaletteRgb(pal.colors);
        this.onPaletteCallback?.(pal);
      }
      return pal;
    }

    const img = new Image();
    img.src = url;
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    });
    this.imageEl = img;
    this.ready = img.naturalWidth > 0 && img.naturalHeight > 0;
    let pal = media.palette || null;
    if (!pal && this.ready && this.sampleCtx) {
      this.sampleCanvas.width = 96;
      this.sampleCanvas.height = 60;
      this.sampleCtx.drawImage(img, 0, 0, 96, 60);
      pal = extractPaletteFromCanvas(this.sampleCanvas);
    }
    if (pal) {
      this.applyPaletteRgb(pal.colors);
      this.onPaletteCallback?.(pal);
    }
    return pal;
  }

  private applyPaletteRgb(colors: string[]): void {
    this.paletteRgb = colors.slice(0, 6).map(hexToRgb);
  }

  setPaused(paused: boolean): void {
    if (!this.videoEl) return;
    if (paused) {
      this.videoEl.pause();
    } else {
      this.videoEl.play().catch(() => {});
    }
  }

  private sampleFrame(cols: number, rows: number, cellAspect: number): AsciiSampleBuffer | null {
    if (!this.ready || !this.sampleCtx || cols <= 0 || rows <= 0) return null;
    const src = this.videoEl || this.imageEl;
    if (!src) return null;

    const sw = this.videoEl ? this.videoEl.videoWidth : this.imageEl!.naturalWidth;
    const sh = this.videoEl ? this.videoEl.videoHeight : this.imageEl!.naturalHeight;
    if (sw <= 0 || sh <= 0) return null;

    if (this.sampleCanvas.width !== cols || this.sampleCanvas.height !== rows) {
      this.sampleCanvas.width = cols;
      this.sampleCanvas.height = rows;
    }

    // Cover crop respecting cell aspect ratio
    const targetAspect = (cols * (cellAspect || 0.66)) / rows;
    const srcAspect = sw / sh;
    let sx = 0;
    let sy = 0;
    let cropW = sw;
    let cropH = sh;
    if (srcAspect > targetAspect) {
      cropW = sh * targetAspect;
      sx = (sw - cropW) / 2;
    } else {
      cropH = sw / targetAspect;
      sy = (sh - cropH) / 2;
    }

    try {
      this.sampleCtx.drawImage(src, sx, sy, cropW, cropH, 0, 0, cols, rows);
      const data = this.sampleCtx.getImageData(0, 0, cols, rows).data;
      const n = cols * rows;
      if (this.lumBuf.length < n) {
        this.lumBuf = new Float32Array(n);
        this.idxBuf = new Uint8Array(n);
      }

      const pal = this.paletteRgb;
      const palLen = pal.length;
      const cFactor = this.contrast;

      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        let lum = luminance(r, g, b);
        lum = Math.max(0, Math.min(1, (lum - 0.5) * cFactor + 0.5));
        this.lumBuf[p] = lum;

        if (palLen > 0) {
          let best = 0;
          let bestDist = Infinity;
          for (let k = 0; k < palLen; k++) {
            const dr = r - pal[k][0];
            const dg = g - pal[k][1];
            const db = b - pal[k][2];
            const d = dr * dr + dg * dg + db * db;
            if (d < bestDist) {
              bestDist = d;
              best = k;
            }
          }
          this.idxBuf[p] = best;
        } else {
          this.idxBuf[p] = Math.min(5, Math.floor(lum * 5.99));
        }
      }

      return { cols, rows, lum: this.lumBuf, idx: this.idxBuf };
    } catch {
      return null;
    }
  }

  private disposeElement(): void {
    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.src = '';
      this.videoEl.load();
      this.videoEl = null;
    }
    this.imageEl = null;
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.ready = false;
  }

  destroy(): void {
    this.disposeElement();
    if (globalThis.__aiAsciiCustomSample) {
      globalThis.__aiAsciiCustomSample = undefined;
    }
  }
}
