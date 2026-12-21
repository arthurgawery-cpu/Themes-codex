import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const releaseDir = path.resolve('release');
const stagingDir = path.join(releaseDir, `themes-codex-v${pkg.version}`);

fs.rmSync(releaseDir, { recursive: true, force: true });
fs.mkdirSync(stagingDir, { recursive: true });

const copyItem = (rel) => {
  const src = path.resolve(rel);
  if (!fs.existsSync(src)) return;
  const dest = path.join(stagingDir, rel);
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const item of fs.readdirSync(src)) {
      copyItem(path.join(rel, item));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
};

// Include everything needed to run directly without npm install/build
for (const item of [
  'dist-codex',
  'bin',
  'src/themes/catalog.ts',
  'start-codex.sh',
  'start-codex.ps1',
  'install.sh',
  'install.ps1',
  'README.md',
  'LICENSE',
  'THIRD_PARTY_NOTICES.md',
  'package.json',
]) {
  copyItem(item);
}

// Keep executable bits
for (const sh of ['start-codex.sh', 'install.sh', 'bin/codex-wallpapers.mjs']) {
  const p = path.join(stagingDir, sh);
  if (fs.existsSync(p)) fs.chmodSync(p, 0o755);
}

const tarName = `themes-codex-v${pkg.version}-linux-macos.tar.gz`;
const zipName = `themes-codex-v${pkg.version}-all-platforms.zip`;

execFileSync('tar', ['-czf', path.join(releaseDir, tarName), '-C', releaseDir, `themes-codex-v${pkg.version}`], {
  stdio: 'inherit',
});
execFileSync('zip', ['-r', '-q', path.join(releaseDir, zipName), `themes-codex-v${pkg.version}`], {
  cwd: releaseDir,
  stdio: 'inherit',
});

// Remove staging directory to keep release/ clean
fs.rmSync(stagingDir, { recursive: true, force: true });

const tarSize = (fs.statSync(path.join(releaseDir, tarName)).size / 1024).toFixed(1);
const zipSize = (fs.statSync(path.join(releaseDir, zipName)).size / 1024).toFixed(1);
console.log(`Gerado release/${tarName} (${tarSize} KB)`);
console.log(`Gerado release/${zipName} (${zipSize} KB)`);
