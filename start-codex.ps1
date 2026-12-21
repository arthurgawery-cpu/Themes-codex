param(
  [string]$App = "",
  [int]$Port = 9222,
  [switch]$Attach
)

Set-Location $PSScriptRoot

if (-not (Test-Path "dist-codex/codex-wallpapers.js")) {
  Write-Host "Gerando bundle para Codex Desktop..."
  npm run build:codex
}

if ($Attach) {
  node bin/codex-wallpapers.mjs attach --port $Port
} elseif ($App) {
  node bin/codex-wallpapers.mjs launch --app $App --port $Port
} else {
  node bin/codex-wallpapers.mjs launch --port $Port
}
