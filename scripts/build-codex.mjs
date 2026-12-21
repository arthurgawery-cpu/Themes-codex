import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('dist-codex');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: ['src/content/codex-entry.ts'],
  outfile: 'dist-codex/codex-wallpapers.js',
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['chrome120'],
  legalComments: 'none',
  logLevel: 'info',
});

fs.copyFileSync('LICENSE', path.join(outDir, 'LICENSE'));
fs.copyFileSync('THIRD_PARTY_NOTICES.md', path.join(outDir, 'THIRD_PARTY_NOTICES.md'));
console.log('Bundle Codex Desktop concluído em dist-codex/codex-wallpapers.js');
