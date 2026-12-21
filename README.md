# AI ASCII Wallpapers — Codex Desktop (ChatGPT) & Claude

> **Modo Principal — App Desktop Codex (ChatGPT)** (sem modificar `app.asar`!)  
> Execute diretamente via Chrome DevTools Protocol (CDP) em tempo de execução:
>
> ```bash
> # Linux Mint / macOS (inicia o app Codex e injeta os 110 temas ASCII)
> ./start-codex.sh
>
> # Ou informando o caminho do executável:
> ./start-codex.sh --app /caminho/para/o/Codex
>
> # Se o Codex já estiver aberto com --remote-debugging-port=9222:
> ./start-codex.sh attach
>
> # Exportar paleta nativa codex-theme-v1 (Settings → Appearance → Import):
> node bin/codex-wallpapers.mjs export-theme aurora
>
> # Listar os 110 temas:
> node bin/codex-wallpapers.mjs list-themes
> ```
>
> No Windows, use `.\start-codex.ps1` (ou `.\start-codex.ps1 -App "C:\caminho\Codex.exe"`).  
> Depois, dentro do app Codex, clique em **Themes** ou pressione **`Ctrl+Alt+W`** (`Alt+Shift+S` para configurações).

---

O projeto também inclui uma extensão para navegador (**Manifest V3**) compatível com [ChatGPT](https://chatgpt.com/) e [Claude](https://claude.ai/), inspirada e baseada funcionalmente no projeto [antigravity-ascii-wallpapers](https://github.com/erlttt0/antigravity-ascii-wallpapers).

100% local, sem telemetria, sem envio de prompts ou conversas para servidores externos e com adaptadores independentes para cada plataforma.

---

## Principais Recursos

- **110 temas animados únicos** (29 claros e 81 escuros), organizados em 9 categorias expansíveis:
  - **Nature** (29) · **Technology** (15) · **Sea & Ocean** (13) · **Space & Sci-Fi** (12) · **Minimal** (10) · **Weather** (9) · **Solar System** (9) · **Abstract** (7) · **Glass** (6)
- **Seletor lateral (Shadow DOM)** com pré-visualização animada em tempo real, busca por nome e tags, abas **All / Dark / Light / Minimal**, **Shuffle**, **Pause**, **Off** e navegação por teclado (setas + `Esc`).
- **Renderizador próprio em Canvas 2D** com 4 estilos de caracteres (**ASCII**, **Braille**, **Blocks**, **Katakana**), 3 densidades (**Fine**, **Normal**, **Chunky**), e controles de **Intensidade**, **Brilho**, **Contraste**, **Saturação**, **Opacidade** e **Velocidade**.
- **Your Background (IndexedDB)** com upload local de **PNG, JPEG, WebP, GIF, MP4 e WebM**, nos modos:
  - **ASCII Mode**: converte imagens e vídeos em caracteres animados coloridos.
  - **Picture Mode**: exibe a mídia original com controle de escurecimento e extração automática de paleta para a interface.
- **Theme app**: adapta sidebar, cabeçalho, menus, compositor e balões de mensagem às cores do wallpaper — ou desative para usar somente o wallpaper.
- **Reatividade à IA (`React to AI`)**: detecta sinais visíveis da interface quando o ChatGPT ou o Claude estão gerando uma resposta, acelera suavemente a animação e executa um efeito de *ripple* ao concluir.
- **Conversation Dial**: com a sidebar fechada, passe o cursor na borda esquerda para abrir o seletor rápido de conversas visíveis, com ordenação **Recent**, **Oldest** e **A–Z**.
- **Painel de Configurações (`Alt+Shift+S`)**: janela centralizada com busca e 7 páginas (**Wallpaper**, **Your Background**, **Appearance**, **Conversations**, **Activity**, **Performance**, **Updates**).
- **Alto desempenho**: limite configurável de FPS (padrão 30 FPS), redução automática para 10 FPS em segundo plano, modo economia e suporte a `prefers-reduced-motion`.

---

## Atalhos de Teclado

| Atalho | Ação |
|---|---|
| `Ctrl + Alt + W` | Abrir / fechar o seletor de temas |
| `Alt + Shift + S` | Abrir / fechar o painel de configurações |
| `Esc` | Fechar o painel aberto |
| Setas direcionais | Navegar entre os temas no seletor |

---

## Compatibilidade

- Google Chrome
- Chromium
- Microsoft Edge
- Brave

Sites suportados:
- `https://chatgpt.com/`
- `https://claude.ai/`

---

## Instalação no Linux Mint (Chrome / Chromium / Edge / Brave)

### Opção 1: Usando a pasta `dist/`
1. Baixe ou clone este projeto (ou extraia o arquivo `ai-ascii-wallpapers-v1.0.0.zip`).
2. Abra o navegador e acesse a página de extensões:
   - Chrome / Chromium: `chrome://extensions/`
   - Brave: `brave://extensions/`
   - Edge: `edge://extensions/`
3. Ative a opção **Modo do desenvolvedor** (canto superior direito).
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta **`dist/`** (ou a pasta extraída do ZIP).
6. Abra ou recarregue `https://chatgpt.com/` ou `https://claude.ai/`.
7. Clique no botão flutuante **Themes** no canto superior direito ou pressione **`Ctrl + Alt + W`**.

### Atualização
1. Gere ou baixe a nova versão do pacote (`dist/` ou `.zip`).
2. Substitua os arquivos da pasta onde a extensão foi carregada.
3. Em `chrome://extensions/`, clique no ícone **Recarregar** (seta circular) no cartão da extensão **AI ASCII Wallpapers**.
4. Recarregue as abas abertas do ChatGPT/Claude (`F5`).

### Remoção
1. Acesse `chrome://extensions/`.
2. Localize **AI ASCII Wallpapers** e clique em **Remover**.
3. Confirme a remoção e recarregue as abas do ChatGPT/Claude.

---

## Desenvolvimento e Build

Requisitos: **Node.js 18+**.

```bash
npm install
npm run typecheck   # Verifica tipos TypeScript
npm run package     # Gera ícones, build em dist/, executa testes e gera ZIP
```

### Estrutura do Projeto

```text
ai-ascii-wallpapers/
├── manifest.json
├── package.json
├── tsconfig.json
├── LICENSE
├── THIRD_PARTY_NOTICES.md
├── scripts/
│   ├── build.mjs
│   ├── generate-icons.mjs
│   └── package-zip.mjs
├── src/
│   ├── types.ts
│   ├── background/service-worker.ts
│   ├── content/
│   │   ├── index.ts
│   │   ├── overlay.ts
│   │   └── adapters/
│   │       ├── types.ts
│   │       ├── chatgpt.ts
│   │       └── claude.ts
│   ├── renderer/
│   │   ├── ascii-engine.ts
│   │   ├── canvas-renderer.ts
│   │   └── media-processor.ts
│   ├── themes/
│   │   ├── catalog.ts
│   │   └── scenes/engine.js
│   ├── components/
│   │   ├── shadow-styles.ts
│   │   ├── theme-picker.ts
│   │   ├── settings.ts
│   │   └── conversation-dial.ts
│   ├── storage/
│   │   ├── preferences.ts
│   │   └── indexed-db.ts
│   └── popup/
│       ├── popup.html
│       ├── popup.css
│       └── popup.ts
├── public/icons/
├── tests/core.test.mjs
└── dist/
```

---

## Privacidade e Segurança

- **Zero coleta de dados**: nenhum prompt, resposta ou conteúdo de conversa é lido ou enviado.
- **Armazenamento local**: preferências ficam em `chrome.storage.local` e mídias enviadas ficam em `IndexedDB` no seu próprio navegador.
- **Sem APIs privadas**: os adaptadores usam apenas sinais visíveis do DOM e variáveis CSS isoladas.
- **Sem telemetria**: a extensão funciona inteiramente offline após instalada.

---

## Licença e Créditos

Distribuído sob a licença **MIT**. Consulte [LICENSE](LICENSE) e [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Este projeto preserva os avisos de copyright e condições MIT do repositório de referência [erlttt0/antigravity-ascii-wallpapers](https://github.com/erlttt0/antigravity-ascii-wallpapers) (**Copyright © 2026 Mix4o445**), incluindo créditos às contribuições de **NoelDeinhammer** (`SplxtSmly.`).
