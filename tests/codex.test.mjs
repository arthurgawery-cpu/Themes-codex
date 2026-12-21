import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('.');

test('dist-codex/codex-wallpapers.js bundle exists and contains Codex adapter', () => {
  const bundlePath = path.join(root, 'dist-codex', 'codex-wallpapers.js');
  assert.ok(fs.existsSync(bundlePath), 'Bundle dist-codex/codex-wallpapers.js must exist');
  const code = fs.readFileSync(bundlePath, 'utf8');
  assert.ok(code.length > 100_000, 'Bundle should contain all 110 scenes and UI');
  assert.ok(code.includes('__aiAsciiWallpapersCodexLoaded'));
  assert.ok(code.includes('__aiAsciiCodex'));
});

test('codex CLI exports valid native codex-theme-v1 string', () => {
  const out = execFileSync('node', ['bin/codex-wallpapers.mjs', 'export-theme', 'aurora'], {
    cwd: root,
    encoding: 'utf8',
  }).trim();
  assert.ok(out.startsWith('codex-theme-v1:'), 'Must start with codex-theme-v1:');
  const json = JSON.parse(out.slice('codex-theme-v1:'.length));
  assert.equal(json.variant, 'dark');
  assert.ok(json.theme.accent);
  assert.ok(json.theme.surface);
  assert.ok(json.theme.ink);
});

test('codex CLI lists all 110 themes (29 light, 81 dark)', () => {
  const out = execFileSync('node', ['bin/codex-wallpapers.mjs', 'list-themes'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.ok(out.includes('Total: 110 temas (29 claros, 81 escuros)'));
});
