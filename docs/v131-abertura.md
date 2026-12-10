# v131: abertura com ultrapassagem e bandeirada

Antes: só texto animado (logo, barra, "toque para começar") sobre a cena 3D do menu.
Agora, depois da marca do estúdio (1,2 s), roda um filme de 7,2 s no próprio motor 3D, na pista selecionada no menu (sem reconstruir o cenário): câmera longa de TV, câmera atrás do carro (usa o campo de visão e o desfoque da v129) e câmera na linha de chegada. O jogador alcança o líder e vence por 3,6 m. A bandeira quadriculada (CSS, `.intro-flag`) entra na chegada e o título aparece depois (a partir de 7 s, `#intro.film` em style.css).
- Roteiro puro e testável: `introScene(t, L)` em ceremony.js. Carros rivais próprios, montados de `RIVALS`.
- Toque ou tecla em qualquer momento pula (como antes); o aviso "toque para começar" aparece aos 2 s.
- "Reduzir movimento": sem filme, abertura de antes. Só roda na primeira visita da sessão e no "rever abertura".
- Limite conhecido: câmeras fixas por tempo, pensadas para a Crossroads; em outras pistas (curvas na reta) o enquadramento pode mudar.
- Não visto em celular. Teste: `tests/intro-film.cjs`.
