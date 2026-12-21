import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

const copyRecursive = (src, dest) => {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const item of fs.readdirSync(src)) {
      copyRecursive(path.join(src, item), path.join(dest, item));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
};

// Copy static files
copyRecursive('manifest.json', path.join(distDir, 'manifest.json'));
copyRecursive('public/icons', path.join(distDir, 'icons'));
copyRecursive('src/popup/popup.html', path.join(distDir, 'popup/popup.html'));
copyRecursive('src/popup/popup.css', path.join(distDir, 'popup/popup.css'));

// Copy license notices into dist for distribution
copyRecursive('LICENSE', path.join(distDir, 'LICENSE'));
copyRecursive('THIRD_PARTY_NOTICES.md', path.join(distDir, 'THIRD_PARTY_NOTICES.md'));

const sharedOptions = {
  bundle: true,
  minify: true,
  target: ['chrome114', 'edge114'],
  legalComments: 'none',
  logLevel: 'info',
};

// 1. Content Script (IIFE for isolated world stability on chatgpt.com & claude.ai)
await esbuild.build({
  ...sharedOptions,
  entryPoints: ['src/content/index.ts'],
  outfile: 'dist/content/index.js',
  format: 'iife',
});

// 2. Background Service Worker (ESM as declared in manifest.json)
await esbuild.build({
  ...sharedOptions,
  entryPoints: ['src/background/service-worker.ts'],
  outfile: 'dist/background/service-worker.js',
  format: 'esm',
});

// 3. Extension Popup Script
await esbuild.build({
  ...sharedOptions,
  entryPoints: ['src/popup/popup.ts'],
  outfile: 'dist/popup/popup.js',
  format: 'iife',
});

console.log('Build concluído em dist/');
