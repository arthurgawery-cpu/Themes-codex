import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { normalizeLoopbackWebSocket, parseArgs } from '../bin/codex-wallpapers.mjs';

const root = path.resolve('.');

test('dist-codex bundle contains the Codex desktop entrypoint', () => {
  const bundlePath = path.join(root, 'dist-codex', 'codex-wallpapers.js');
  assert.ok(fs.existsSync(bundlePath), 'Bundle dist-codex/codex-wallpapers.js must exist');
  const code = fs.readFileSync(bundlePath, 'utf8');
  assert.ok(code.length > 100_000, 'Bundle should contain all 110 scenes and UI');
  assert.ok(code.includes('__aiAsciiWallpapersCodexLoaded'));
  assert.ok(code.includes('__aiAsciiCodex'));
});

test('CDP websocket validation only accepts the requested loopback endpoint', () => {
  assert.equal(
    normalizeLoopbackWebSocket('ws://127.0.0.1:9222/devtools/page/test', 9222),
    'ws://127.0.0.1:9222/devtools/page/test'
  );
  assert.equal(
    normalizeLoopbackWebSocket('ws://localhost:9222/devtools/page/test', 9222),
    'ws://127.0.0.1:9222/devtools/page/test'
  );
  assert.equal(normalizeLoopbackWebSocket('ws://192.168.1.2:9222/devtools/page/test', 9222), null);
  assert.equal(normalizeLoopbackWebSocket('ws://127.0.0.1:9333/devtools/page/test', 9222), null);
  assert.equal(normalizeLoopbackWebSocket('wss://127.0.0.1:9222/devtools/page/test', 9222), null);
});

test('CDP command line validates ports and keeps desktop launcher watching by default', () => {
  assert.equal(parseArgs(['launch']).watch, true);
  assert.equal(parseArgs(['launch', '--once']).watch, false);
  assert.equal(parseArgs(['attach', '--port', '9333']).port, 9333);
  assert.throws(() => parseArgs(['launch', '--port', '80']));
});

test('Codex CLI exports codex-theme-v1 payload shape without claiming app compatibility', () => {
  const out = execFileSync('node', ['bin/codex-wallpapers.mjs', 'export-theme', 'aurora'], {
    cwd: root,
    encoding: 'utf8',
  }).trim();
  assert.ok(out.startsWith('codex-theme-v1:'));
  const json = JSON.parse(out.slice('codex-theme-v1:'.length));
  assert.equal(json.variant, 'dark');
  assert.ok(json.theme.accent);
  assert.ok(json.theme.surface);
  assert.ok(json.theme.ink);
});

test('Codex CLI lists all 110 themes (29 light, 81 dark)', () => {
  const out = execFileSync('node', ['bin/codex-wallpapers.mjs', 'list-themes'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.ok(out.includes('Total: 110 temas (29 claros, 81 escuros)'));
});
