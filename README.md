# AI ASCII Wallpapers — Codex Desktop

Camada visual experimental de wallpapers ASCII animados para o aplicativo oficial **ChatGPT Desktop com o modo Codex**. O projeto reaproveita o catálogo e o motor de cenas existentes e injeta a interface na janela do aplicativo somente quando a superfície Codex é identificada.

O projeto é exclusivo do aplicativo desktop. Não é uma extensão, não instala Manifest V3 e não oferece suporte a navegadores, Claude, ChatGPT Web ou sites independentes.

## Estado da integração

A renderização é implementada no renderer web da janela do aplicativo. O launcher tenta iniciar o ChatGPT Desktop com o Chrome DevTools Protocol (CDP) vinculado exclusivamente a 127.0.0.1, inspeciona os alvos locais e só injeta o bundle quando detecta sinais visíveis que identificam a superfície Codex.

**Importante:** a OpenAI documenta o Codex App Server como uma interface JSON-RPC para comunicação com o runtime do agente. Ela não documenta essa interface como API para acrescentar camadas visuais à janela desktop. CDP também não é uma API pública de extensão do Codex nem possui garantia de compatibilidade entre versões. Portanto, a integração visual é experimental e depende de a versão instalada aceitar os parâmetros de depuração. O launcher falha fechado quando não consegue confirmar CDP e a interface Codex. Ele não altera app.asar, binários, assinaturas ou arquivos de instalação.

O teste precisa ser feito na instalação local. A disponibilidade do CDP não pode ser confirmada apenas consultando o código do repositório.

## Recursos presentes no código

- **110 temas**, com 29 variantes claras e 81 escuras, em Nature, Space & Sci-Fi, Sea & Ocean, Abstract, Minimal, Glass, Solar System, Weather e Technology.
- Seletor lateral com prévias animadas, categorias, busca, filtros All / Dark / Light / Minimal / Favorites, favoritos persistidos, Shuffle, Pause, Off e navegação por teclado.
- Canvas 2D com ASCII, Braille, Blocks e Katakana; densidades Fine, Normal e Chunky; intensidade, brilho, contraste, saturação, opacidade, velocidade e FPS.
- Importação local PNG, JPEG, WebP, GIF, MP4 e WebM via IndexedDB, com modos ASCII e Picture e extração de paleta no dispositivo.
- Theme app para adaptar cores da interface, além do modo wallpaper-only.
- React to Codex baseado em sinais visíveis do estado da interface, sem consumir eventos internos não documentados.
- Conversation Dial com conversas expostas pela sidebar e acessíveis por elementos visíveis.
- Atalhos: Ctrl + Alt + W (Themes), Alt + Shift + S (Settings), Esc (fechar painel).
- Limite normal de 30 FPS, redução de até 10 FPS quando a janela perde foco e respeito a prefers-reduced-motion.

Esses recursos estão implementados no código, mas a aparência e os seletores do aplicativo podem mudar entre versões. A compatibilidade visual de cada build precisa ser verificada na instalação-alvo.

## Requisitos

- ChatGPT Desktop instalado com acesso ao modo Codex.
- Node.js 22 ou superior (o launcher usa o WebSocket global do Node).
- Acesso local à porta CDP escolhida, vinculada a 127.0.0.1.
- Dependências npm instaladas para gerar o bundle.

A documentação da OpenAI lista builds de Linux para Ubuntu 24.04/26.04, Debian 13, Fedora 43/44 e Arch. Outras distribuições podem funcionar, mas não são garantidas pela documentação oficial. A instalação do aplicativo e o suporte ao Codex variam conforme a plataforma e a versão.

## Build e execução

Linux / macOS:

~~~bash
npm install
npm run typecheck
npm run package
./start-codex.sh
~~~

Para informar o executável:

~~~bash
./start-codex.sh --app /caminho/para/chatgpt
~~~

Para anexar a uma instância que você iniciou explicitamente com CDP local:

~~~bash
./start-codex.sh attach
~~~

Verificar a porta e os alvos:

~~~bash
node bin/codex-wallpapers.mjs status
~~~

Para executar apenas a verificação/injeção inicial e sair:

~~~bash
node bin/codex-wallpapers.mjs launch --once
~~~

Por padrão, launch e attach permanecem ativos para acompanhar novas janelas, recarregamentos e reconexões após reinicializações. Encerre com Ctrl+C.

Windows:

~~~powershell
npm install
npm run package
.\start-codex.ps1
~~~

O executável pode ser informado com -App "C:\caminho\para\ChatGPT.exe".

### Diagnóstico

- Se a porta já estiver ocupada, launch não assume que pertence ao Codex. Use attach somente quando você tiver iniciado o aplicativo com a porta CDP.
- Se a porta não responder, a versão instalada pode ignorar os parâmetros de depuração. Nenhuma janela será injetada.
- Se o launcher não encontrar sinais de Codex, ele ignora o alvo. Isso evita injetar o bundle em páginas aleatórias acessíveis pela mesma porta.
- export-theme <id> gera um payload codex-theme-v1: para teste manual. A importação e o schema desse formato não foram validados contra todas as versões do aplicativo; não é prometida compatibilidade automática.

## Privacidade e segurança

- O bundle roda localmente dentro da janela do aplicativo.
- Arquivos importados permanecem no IndexedDB local; não são enviados a servidores.
- Não há telemetria, coleta de prompts ou upload de conversas.
- O launcher consulta apenas http://127.0.0.1:<porta> e rejeita endpoints WebSocket externos.
- A injeção exige que o processo que escuta a porta seja identificado como ChatGPT/Codex, além de sinais observáveis da interface Codex; não registra scripts persistentes para todas as navegações.
- O projeto não altera arquivos de instalação nem usa APIs privadas do runtime do agente.

## Desenvolvimento

~~~bash
npm run typecheck
npm run build:codex
npm test
npm run package
~~~

Estrutura principal:

~~~text
bin/codex-wallpapers.mjs
scripts/build-codex.mjs
src/
  content/
    codex-entry.ts
    adapters/
      codex.ts
      types.ts
    overlay.ts
  components/
    theme-picker.ts
    settings.ts
    conversation-dial.ts
    shadow-styles.ts
  renderer/
    ascii-engine.ts
    canvas-renderer.ts
    media-processor.ts
  storage/
    preferences.ts
    indexed-db.ts
  themes/
    catalog.ts
    scenes/engine.js
tests/
start-codex.sh
start-codex.ps1
~~~

## Licença

MIT. Consulte LICENSE e THIRD_PARTY_NOTICES.md para os avisos de atribuição e os termos dos componentes derivados.
