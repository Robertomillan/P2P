# Push to Pass (base v128)

Jogo web de corrida em WebGL, JavaScript puro, sem build. Leia `LEIA-ME.md` e `docs/CONTINUIDADE-v116.md` (seção 5: decisões do proprietário) antes de alterar.

- Rodar: `python -m http.server 8080 --directory dist`
- Testes (rodar de dentro desta pasta, caminhos relativos): `node tests/<nome>.cjs` (26 de 56 passam; os 30 que falham já falhavam na v116, não são regressão)
- Versão: um inteiro N igual em `index.html`, `sw.js`, `package.json`, `build.gradle`. Confira com `python -I tools/check_versions.py`
- O `index.html` carrega `dist/assets/*.HASH.js`: editar só `dist/nome.js` não muda o jogo. Gere cópia nova com hash, atualize `index.html` e `sw.js` e troque o nome do cache
- Não apague cópias antigas de `assets/`, não use força no Git, não publique a chave de assinatura (`Push-to-Pass-Assinatura-PRIVADO.zip`, fora do repositório)
- Não afirme teste em aparelho, FPS ou APK atualizado sem ter feito
- `../extraido/` é o backup v116 intacto; `../live121_raw/` são os arquivos baixados do site
