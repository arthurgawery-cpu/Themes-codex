import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('.');

test('the repository is packaged only for Codex Desktop, not as a browser extension', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.ok(pkg.scripts['build:codex']);
  assert.ok(!pkg.scripts.build);
  assert.ok(!pkg.scripts.zip);
  assert.equal(fs.existsSync(path.join(root, 'manifest.json')), false);
  assert.equal(fs.existsSync(path.join(root, 'src/background/service-worker.ts')), false);
  assert.equal(fs.existsSync(path.join(root, 'src/content/index.ts')), false);
});

test('catalog contains 110 themes (29 light, 81 dark) across all 9 categories', () => {
  const src = fs.readFileSync(path.join(root, 'src/themes/catalog.ts'), 'utf8');
  const match = src.match(/export const THEMES: ThemePalette\[\] = (\[[\s\S]*?\]);/);
  assert.ok(match, 'THEMES array must be present in catalog.ts');
  const themes = JSON.parse(match[1]);

  assert.equal(themes.length, 110);
  assert.equal(themes.filter((theme) => theme.light).length, 29);
  assert.equal(themes.filter((theme) => !theme.light).length, 81);

  const ids = new Set(themes.map((theme) => theme.id));
  assert.equal(ids.size, 110);

  const paletteSignatures = new Set(themes.map((theme) =>
    [theme.sky, theme.floor, theme.accent, theme.chrome, theme.glyph].join('|')
  ));
  assert.equal(paletteSignatures.size, 110, 'Themes should not reuse identical visual palettes');

  const requiredCategories = [
    'nature', 'space', 'sea', 'abstract', 'minimal',
    'glass', 'solarsystem', 'weather', 'technology',
  ];
  const presentCategories = new Set(themes.map((theme) => theme.category));
  for (const category of requiredCategories) {
    assert.ok(presentCategories.has(category), 'Missing category: ' + category);
  }
});

test('Codex adapter is isolated from ChatGPT Web route selectors', () => {
  const adapter = fs.readFileSync(path.join(root, 'src/content/adapters/codex.ts'), 'utf8');
  assert.ok(adapter.includes("readonly id = 'codex'"));
  assert.ok(adapter.includes("readonly label = 'Codex'"));
  assert.ok(!adapter.includes('/c/'));
  assert.ok(!adapter.includes('data-testid="stop-button"'));
  assert.ok(!adapter.includes('bg-token-'));
  assert.ok(adapter.includes('data-thread-id'));
});

test('theme picker exposes a persistent favorites filter and toggle', () => {
  const picker = fs.readFileSync(path.join(root, 'src/components/theme-picker.ts'), 'utf8');
  const entry = fs.readFileSync(path.join(root, 'src/content/codex-entry.ts'), 'utf8');
  const types = fs.readFileSync(path.join(root, 'src/types.ts'), 'utf8');
  assert.ok(picker.includes("['favorites', 'Favorites']"));
  assert.ok(picker.includes("this.activeTab === 'favorites'"));
  assert.ok(picker.includes('choice-favorite'));
  assert.ok(entry.includes('onToggleFavorite'));
  assert.ok(types.includes("'favorites'"));
});

test('Conversation Dial is circular and only lists accessible Codex conversations', () => {
  const dial = fs.readFileSync(path.join(root, 'src/components/conversation-dial.ts'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'src/components/shadow-styles.ts'), 'utf8');
  const adapter = fs.readFileSync(path.join(root, 'src/content/adapters/codex.ts'), 'utf8');
  assert.ok(dial.includes("setAttribute('role', 'dialog')"));
  assert.ok(css.includes('border-radius: 50%'));
  assert.ok(adapter.includes('getConversations()'));
  assert.ok(adapter.includes('isConversationRoute'));
});

test('launcher confirms the local desktop process and never enables automation mode', () => {
  const launcher = fs.readFileSync(path.join(root, 'bin/codex-wallpapers.mjs'), 'utf8');
  assert.ok(launcher.includes('verifyLinuxListener'));
  assert.ok(launcher.includes('verifyMacListener'));
  assert.ok(launcher.includes('verifyWindowsListener'));
  assert.ok(launcher.includes('127.0.0.1'));
  assert.ok(launcher.includes('probe?.codexLabel'));
  assert.ok(!launcher.includes('--enable-automation'));
});

test('desktop preferences do not depend on Chrome extension APIs', () => {
  const prefs = fs.readFileSync(path.join(root, 'src/storage/preferences.ts'), 'utf8');
  assert.ok(prefs.includes('localStorage.getItem'));
  assert.ok(prefs.includes('localStorage.setItem'));
  assert.ok(!prefs.includes('chrome.storage'));
});

test('scene engine preserves upstream attribution and exports drawAsciiScene', () => {
  const engine = fs.readFileSync(path.join(root, 'src/themes/scenes/engine.js'), 'utf8');
  assert.ok(engine.includes('export const drawAsciiScene'));
  assert.ok(engine.includes('Mix4o445'));
  assert.ok(!engine.includes('window.__agyCustomSample'));
  assert.ok(!engine.includes('window.__agyBgMask'));
});

test('LICENSE and THIRD_PARTY_NOTICES preserve Mix4o445 MIT attribution', () => {
  const license = fs.readFileSync(path.join(root, 'LICENSE'), 'utf8');
  const notices = fs.readFileSync(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  assert.ok(license.includes('Mix4o445'));
  assert.ok(license.includes('MIT License'));
  assert.ok(notices.includes('Mix4o445'));
  assert.ok(notices.includes('NoelDeinhammer'));
});
