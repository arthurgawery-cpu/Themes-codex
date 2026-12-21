#!/usr/bin/env node
/**
 * AI ASCII Wallpapers — Codex Desktop (ChatGPT) Runtime Injector & Launcher
 *
 * Usa apenas a porta padrão do Chrome DevTools Protocol (--remote-debugging-port)
 * para carregar os 110 wallpapers ASCII animados no app desktop Codex/ChatGPT
 * em tempo de execução — sem modificar app.asar, binários ou assinaturas.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BUNDLE_PATH = path.join(ROOT, 'dist-codex', 'codex-wallpapers.js');
const CATALOG_PATH = path.join(ROOT, 'src', 'themes', 'catalog.ts');

const DEFAULT_PORT = 9222;

function parseArgs(argv) {
  const cmd = argv[0] || 'help';
  const args = { cmd, port: DEFAULT_PORT, app: '', theme: '', watch: false };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--port' && argv[i + 1]) args.port = Number(argv[++i]) || DEFAULT_PORT;
    else if (a === '--app' && argv[i + 1]) args.app = argv[++i];
    else if (a === '--watch') args.watch = true;
    else if (!args.theme && !a.startsWith('-')) args.theme = a;
  }
  return args;
}

function loadThemes() {
  const src = fs.readFileSync(CATALOG_PATH, 'utf8');
  const match = src.match(/export const THEMES: ThemePalette\[\] = (\[[\s\S]*?\]);/);
  if (!match) throw new Error('Não foi possível ler o catálogo de temas.');
  return JSON.parse(match[1]);
}

function findCodexExecutable(explicitPath) {
  if (explicitPath) {
    if (fs.existsSync(explicitPath)) return explicitPath;
    throw new Error(`Executável não encontrado: ${explicitPath}`);
  }
  const envPath = process.env.CODEX_APP_PATH || process.env.CHATGPT_APP_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;

  const platform = os.platform();
  const candidates =
    platform === 'darwin'
      ? [
          '/Applications/Codex.app/Contents/MacOS/Codex',
          '/Applications/ChatGPT.app/Contents/MacOS/ChatGPT',
          path.join(os.homedir(), 'Applications/Codex.app/Contents/MacOS/Codex'),
        ]
      : platform === 'win32'
        ? [
            path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Codex', 'Codex.exe'),
            path.join(process.env.LOCALAPPDATA || '', 'Programs', 'ChatGPT', 'ChatGPT.exe'),
            path.join(process.env.ProgramFiles || '', 'Codex', 'Codex.exe'),
            path.join(process.env.ProgramFiles || '', 'ChatGPT', 'ChatGPT.exe'),
          ]
        : [
            '/usr/bin/codex-desktop',
            '/usr/bin/codex',
            '/usr/bin/chatgpt',
            '/opt/Codex/codex',
            '/opt/codex/codex',
            '/opt/ChatGPT/chatgpt',
            '/opt/chatgpt/chatgpt',
            path.join(os.homedir(), '.local/bin/codex-desktop'),
            path.join(os.homedir(), '.local/bin/chatgpt'),
            path.join(os.homedir(), 'Applications/Codex.AppImage'),
          ];

  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return null;
}

function exportCodexThemeString(themeId) {
  const themes = loadThemes();
  const t = themes.find((x) => x.id === themeId) || themes.find((x) => x.id === 'aurora');
  if (!t) throw new Error(`Tema não encontrado: ${themeId}`);
  const payload = {
    codeThemeId: t.light ? 'github-light' : 'github-dark',
    theme: {
      accent: t.accent,
      contrast: t.light ? 45 : 60,
      fonts: {
        code: null,
        ui: null,
      },
      ink: t.fg,
      opaqueWindows: false,
      semanticColors: {
        diffAdded: t.light ? '#1a7f37' : '#3fb950',
        diffRemoved: t.light ? '#cf222e' : '#f85149',
        skill: t.accent,
      },
      surface: t.panel,
    },
    variant: t.light ? 'light' : 'dark',
  };
  return `codex-theme-v1:${JSON.stringify(payload)}`;
}

async function fetchTargets(port) {
  const res = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(2000) });
  if (!res.ok) throw new Error(`CDP HTTP ${res.status}`);
  const list = await res.json();
  return list.filter((t) => t.type === 'page' && t.webSocketDebuggerUrl);
}

async function cdpSend(wsUrl, method, params = {}) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const id = 1;
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error(`Timeout em ${method}`));
    }, 8000);

    ws.addEventListener('open', () => {
      ws.send(JSON.stringify({ id, method, params }));
    });
    ws.addEventListener('message', (ev) => {
      try {
        const msg = JSON.parse(String(ev.data));
        if (msg.id === id) {
          clearTimeout(timer);
          ws.close();
          if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else resolve(msg.result);
        }
      } catch (err) {
        clearTimeout(timer);
        ws.close();
        reject(err);
      }
    });
    ws.addEventListener('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

async function injectIntoTargets(port) {
  if (!fs.existsSync(BUNDLE_PATH)) {
    throw new Error(`Bundle não encontrado: ${BUNDLE_PATH}. Execute: npm run build:codex`);
  }
  const source = fs.readFileSync(BUNDLE_PATH, 'utf8');
  const targets = await fetchTargets(port);
  if (!targets.length) {
    throw new Error(`Nenhuma janela encontrada em http://127.0.0.1:${port}`);
  }
  for (const target of targets) {
    await cdpSend(target.webSocketDebuggerUrl, 'Page.enable');
    await cdpSend(target.webSocketDebuggerUrl, 'Page.addScriptToEvaluateOnNewDocument', { source });
    await cdpSend(target.webSocketDebuggerUrl, 'Runtime.evaluate', {
      expression: source,
      awaitPromise: false,
    });
    console.log(`✔ Injetado em: ${target.title || target.url}`);
  }
}

async function waitForCdp(port, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const targets = await fetchTargets(port);
      if (targets.length > 0) return targets;
    } catch {
      // keep polling briefly until app finishes starting
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timeout aguardando porta CDP ${port}`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.cmd === 'list-themes') {
    const themes = loadThemes();
    for (const t of themes) {
      console.log(`${t.id.padEnd(18)} | ${(t.light ? 'Light' : 'Dark ').padEnd(5)} | ${t.category.padEnd(11)} | ${t.name}`);
    }
    console.log(`\nTotal: ${themes.length} temas (${themes.filter((t) => t.light).length} claros, ${themes.filter((t) => !t.light).length} escuros)`);
    return;
  }

  if (args.cmd === 'export-theme') {
    const themeId = args.theme || 'aurora';
    console.log(exportCodexThemeString(themeId));
    return;
  }

  if (args.cmd === 'status') {
    try {
      const targets = await fetchTargets(args.port);
      console.log(`CDP ativo em 127.0.0.1:${args.port} (${targets.length} janela(s)):`);
      for (const t of targets) console.log(`  - ${t.title || t.url}`);
    } catch {
      console.log(`Nenhum app Codex/ChatGPT com CDP ativo na porta ${args.port}.`);
    }
    return;
  }

  if (args.cmd === 'attach') {
    await injectIntoTargets(args.port);
    return;
  }

  if (args.cmd === 'launch') {
    const exe = findCodexExecutable(args.app);
    if (!exe) {
      console.error('App desktop Codex/ChatGPT não encontrado automaticamente.');
      console.error('Informe o caminho manualmente:');
      console.error('  node bin/codex-wallpapers.mjs launch --app /caminho/para/o/Codex');
      process.exit(1);
    }
    console.log(`Iniciando ${exe} com --remote-debugging-port=${args.port}...`);
    const child = spawn(exe, [`--remote-debugging-port=${args.port}`], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();

    await waitForCdp(args.port, 25000);
    await injectIntoTargets(args.port);
    console.log('\nPronto! Pressione Ctrl+Alt+W no Codex para abrir o seletor de temas (Alt+Shift+S para configurações).');
    return;
  }

  console.log(`AI ASCII Wallpapers — Codex Desktop (ChatGPT)

Uso:
  node bin/codex-wallpapers.mjs launch [--app /caminho/Codex] [--port 9222]
      Abre o app Codex com depuração local (sem modificar app.asar) e injeta os 110 temas ASCII.

  node bin/codex-wallpapers.mjs attach [--port 9222]
      Injeta os 110 temas em uma janela do Codex já aberta com --remote-debugging-port=9222.

  node bin/codex-wallpapers.mjs status [--port 9222]
      Verifica se o Codex está acessível via CDP.

  node bin/codex-wallpapers.mjs export-theme <id>
      Gera uma string nativa codex-theme-v1:{...} para importar em Settings → Appearance → Import.

  node bin/codex-wallpapers.mjs list-themes
      Lista todos os 110 temas disponíveis (29 claros, 81 escuros).
`);
}

main().catch((err) => {
  console.error('Erro:', err.message || err);
  process.exit(1);
});
