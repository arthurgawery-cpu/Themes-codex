import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve('public/icons');
fs.mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcBuf), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0; // filter none
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, lo = 0, hi = 255) {
  return v < lo ? lo : v > hi ? hi : Math.round(v);
}

function blendPixel(buf, size, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size || a <= 0) return;
  const idx = (y * size + x) * 4;
  const sa = a;
  const da = buf[idx + 3] / 255;
  const oa = sa + da * (1 - sa);
  if (oa <= 0) return;
  buf[idx] = clamp((r * sa + buf[idx] * da * (1 - sa)) / oa);
  buf[idx + 1] = clamp((g * sa + buf[idx + 1] * da * (1 - sa)) / oa);
  buf[idx + 2] = clamp((b * sa + buf[idx + 2] * da * (1 - sa)) / oa);
  buf[idx + 3] = clamp(oa * 255);
}

function signedRoundRectDist(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

function generateIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const pad = size * 0.04;
  const hw = size / 2 - pad;
  const hh = size / 2 - pad;
  const radius = size * 0.24;

  // Base rounded square with deep aurora night gradient
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = signedRoundRectDist(x + 0.5, y + 0.5, cx, cy, hw, hh, radius);
      if (d > 1.2) continue;
      const alpha = Math.max(0, Math.min(1, 0.8 - d * 0.9));
      const u = x / size;
      const v = y / size;

      // Aurora glow
      const wave = Math.sin(u * Math.PI * 2.2 - 0.5) * 0.14 + 0.42;
      const gBand = Math.exp(-Math.pow((v - wave) / 0.28, 2));
      const pBand = Math.exp(-Math.pow((v - (0.28 + Math.cos(u * Math.PI * 1.8) * 0.12)) / 0.26, 2));

      let r = 8 + pBand * 92 + gBand * 22;
      let g = 18 + gBand * 165 + pBand * 42;
      let b = 34 + gBand * 130 + pBand * 125;

      // Subtle inner rim highlight
      if (d > -size * 0.055 && d < 0) {
        const rim = 1 - Math.abs(d + size * 0.028) / (size * 0.03);
        if (rim > 0) {
          r += rim * 40;
          g += rim * 90;
          b += rim * 85;
        }
      }

      blendPixel(buf, size, x, y, r, g, b, alpha);
    }
  }

  // Crisp ASCII glyph matrix dots (stylized terminal/aurora blocks)
  const grid = size <= 16 ? 4 : size <= 32 ? 6 : 8;
  const cell = (size * 0.66) / grid;
  const ox = size * 0.17;
  const oy = size * 0.17;

  // stylized wave/"A" brightness pattern
  for (let gy = 0; gy < grid; gy++) {
    for (let gx = 0; gx < grid; gx++) {
      const nu = gx / Math.max(1, grid - 1);
      const nv = gy / Math.max(1, grid - 1);
      const distCenter = Math.abs(nu - 0.5);
      // Forms a crisp ASCII spark/arch silhouette
      const isArch = Math.abs(nv - (0.22 + distCenter * 1.25)) < 0.16;
      const isCross = Math.abs(nv - 0.62) < 0.11 && distCenter < 0.26;
      const isAurora = Math.abs(nv - (0.42 + Math.sin(nu * 5.2) * 0.22)) < 0.14;

      if (!isArch && !isCross && !isAurora) continue;

      const x0 = Math.floor(ox + gx * cell + cell * 0.14);
      const y0 = Math.floor(oy + gy * cell + cell * 0.24);
      const w = Math.max(1, Math.floor(cell * 0.72));
      const h = Math.max(1, Math.floor(cell * 0.52));

      const bright = isArch || isCross;
      const r = bright ? 210 : 124;
      const g = bright ? 255 : 242;
      const b = bright ? 236 : 196;
      const a = bright ? 0.96 : 0.45;

      for (let py = y0; py < y0 + h; py++) {
        for (let px = x0; px < x0 + w; px++) {
          blendPixel(buf, size, px, py, r, g, b, a);
        }
      }
    }
  }

  return encodePng(size, size, buf);
}

for (const size of [16, 32, 48, 128]) {
  const png = generateIcon(size);
  fs.writeFileSync(path.join(outDir, `icon${size}.png`), png);
  console.log(`Generated icon${size}.png (${png.length} bytes)`);
}
