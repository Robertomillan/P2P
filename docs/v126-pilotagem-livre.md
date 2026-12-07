# v126 — contramão e boxes livres

- Rodada que termina virada mais de 90° deixa o carro na contramão; só o jogador (rivais continuam se alinhando). Câmera acompanha, aviso CONTRAMÃO, rivais enxergam o carro vindo.
- Desvirar: abaixo de 25 km/h, acelerador e volante todo para um lado.
- Boxes: em corrida, dirigir para fora da linha interna na janela de entrada já entra (`wantsPit`, x <= -1.02). PIT STOP continua valendo; na contramão não entra. Excesso de velocidade na entrada segue punido.
- Sem bandeira amarela só por andar na contramão (a amarela do jogo neutraliza a prova); batida ou carro parado continuam gerando amarela.
- Limites: o embalo se perde ao assentar no outro sentido; sem ré; replay usa a câmera normal.
- Teste: `node tests/free-drive.cjs`. Não testado em celular.
