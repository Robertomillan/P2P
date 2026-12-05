# v123: vibração nas batidas

- `controls.js` `haptic(dano)`: vibra o celular (`navigator.vibrate`) e o primeiro controle conectado (`dual-rumble`), 40–250 ms conforme o dano. `game.js` chama quando a condição do carro cai durante a corrida, mesmo com o som desligado.
- Opção em Configurações > Controles ("Vibração nas batidas"), salva no piloto.
- Limites: não vibra em zebra nem em toque que não causa dano; iPhone (Safari) não tem `navigator.vibrate`. Não testado em celular nem controle reais.
- Teste: `tests/haptic.cjs`.
