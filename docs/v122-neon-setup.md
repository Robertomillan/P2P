# v122: correção do acerto sugerido na Neon Strip

**Primeira versão feita no Claude Code depois da v121** (base: backup v116 + arquivos publicados da v121, ver `v117-v121.md`).

## Problema
Com a Neon Strip selecionada, abrir a tela de Corrida rápida (ou trocar de pista) lançava `TypeError: undefined is not iterable` em `updateSetupHelp()` (`racecraft.js`). `CarSetup.advice` (em `career.js`) só tinha as 12 pistas antigas; `neon` (v115) ficou sem entrada, e `[aw,ag]=CarSetup.advice[track]` falhava. O jogo seguia, mas o texto de acerto sugerido (asa e marchas) não atualizava e o erro se repetia. Existia desde a v115/v116 e estava no site (v121).

## Correção
`racecraft.js`: `[aw,ag]=CarSetup.advice[track]||CarSetup.advice.indianapolis`. Qualquer pista sem sugestão própria usa a do Crossroads (asa 5, relação média). Texto na Neon: "Sugestão para NEON STRIP: asa 5, relação média."

**Isto é um valor neutro, não uma sugestão ajustada.** A Neon tem 5,1 km, retas longas e curvas de 90°; uma sugestão própria (por exemplo, relação mais longa) deve ser definida depois de jogar a pista e adicionada em `CarSetup.advice`.

## Arquivos
- `dist/racecraft.js` e `dist/assets/racecraft.477613d45b.js` (nova cópia com hash); `index.html` e `sw.js` apontam para ela. A cópia `racecraft.d21a772939.js` continua em `assets/`.
- Versão 121 → 122 em `index.html` (abertura e rodapé), `sw.js` (cache `push-to-pass-v122`), `package.json`, `package-lock.json` e `build.gradle` (`0.122.0`).
- Teste novo: `tests/setup-advice.cjs`. Confere que toda pista do seletor tem sugestão ou fallback e que o `index.html` carrega a cópia igual a `racecraft.js`. Falhava antes da correção (`Sem sugestao de acerto para: neon`) e passa agora.

## Verificação
Navegador do app (localhost): com a Neon selecionada o texto de acerto aparece e cinco trocas de pista (Milwaukee, Neon, Port Azur, Neon) não geraram erro novo no console. Não testado em aparelho nem no site publicado (esta versão ainda não foi publicada).
