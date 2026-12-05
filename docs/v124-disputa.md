# v124: diferença para os rivais e última volta

- Painel de posição: `▲` tempo para o carro imediatamente à frente e `▼` para o de trás (ou `1 v` se houver uma volta de diferença). Ignora carros abandonados; atualiza a cada 0,3 s (`towerStep`, `racecraft.js`).
- Na última volta da corrida, "Volta N / N" vira "ÚLTIMA VOLTA" e fica até a bandeirada (`clean-hud.js`). Sem faixa nova, para não poluir o HUD.
- Teste: `tests/gaps.cjs`. Não testado em celular.
