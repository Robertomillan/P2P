# v130: modelo entrega a taça (só na vitória)

Antes: na premiação o "apresentador" era só um braço desenhado (`.presenter`).
Agora, quando o jogador vence, `victoryStage` (ceremony.js) desenha uma modelo (`.hostess`) que entra pela direita, sobe ao degrau do vencedor e entrega a taça. Depois seguem o champanhe e a comemoração de sempre, atrasados em 4,2 s (`.victory-card.win` em style.css).
- 2º e 3º lugar: cena antiga, sem alteração.
- O filme da vitória dura 18 s (antes 13,5 s). "Ver resultado" continua pulando.
- "Reduzir movimento": a modelo não aparece; a taça já está na mão do vencedor.
- É desenho 2D animado em SVG/CSS, no estilo da cena existente, não figura 3D.
- `podio.html` (prévia) apontava para um CSS que não existe; agora usa o atual.
Não visto em aparelho. Teste: `tests/ceremony-win.cjs`.
