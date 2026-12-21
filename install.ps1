param(
  [string]$InstallDir = "$env:LOCALAPPDATA\themes-codex"
)

$ErrorActionPreference = "Stop"
$Repo = "arthurgawery-cpu/Themes-codex"

Write-Host "=== Themes-codex — Instalador para Windows ===" -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "Node.js 18+ não encontrado. Instale em https://nodejs.org e tente novamente."
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Write-Error "Git não encontrado. Instale o Git ou baixe o ZIP do repositório."
}

if (Test-Path (Join-Path $InstallDir ".git")) {
  Write-Host "Atualizando instalação em $InstallDir..."
  git -C $InstallDir pull --ff-only
} else {
  Write-Host "Baixando $Repo para $InstallDir..."
  New-Item -ItemType Directory -Force -Path (Split-Path $InstallDir) | Out-Null
  git clone --depth 1 "https://github.com/$Repo.git" $InstallDir
}

Write-Host ""
Write-Host "Instalacao concluida em $InstallDir" -ForegroundColor Green
Write-Host "Execute:"
Write-Host "  & `"$InstallDir\start-codex.ps1`""
