import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const zipName = `ai-ascii-wallpapers-v${pkg.version}.zip`;
const zipPath = path.resolve(zipName);
const distDir = path.resolve('dist');

if (!fs.existsSync(distDir)) {
  throw new Error('Pasta dist/ não encontrada. Execute npm run build primeiro.');
}

if (fs.existsSync(zipPath)) {
  fs.unlinkSync(zipPath);
}

execFileSync('zip', ['-r', '-q', zipPath, '.'], { cwd: distDir, stdio: 'inherit' });
const sizeKb = (fs.statSync(zipPath).size / 1024).toFixed(1);
console.log(`ZIP gerado: ${zipPath} (${sizeKb} KB)`);
