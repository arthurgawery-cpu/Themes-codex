import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('.');

test('manifest.json is valid Manifest V3 for ChatGPT and Claude', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, 'AI ASCII Wallpapers');
  assert.deepEqual(manifest.host_permissions, ['https://chatgpt.com/*', 'https://claude.ai/*']);
  assert.ok(manifest.commands['toggle-picker']);
  assert.ok(manifest.commands['open-settings']);
  assert.deepEqual(manifest.permissions, ['storage']);
});

test('catalog contains 110 themes (29 light, 81 dark) across all 9 categories', () => {
  const src = fs.readFileSync(path.join(root, 'src/themes/catalog.ts'), 'utf8');
  const match = src.match(/export const THEMES: ThemePalette\[\] = (\[[\s\S]*?\]);/);
  assert.ok(match, 'THEMES array must be present in catalog.ts');
  const themes = JSON.parse(match[1]);

  assert.equal(themes.length, 110, 'Expected exactly 110 themes');
  assert.equal(themes.filter((t) => t.light).length, 29, 'Expected 29 light themes');
  assert.equal(themes.filter((t) => !t.light).length, 81, 'Expected 81 dark themes');

  const ids = new Set(themes.map((t) => t.id));
  assert.equal(ids.size, 110, 'All theme IDs must be unique');

  const requiredCats = [
    'nature',
    'space',
    'sea',
    'abstract',
    'minimal',
    'glass',
    'solarsystem',
    'weather',
    'technology',
  ];
  const presentCats = new Set(themes.map((t) => t.category));
  for (const cat of requiredCats) {
    assert.ok(presentCats.has(cat), `Missing category: ${cat}`);
  }
});

test('adapted scene engine has no Electron/Antigravity globals and exports drawAsciiScene', () => {
  const engine = fs.readFileSync(path.join(root, 'src/themes/scenes/engine.js'), 'utf8');
  assert.ok(engine.includes('export const drawAsciiScene'));
  assert.ok(engine.includes('Mix4o445'));
  assert.ok(!engine.includes('window.__agyCustomSample'));
  assert.ok(!engine.includes('window.__agyBgMask'));
});

test('all PNG icons exist in public/icons with valid PNG signature', () => {
  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  for (const size of [16, 32, 48, 128]) {
    const p = path.join(root, `public/icons/icon${size}.png`);
    assert.ok(fs.existsSync(p), `Missing icon${size}.png`);
    const buf = fs.readFileSync(p);
    assert.deepEqual(buf.subarray(0, 8), pngSig, `icon${size}.png is not a valid PNG`);
  }
});

test('dist/ output contains complete installable Manifest V3 extension', () => {
  const distDir = path.join(root, 'dist');
  const required = [
    'manifest.json',
    'content/index.js',
    'background/service-worker.js',
    'popup/popup.html',
    'popup/popup.css',
    'popup/popup.js',
    'icons/icon16.png',
    'icons/icon32.png',
    'icons/icon48.png',
    'icons/icon128.png',
    'LICENSE',
    'THIRD_PARTY_NOTICES.md',
  ];
  for (const rel of required) {
    const p = path.join(distDir, rel);
    assert.ok(fs.existsSync(p), `Missing dist/${rel}`);
    assert.ok(fs.statSync(p).size > 0, `Empty dist/${rel}`);
  }
});

test('LICENSE and THIRD_PARTY_NOTICES preserve Mix4o445 MIT attribution', () => {
  const lic = fs.readFileSync(path.join(root, 'LICENSE'), 'utf8');
  const notices = fs.readFileSync(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  assert.ok(lic.includes('Mix4o445'));
  assert.ok(lic.includes('MIT License'));
  assert.ok(notices.includes('Mix4o445'));
  assert.ok(notices.includes('NoelDeinhammer'));
});
