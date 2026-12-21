#!/usr/bin/env node
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE_PATH = path.join(ROOT, 'dist-codex', 'codex-wallpapers.js');
const CATALOG_PATH = path.join(ROOT, 'src', 'themes', 'catalog.ts');
export const DEFAULT_PORT = 9222;
const POLL_INTERVAL_MS = 1200;

export function parseArgs(argv) {
  const cmd = argv[0] || 'help';
  const args = { cmd, port: DEFAULT_PORT, app: '', theme: '', watch: true };
  for (let i = 1; i < argv.length; i++) {
    const value = argv[i];
    if (value === '--port' && argv[i + 1]) args.port = Number(argv[++i]);
    else if (value === '--app' && argv[i + 1]) args.app = argv[++i];
    else if (value === '--once') args.watch = false;
    else if (value === '--watch') args.watch = true;
    else if (!args.theme && !value.startsWith('-')) args.theme = value;
  }
  if (!Number.isInteger(args.port) || args.port < 1024 || args.port > 65535) {
    throw new Error('A porta CDP deve ser um número entre 1024 e 65535.');
  }
  return args;
}

export function normalizeLoopbackWebSocket(value, port = DEFAULT_PORT) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'ws:') return null;
    if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') return null;
    if (Number(url.port) !== port) return null;
    url.hostname = '127.0.0.1';
    return url.toString();
  } catch {
    return null;
  }
}

function loadThemes() {
  const source = fs.readFileSync(CATALOG_PATH, 'utf8');
  const match = source.match(/export const THEMES: ThemePalette\[\] = (\[[\s\S]*?\]);/);
  if (!match) throw new Error('Não foi possível ler o catálogo de temas.');
  return JSON.parse(match[1]);
}

function findOnPath(command) {
  const suffixes = process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];
  for (const directory of (process.env.PATH || '').split(path.delimiter)) {
    if (!directory) continue;
    for (const suffix of suffixes) {
      const candidate = path.join(directory, command + suffix);
      try {
        fs.accessSync(candidate);
        return candidate;
      } catch {}
    }
  }
  return null;
}

export function findCodexExecutable(explicitPath = '') {
  if (explicitPath) {
    if (fs.existsSync(explicitPath) && fs.statSync(explicitPath).isFile()) return explicitPath;
    throw new Error('Executável não encontrado ou não é um arquivo: ' + explicitPath);
  }

  const envPath = process.env.CODEX_APP_PATH || process.env.CHATGPT_APP_PATH;
  if (envPath && fs.existsSync(envPath) && fs.statSync(envPath).isFile()) return envPath;

  const platform = os.platform();
  const candidates = platform === 'darwin'
    ? [
        '/Applications/Codex.app/Contents/MacOS/Codex',
        '/Applications/ChatGPT.app/Contents/MacOS/ChatGPT',
        path.join(os.homedir(), 'Applications/Codex.app/Contents/MacOS/Codex'),
        findOnPath('chatgpt'),
      ]
    : platform === 'win32'
      ? [
          path.join(process.env.LOCALAPPDATA || '', 'Programs', 'ChatGPT', 'ChatGPT.exe'),
          path.join(process.env.ProgramFiles || '', 'ChatGPT', 'ChatGPT.exe'),
          findOnPath('chatgpt'),
        ]
      : [
          '/usr/bin/chatgpt',
          '/usr/local/bin/chatgpt',
          '/opt/chatgpt/chatgpt',
          '/opt/ChatGPT/chatgpt',
          findOnPath('chatgpt'),
        ];

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function exportCodexThemeString(themeId) {
  const themes = loadThemes();
  const theme = themes.find((item) => item.id === themeId) || themes.find((item) => item.id === 'aurora');
  if (!theme) throw new Error('Tema não encontrado: ' + themeId);
  const payload = {
    codeThemeId: theme.light ? 'github-light' : 'github-dark',
    theme: {
      accent: theme.accent,
      contrast: theme.light ? 45 : 60,
      fonts: { code: null, ui: null },
      ink: theme.fg,
      opaqueWindows: false,
      semanticColors: {
        diffAdded: theme.light ? '#1a7f37' : '#3fb950',
        diffRemoved: theme.light ? '#cf222e' : '#f85149',
        skill: theme.accent,
      },
      surface: theme.panel,
    },
    variant: theme.light ? 'light' : 'dark',
  };
  return 'codex-theme-v1:' + JSON.stringify(payload);
}

async function fetchTargets(port) {
  const response = await fetch('http://127.0.0.1:' + port + '/json/list', {
    signal: AbortSignal.timeout(2000),
  });
  if (!response.ok) throw new Error('CDP HTTP ' + response.status);
  const list = await response.json();
  if (!Array.isArray(list)) throw new Error('Resposta CDP inválida.');
  return list
    .filter((target) => target && target.type === 'page' && target.id && target.webSocketDebuggerUrl)
    .map((target) => ({
      ...target,
      loopbackWebSocketUrl: normalizeLoopbackWebSocket(target.webSocketDebuggerUrl, port),
    }))
    .filter((target) => target.loopbackWebSocketUrl);
}

async function cdpSend(wsUrl, method, params = {}) {
  const parsed = new URL(wsUrl);
  const safeUrl = normalizeLoopbackWebSocket(wsUrl, Number(parsed.port));
  if (!safeUrl) throw new Error('Endpoint WebSocket CDP fora do loopback 127.0.0.1.');
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(safeUrl);
    const id = 1;
    let settled = false;
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { socket.close(); } catch {}
      if (error) reject(error);
      else resolve(value);
    };
    const timer = setTimeout(() => finish(new Error('Timeout em ' + method)), 8000);
    socket.addEventListener('open', () => {
      socket.send(JSON.stringify({ id, method, params }));
    }, { once: true });
    socket.addEventListener('message', (event) => {
      try {
        const message = JSON.parse(String(event.data));
        if (message.id !== id) return;
        if (message.error) finish(new Error(message.error.message || JSON.stringify(message.error)));
        else finish(null, message.result);
      } catch (error) {
        finish(error instanceof Error ? error : new Error(String(error)));
      }
    });
    socket.addEventListener('error', () => finish(new Error('Falha na conexão WebSocket CDP.')), { once: true });
    socket.addEventListener('close', () => {
      if (!settled) finish(new Error('Conexão CDP encerrada antes da resposta.'));
    }, { once: true });
  });
}

function codexProbeExpression() {
  return [
    '(() => {',
    '  const name = (element) => [element.getAttribute("aria-label"), element.getAttribute("title"), element.innerText, element.textContent].filter(Boolean).join(" ").replace(/\\s+/g, " ").trim();',
    '  const navItems = Array.from(document.querySelectorAll("nav, [role=navigation], [role=tab], button, [role=button]"));',
    '  const controls = Array.from(document.querySelectorAll("button, [role=button], a"));',
    '  const codexLabel = /\\bcodex\\b/i.test(document.title) || navItems.some((element) => /^codex$/i.test(name(element)) || (/\\bcodex\\b/i.test(name(element)) && (element.closest("nav, [role=navigation]") || element.getAttribute("role") === "tab")));',
    '  const taskAction = controls.some((element) => /new task|start task|create task|new thread|nova tarefa|iniciar tarefa|criar tarefa|nova conversa|nova thread/i.test(name(element)));',
    '  const host = location.hostname.toLowerCase();',
    '  const officialHost = host === "chatgpt.com" || host.endsWith(".chatgpt.com");',
    '  return { title: document.title, url: location.href, host, codexLabel, taskAction, installed: !!window.__aiAsciiWallpapersCodexLoaded };',
    '})()',
  ].join("\n");
}

function isChatGptExecutable(executable, commandLine = '') {
  const name = path.basename(String(executable || '')).toLowerCase();
  if (/^(chatgpt|codex)(?:\.exe)?$/.test(name)) return true;
  return /(?:^|[\/\\])(?:chatgpt|codex)(?:\.exe)?(?:\s|$)/i.test(String(commandLine || ''));
}

function verifyLinuxListener(port) {
  const socketInodes = new Set();
  try {
    const rows = fs.readFileSync('/proc/net/tcp', 'utf8').trim().split('\n').slice(1);
    for (const row of rows) {
      const fields = row.trim().split(/\s+/);
      const localAddress = fields[1] || '';
      const state = fields[3] || '';
      const inode = fields[9] || '';
      const [ip, hexPort] = localAddress.split(':');
      if (ip === '0100007F' && state === '0A' && parseInt(hexPort || '', 16) === port && inode) {
        socketInodes.add(inode);
      }
    }
  } catch {
    return { verified: false, executable: '' };
  }
  if (!socketInodes.size) return { verified: false, executable: '' };

  try {
    for (const pid of fs.readdirSync('/proc').filter((value) => /^\d+$/.test(value))) {
      const fdPath = '/proc/' + pid + '/fd';
      let ownsListener = false;
      try {
        for (const fd of fs.readdirSync(fdPath)) {
          const target = fs.readlinkSync(path.join(fdPath, fd));
          const match = target.match(/^socket:\[(\d+)\]$/);
          if (match && socketInodes.has(match[1])) {
            ownsListener = true;
            break;
          }
        }
      } catch {
        continue;
      }
      if (!ownsListener) continue;

      let executable = '';
      let commandLine = '';
      try { executable = fs.readlinkSync('/proc/' + pid + '/exe'); } catch {}
      try {
        commandLine = fs.readFileSync('/proc/' + pid + '/cmdline', 'utf8').replace(/\0/g, ' ');
      } catch {}
      if (isChatGptExecutable(executable, commandLine)) {
        return { verified: true, executable: executable || commandLine };
      }
    }
  } catch {}
  return { verified: false, executable: '' };
}

function verifyMacListener(port) {
  try {
    const output = execFileSync('lsof', [
      '-nP', '-iTCP:' + port, '-sTCP:LISTEN',
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const loopbackPattern = new RegExp('(?:127\\.0\\.0\\.1|localhost):' + port + '(?:\\s|$)', 'i');
    for (const line of output.split('\n').slice(1)) {
      if (!loopbackPattern.test(line)) continue;
      const fields = line.trim().split(/\s+/);
      if (isChatGptExecutable(fields[0])) {
        return { verified: true, executable: fields[0] + ' (pid ' + fields[1] + ')' };
      }
      const pid = fields[1];
      if (!/^\d+$/.test(pid || '')) continue;
      const command = execFileSync('ps', ['-p', pid, '-o', 'command='], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      if (isChatGptExecutable(fields[0], command)) {
        return { verified: true, executable: command };
      }
    }
  } catch {}
  return { verified: false, executable: '' };
}

function verifyWindowsListener(port) {
  try {
    const output = execFileSync('netstat', ['-ano', '-p', 'tcp'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const pids = new Set();
    for (const line of output.split('\n')) {
      const match = line.trim().match(new RegExp('^TCP\\s+127\\.0\\.0\\.1:' + port + '\\s+\\S+\\s+LISTENING\\s+(\\d+)$', 'i'));
      if (match) pids.add(match[1]);
    }
    for (const pid of pids) {
      const output = execFileSync('tasklist', ['/FI', 'PID eq ' + pid, '/FO', 'CSV', '/NH'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      const name = output.split(',')[0]?.replace(/^"/, '').replace(/"$/, '') || '';
      if (isChatGptExecutable(name)) {
        return { verified: true, executable: name + ' (pid ' + pid + ')' };
      }
    }
  } catch {}
  return { verified: false, executable: '' };
}

async function verifyDesktopProcess(port) {
  if (process.platform === 'linux') return verifyLinuxListener(port);
  if (process.platform === 'darwin') return verifyMacListener(port);
  if (process.platform === 'win32') return verifyWindowsListener(port);
  return { verified: false, executable: '' };
}

async function inspectTarget(target) {
  const result = await cdpSend(target.loopbackWebSocketUrl, 'Runtime.evaluate', {
    expression: codexProbeExpression(),
    returnByValue: true,
    awaitPromise: false,
  });
  const probe = result?.result?.value || null;
  const host = String(probe?.host || '').toLowerCase();
  const officialHost = host === 'chatgpt.com' || host.endsWith('.chatgpt.com');
  return {
    probe,
    isCodex: Boolean(officialHost && probe?.codexLabel && probe?.taskAction),
  };
}

async function injectIntoTargets(port, source) {
  const runtime = await verifyDesktopProcess(port);
  if (!runtime.verified) {
    console.warn('CDP respondeu, mas o processo não foi identificado como ChatGPT/Codex Desktop. Nenhuma injeção será feita.');
    return 0;
  }
  const targets = await fetchTargets(port);
  if (!targets.length) {
    console.log('CDP ativo, mas nenhuma janela de página está disponível.');
    return 0;
  }

  let injected = 0;
  for (const target of targets) {
    try {
      const inspected = await inspectTarget(target);
      if (!inspected.isCodex) {
        console.log('Ignorado (Codex não confirmado): ' + (target.title || target.url));
        continue;
      }
      if (inspected.probe?.installed) continue;
      await cdpSend(target.loopbackWebSocketUrl, 'Runtime.evaluate', {
        expression: source,
        awaitPromise: false,
        returnByValue: false,
      });
      console.log('Wallpaper injetado na superfície Codex: ' + (target.title || target.url));
      injected++;
    } catch (error) {
      console.warn('Falha ao inspecionar ' + (target.title || target.url) + ': ' + error.message);
    }
  }
  return injected;
}

async function waitForCdp(port, timeoutMs = 30000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const targets = await fetchTargets(port);
      if (targets.length) return targets;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error(
    'CDP não ficou disponível em 127.0.0.1:' + port +
    '. Esta versão do aplicativo pode não aceitar --remote-debugging-port; nenhuma injeção foi feita.'
  );
}

async function watchTargets(port, source, signal) {
  let connected = false;
  let runtimeVerified = false;
  let runtimeCheckedAt = 0;
  const reported = new Map();
  while (!signal.aborted) {
    try {
      if (!runtimeVerified || Date.now() - runtimeCheckedAt > 8000) {
        const runtime = await verifyDesktopProcess(port);
        runtimeVerified = runtime.verified;
        runtimeCheckedAt = Date.now();
      }
      if (!runtimeVerified) {
        if (connected) console.warn('A identidade do processo desktop não pôde ser confirmada. A injeção foi suspensa.');
        connected = false;
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
        continue;
      }
      const targets = await fetchTargets(port);
      if (!connected) console.log('CDP conectado ao processo ChatGPT/Codex Desktop em 127.0.0.1:' + port + '. Monitorando janelas e navegações...');
      connected = true;
      for (const target of targets) {
        try {
          const inspected = await inspectTarget(target);
          if (!inspected.isCodex) {
            const key = target.id + ':not-codex';
            const last = reported.get(key) || 0;
            if (Date.now() - last > 15000) {
              console.log('Aguardando a interface Codex nesta janela: ' + (target.title || target.url));
              reported.set(key, Date.now());
            }
            continue;
          }
          if (inspected.probe?.installed) continue;
          await cdpSend(target.loopbackWebSocketUrl, 'Runtime.evaluate', {
            expression: source,
            awaitPromise: false,
            returnByValue: false,
          });
          console.log('Wallpaper aplicado/reaplicado: ' + (target.title || target.url));
        } catch (error) {
          console.warn('Janela CDP temporariamente indisponível: ' + error.message);
        }
      }
    } catch {
      if (connected) console.warn('CDP desconectado. Aguardando o aplicativo voltar...');
      connected = false;
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

async function runWatcher(port, source) {
  const controller = new AbortController();
  const stop = () => controller.abort();
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    await watchTargets(port, source, controller.signal);
  } finally {
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.cmd === 'list-themes') {
    const themes = loadThemes();
    for (const theme of themes) {
      console.log(
        theme.id.padEnd(18) + ' | ' +
        (theme.light ? 'Light' : 'Dark ').padEnd(5) + ' | ' +
        theme.category.padEnd(11) + ' | ' + theme.name
      );
    }
    console.log(
      '\\nTotal: ' + themes.length + ' temas (' +
      themes.filter((theme) => theme.light).length + ' claros, ' +
      themes.filter((theme) => !theme.light).length + ' escuros)'
    );
    return;
  }

  if (args.cmd === 'export-theme') {
    console.log(exportCodexThemeString(args.theme || 'aurora'));
    console.warn('Compatibilidade da importação depende da versão instalada do Codex; este comando apenas exporta o payload.');
    return;
  }

  if (args.cmd === 'status') {
    try {
      const runtime = await verifyDesktopProcess(args.port);
      if (!runtime.verified) {
        console.log('CDP respondeu em 127.0.0.1:' + args.port + ', mas não foi possível confirmar o processo ChatGPT/Codex Desktop.');
        return;
      }
      const targets = await fetchTargets(args.port);
      console.log('Processo desktop confirmado: ' + runtime.executable);
      console.log('CDP local ativo em 127.0.0.1:' + args.port + ' (' + targets.length + ' página(s)):');
      for (const target of targets) {
        try {
          const inspected = await inspectTarget(target);
          console.log(
            '  - ' + (inspected.isCodex ? '[Codex confirmado] ' : '[não confirmado] ') +
            (target.title || target.url)
          );
        } catch {
          console.log('  - [não inspecionado] ' + (target.title || target.url));
        }
      }
    } catch {
      console.log('Nenhuma instância CDP local encontrada em 127.0.0.1:' + args.port + '.');
    }
    return;
  }

  if (args.cmd === 'attach' || args.cmd === 'launch') {
    if (!fs.existsSync(BUNDLE_PATH)) {
      throw new Error('Bundle não encontrado: ' + BUNDLE_PATH + '. Execute: npm run build:codex');
    }
    const source = fs.readFileSync(BUNDLE_PATH, 'utf8');

    if (args.cmd === 'launch') {
      let endpointInUse = false;
      try {
        await fetchTargets(args.port);
        endpointInUse = true;
      } catch {}
      if (endpointInUse) {
        throw new Error(
          'A porta 127.0.0.1:' + args.port +
          ' já está em uso. Por segurança, não vou assumir que pertence ao Codex. Use attach somente se o app foi iniciado por você com essa porta.'
        );
      }

      const executable = findCodexExecutable(args.app);
      if (!executable) {
        throw new Error(
          'Aplicativo ChatGPT/Codex Desktop não encontrado. Informe o binário com --app /caminho/para/chatgpt.'
        );
      }
      const child = spawn(executable, [
        '--remote-debugging-address=127.0.0.1',
        '--remote-debugging-port=' + args.port,
      ], {
        detached: true,
        stdio: 'ignore',
      });
      await new Promise((resolve, reject) => {
        child.once('spawn', resolve);
        child.once('error', reject);
      });
      child.unref();
      console.log('Aplicativo iniciado: ' + executable + ' (pid ' + child.pid + ')');
    }

    await waitForCdp(args.port);
    const count = await injectIntoTargets(args.port, source);
    if (!count) {
      console.log('Nenhuma janela foi alterada. O bundle só é injetado após confirmação da interface Codex.');
    }
    if (args.watch) await runWatcher(args.port, source);
    return;
  }

  console.log(
    'AI ASCII Wallpapers — Codex Desktop\\n\\n' +
    'Uso:\\n' +
    '  node bin/codex-wallpapers.mjs launch [--app /caminho/chatgpt] [--port 9222] [--once]\\n' +
    '  node bin/codex-wallpapers.mjs attach [--port 9222] [--once]\\n' +
    '  node bin/codex-wallpapers.mjs status [--port 9222]\\n' +
    '  node bin/codex-wallpapers.mjs export-theme <id>\\n' +
    '  node bin/codex-wallpapers.mjs list-themes\\n\\n' +
    'launch/attach monitoram por padrão novas janelas, recarregamentos e reinicializações.\\n' +
    'A comunicação CDP é limitada a 127.0.0.1 e só injeta após confirmar sinais visíveis do Codex.'
  );
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error('Erro: ' + (error?.message || error));
    process.exitCode = 1;
  });
}
