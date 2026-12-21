#!/usr/bin/env bash
set -euo pipefail

REPO="arthurgawery-cpu/Themes-codex"
INSTALL_DIR="${THEMES_CODEX_DIR:-$HOME/.local/share/themes-codex}"
BIN_DIR="${HOME}/.local/bin"

echo "=== Themes-codex — Instalador para Linux / macOS ==="

if ! command -v node >/dev/null 2>&1; then
  echo "Erro: Node.js 18+ não encontrado. Instale o Node.js e tente novamente."
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "Erro: Node.js 18+ é necessário (detectado v$(node -v))."
  exit 1
fi

if command -v git >/dev/null 2>&1; then
  if [ -d "$INSTALL_DIR/.git" ]; then
    echo "Atualizando instalação existente em $INSTALL_DIR..."
    git -C "$INSTALL_DIR" pull --ff-only
  else
    echo "Baixando $REPO para $INSTALL_DIR..."
    mkdir -p "$(dirname "$INSTALL_DIR")"
    git clone --depth 1 "https://github.com/${REPO}.git" "$INSTALL_DIR"
  fi
else
  echo "Erro: git não encontrado. Baixe o ZIP em https://github.com/${REPO}/releases"
  exit 1
fi

chmod +x "$INSTALL_DIR/start-codex.sh" "$INSTALL_DIR/bin/codex-wallpapers.mjs"

mkdir -p "$BIN_DIR"
ln -sf "$INSTALL_DIR/start-codex.sh" "$BIN_DIR/themes-codex"

echo ""
echo "✔ Instalação concluída!"
echo "  Pasta: $INSTALL_DIR"
echo "  Comando: themes-codex"
echo ""
echo "Como usar:"
echo "  themes-codex                          # Inicia o app Codex com os 110 temas ASCII"
echo "  themes-codex --app /caminho/Codex     # Se o app estiver em caminho personalizado"
echo "  themes-codex attach                   # Conecta a uma janela já aberta com CDP"
echo ""
echo "Se 'themes-codex' não for encontrado, adicione ao PATH:"
echo "  export PATH=\"\$HOME/.local/bin:\$PATH\""
