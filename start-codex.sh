#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

if [ -x "node_modules/.bin/esbuild" ]; then
  echo "Gerando bundle atualizado para Codex Desktop..."
  npm run build:codex
elif [ ! -f "dist-codex/codex-wallpapers.js" ]; then
  echo "Instalando dependências de build..."
  npm install --no-audit --no-fund
  npm run build:codex
else
  echo "Usando o bundle desktop pré-compilado."
fi

if [ "${1:-}" = "attach" ]; then
  node bin/codex-wallpapers.mjs attach "${@:2}"
else
  node bin/codex-wallpapers.mjs launch "$@"
fi
