# Push to Pass — base v131

Jogo de corrida de monopostos retrô em WebGL (JavaScript puro, sem build), empacotável como PWA e como app Android (Capacitor). Nome visível: **Push to Pass**. Nomes "Oval 90" / "Indy Retro Racing" ficam só em partes históricas (pastas, `appId`, chaves de `localStorage`).

Esta pasta é a **base v131**: o backup v116 (26/11/2026) + os arquivos da v121 publicada no site (`docs/v117-v121.md`) + a correção da Neon Strip (`docs/v122-neon-setup.md`). O backup original está intacto em `../extraido/`.

- Site: https://oval-90-roberto.millan0000001.chatgpt.site (hospedagem `appgprj_6a9e0dbba3208191a851782d4cf590a6`, ver `.openai/hosting.json`)
- Dossiê da passagem v116: `docs/CONTINUIDADE-v116.md` (ou `.html`). Regras e decisões do proprietário estão na seção 5.

## Rodar

```sh
python -m http.server 8080 --directory dist
```

Abra http://localhost:8080 (não abra o `index.html` com duplo clique). O service worker não registra em `localhost`. Precisa de WebGL.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `dist/` | O jogo (scripts globais em ordem fixa, ver `index.html`). Raiz = arquivos legíveis; `assets/` = cópias com hash que o `index.html` carrega. |
| `tests/` | Testes `.cjs` (Node) e 3 scripts `.py` |
| `docs/` | Notas por versão (v52–v101 com lacunas, v115, v116, v117–v121) |
| `tools/check_versions.py` | Confere o número de versão em todos os lugares |
| `android/`, `capacitor.config.json` | Projeto Capacitor 8.5.2, `appId com.oval90.game` |

Mapa dos arquivos de `dist/`: `tracks.js` (catálogo, 14 pistas, cenário), `neon-strip.js` (Las Vegas), `serra-mar.js` (pista bônus), `engine3d.js` + `shaders.js` (WebGL), `reference-car.js` (carro R01), `game.js` (laço da corrida), `racecraft.js`/`rules.js`/`dynamics.js`/`pit-service.js` (corrida, regras, física, box), `controls.js`, `menu.js`, `clean-hud.js`, `ceremony.js`/`podio.html`, `pilot*.js`/`career.js` (progresso local), `sw.js`/`manifest.webmanifest` (PWA).

## Versões: onde o número aparece

A versão do jogo é um inteiro N (hoje **131**). Deve ser igual em:

1. `dist/index.html`: `intro-version` (vN) e o rótulo "VERSÃO N" no rodapé do menu
2. `dist/sw.js`: nome do cache `push-to-pass-vN…`
3. `package.json` e `android/app/build.gradle` (`versionName`): `0.N.0`

Depois de editar, rode `python -I tools/check_versions.py`. O `versionCode` do Android **não** é conferido: só pode crescer em relação ao APK/AAB já instalado ou publicado (decisão manual, ver Android).

## Editar e publicar (assets com hash)

O `index.html` carrega `dist/assets/nome.HASH.js`, não `dist/nome.js`. O HASH são os 10 primeiros caracteres do SHA-256 do conteúdo. Ao editar:

1. Edite o arquivo da raiz (`dist/nome.js`).
2. Copie para `dist/assets/nome.NOVOHASH.js`, atualize `index.html` (e `reference.html` se usar) e a lista `FILES` do `sw.js`.
3. Troque o nome do cache em `sw.js` (`push-to-pass-vN…`). Sem isso, quem já instalou continua com o antigo.
4. Não apague as cópias antigas de `assets/`.

(Os scripts `rehash_assets.py`/`publish_web.py` da estrutura antiga não vieram no backup v116; hoje esse passo é manual.)

## Testes

```sh
node tests/tracks.cjs   # rode de dentro desta pasta: os testes usam caminhos relativos
node tests/neon115.cjs
```

Dos 59 testes `.cjs`, **29 passam**: attack97, ceremony-win, collision84, contact78, contact79, duel96, elevation92, feedback81, free-drive, gaps, haptic, intro-film, kerbs, lighting91, line98, neon115, offline-files, pace90, pilot, pit83, restart75, riviera93, serra-mar, setup-advice, speed-feel, suspension, tires86, tracks, visible-spins. Os outros 30 já falhavam na v116 e na v121, são testes de versões antigas (ex.: `RIVALS is not defined`) e ainda não foram revisados: tratar como dívida, não como regressão.

## Android

Estado real: o APK de referência é o v114 (em `../extraido/PUSH-TO-PASS/android-referencia/`), **não** contém v116/v121. O `appName` agora é "Push to Pass"; `appId` continua `com.oval90.game` (não muda depois de publicar na Play Store). A chave de teste e sua senha não foram validadas contra o APK instalado; está em ZIP separado e privado, fora do repositório. Passos recomendados: seção 7 do dossiê.

## Pendências (ordem sugerida)

- P0 Pipeline Android: identificar pacote e chave do APK em uso; gerar APK da v121; testar instalação limpa e por cima.
- P1 Validar a v121 em aparelho (FPS, câmera próxima, zebras, cenário, Neon Strip Bellagio–Paris).
- P1 Revisar os 30 testes que falham; automatizar o passo de hash.
- P2 Exportar/importar progresso local; decidir o nome ("INDY", "OVAL90 GAMES") antes de publicar; revisar licenças.
