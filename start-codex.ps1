param(
  [string]$App = "",
  [int]$Port = 9222,
  [switch]$Attach
)

Set-Location $PSScriptRoot

if (-not (Test-Path "node_modules/.bin/esbuild")) {
  Write-Host "Instalando dependências de build..."
  npm install --no-audit --no-fund
}

Write-Host "Gerando bundle atualizado para Codex Desktop..."
npm run build:codex

if ($Attach) {
  node bin/codex-wallpapers.mjs attach --port $Port
} elseif ($App) {
  node bin/codex-wallpapers.mjs launch --app $App --port $Port
} else {
  node bin/codex-wallpapers.mjs launch --port $Port
}
