# Pista bônus SERRA DO MAR (desenho aprovado em 2026-12-07)

**Pedido:** circuito no estilo dos arcades de rua, com subidas, descidas, montanhas e praias, em voltas e com box. Nome e arte originais.

- Volta de 5 km, curvas para os dois lados; largada e box no plano, à beira-mar; serra de 60 m; mirante; descida; vila.
- Contramão e entrada livre no pit valem como nas outras pistas.
- No menu como **BÔNUS**, liberada; só corrida avulsa e contrarrelógio (fora da temporada).

**Abordagem:** motor atual. Relevo vira `hill` na definição da pista (Port Azur usa o mesmo), cenário em `serra-mar.js`, como `neon-strip.js`.
Descartados: terreno 3D livre (refaz desenho e física) e repintar pista existente (não atende).

**Etapas:** 1) traçado, relevo, box e cenário simples; publicar só com autorização. 2) detalhamento de praia, serra e vila, depois do ok do proprietário.

**Fora da etapa 1:** nada na temporada, sem física nova, sem áudio de mar.

## Plano da etapa 1
1. `tracks.js`: definição `serramar`, `elevation()` lendo `hill`, perfil de piso. Teste: `tests/serra-mar.cjs` (volta fecha, pit plano, relevo de 60 m, trechos não se cruzam, Port Azur inalterado).
2. `serra-mar.js` (terreno, mar, areia, árvores, vila, mirante) e `engine3d.js` (pular cenário plano). Teste: terreno nunca acima do asfalto.
3. Menu, `career.js`, `index.html`, `reference.html`, `sw.js`, versão 127.

## Etapa 2 (pedida em 2026-12-07)
Pista estreita (meia largura 11 m, 9 m no túnel, viaduto e vila; cheia no box e na largada), 5,2 km, cotovelos, chicane, túnel, viaduto, vila de pedra, placas em V, pneus, torcida e marcos.
Desafios de NFS que exigem mecânica nova e ficaram de fora: saltos, derrapagem com bônus, atalhos, tráfego e polícia.
