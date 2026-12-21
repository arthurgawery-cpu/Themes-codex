#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

if [ ! -f "dist-codex/codex-wallpapers.js" ]; then
  echo "Gerando bundle para Codex Desktop..."
  npm run build:codex
fi

if [ "${1:-}" = "attach" ]; then
  node bin/codex-wallpapers.mjs attach "${@:2}"
else
  node bin/codex-wallpapers.mjs launch "$@"
fi
