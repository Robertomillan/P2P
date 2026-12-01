# v53: corrida somente em 3D

Removidos o seletor de modo leve 2D, a restauração dessa preferência antiga e o fallback automático de corrida 2D. Qualidade Baixa e Automática continuam em WebGL. Canvas 2D continua sendo usado pelo HUD, cockpit e texturas do renderizador 3D.

Falha de criação, de renderização ou perda do contexto WebGL interrompe a corrida e apresenta uma tela com opção de recarregar. A preferência antiga `light` é ignorada e gravada como false ao salvar configurações.

Verificação: análise sintática dos scripts alterados, largada 3D em Chromium, ausência dos controles 2D e simulação de perda de contexto com corrida pausada. Não testado em aparelho físico nesta revisão.
