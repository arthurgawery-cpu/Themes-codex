param(
  [string]$App = "",
  [int]$Port = 9222,
  [switch]$Attach
)

Set-Location $PSScriptRoot

if (Test-Path "node_modules/.bin/esbuild") {
  Write-Host "Gerando bundle atualizado para Codex Desktop..."
  npm run build:codex
} elseif (-not (Test-Path "dist-codex/codex-wallpapers.js")) {
  Write-Host "Instalando dependências de build..."
  npm install --no-audit --no-fund
  npm run build:codex
} else {
  Write-Host "Usando o bundle desktop pré-compilado."
}

if ($Attach) {
  node bin/codex-wallpapers.mjs attach --port $Port
} elseif ($App) {
  node bin/codex-wallpapers.mjs launch --app $App --port $Port
} else {
  node bin/codex-wallpapers.mjs launch --port $Port
}
