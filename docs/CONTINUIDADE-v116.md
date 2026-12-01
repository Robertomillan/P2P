# Push to Pass • Dossiê de continuidade

Preparado para Roberto Millán em 26/11/2026. Backup técnico e documentação de passagem, sem alteração do jogo ou da publicação.

## 1. Comece aqui

A versão web preservada é a **v116**. O nome atual da interface é Push to Pass; nomes Oval 90 e Indy Retro Racing continuam em partes do projeto por razões históricas. Este documento descreve evidências do código e decisões da conversa, não certifica todos os recursos em aparelho real.

- Código-fonte: `projeto/`.
- Histórico recuperável: `historico/repositorio.bundle` e `historico/commits.txt`.
- Documentação histórica por versão e testes: `projeto/docs/` e `projeto/tests/`.
- Android: projeto Capacitor em `projeto/android/`; APK v114 recebido anteriormente e base v47 em `android-referencia/`.
- A chave de assinatura de teste está em ZIP separado e privado. Não publicar esse arquivo nem enviá-lo junto com o código para terceiros.
- Este pacote não é uma exportação literal de toda a conversa. As decisões relevantes estão sintetizadas aqui; anexos de inspiração e todas as versões intermediárias de APK não estão incluídos.

## 2. Identidade da versão e endereços

Commit web: `60cd995ee1b7fa8a6971d27a5898bf05eb8d54be`.
Histórico Git local: 102 commits, preservado integralmente no bundle.
Site: https://oval-90-roberto.millan0000001.chatgpt.site
Projeto de hospedagem: `appgprj_6a9e0dbba3208191a851782d4cf590a6`.
Versão da plataforma consultada: 102, diferente da numeração v116 do jogo.

O endereço do Git e a hospedagem não foram modificados. O checkout disponível não possui remote configurado: não foi possível registrar uma URL de Git verificável neste pacote. O identificador de hospedagem está preservado em `.openai/hosting.json`. Não confundir a URL pública do jogo com a URL de um repositório Git, nem presumir que seja GitHub. Para voltar a publicar pelo Git existente, usar o endereço e o acesso já mantidos pelo proprietário. O bundle permite recuperação independente desse acesso; não inclui tokens de autenticação.

## 3. Executar no notebook

Instalar Python 3, extrair o ZIP e abrir um terminal na pasta `projeto`:

```sh
python -m http.server 8080 --directory dist
```

Abrir `http://localhost:8080`. O jogo web estático não requer npm para esta execução. Não depender de abrir index.html por duplo clique: usar HTTP evita diferenças de origem, áudio e service worker. A renderização requer WebGL disponível. O áudio normalmente precisa de um gesto do jogador.

Para testar celular na mesma rede, usar o endereço IP local do notebook e porta 8080, liberando essa porta no firewall apenas na rede privada. Isso é teste local, não publicação. Recursos restritos a contexto seguro podem exigir HTTPS. O jogo usa toda a tela; o usuário prefere celular na horizontal e câmera externa.

## 4. Restaurar o Git sem trocar o repositório atual

Dentro da pasta PUSH-TO-PASS:

```sh
git clone historico/repositorio.bundle jogo-restaurado
cd jogo-restaurado
git log -5 --oneline
git remote -v
```

O clone do bundle aponta inicialmente para o arquivo local. Se precisar reconectar ao Git já usado, substituir origin pela URL real existente com `git remote set-url origin URL_EXISTENTE`. Primeiro fazer fetch e comparar as alterações remotas; não usar force push. Se o repositório existente já estiver completo, basta guardar o bundle como backup e continuar trabalhando nele.

O diretório `projeto` é o snapshot legível sem .git; o bundle é a cópia recuperável do histórico. Não copiar caches de build ou credenciais para o Git.

## 5. PRD: objetivo e experiência

Jogo de corrida de monopostos inspirado na experiência arcade de Indy, evoluindo para maior realismo visual e de corrida sem sacrificar fluidez e controles no celular. Não é um simulador calibrado com telemetria real e os circuitos são interpretações, não levantamentos topográficos.

Plataformas: navegador de notebook e celular; empacotamento Android. Multijogador com amigos foi adiado pelo proprietário. Prioridade visual: carros convincentes, pistas reconhecíveis, materiais distintos e ambiente detalhado; evitar poluição no HUD e mensagens sobrepostas.

### Recursos identificados no código/interface

- Corrida, temporada/carreira e recursos de contra o relógio/replay indicados pela interface e módulos existentes.
- Dificuldade, configuração de corrida, piloto local, pinturas e câmeras.
- Geometria e aparência por circuito; biblioteca de 13 pistas abaixo.
- Física com passo fixo de 1/120 s, controles, dinâmica e comportamento de adversários separados em módulos.
- Pit lane, limitador de 120 km/h, serviço e regras de corrida.
- Colisões, danos e estratégias representados no código e na suíte histórica de testes.
- Pódio/cerimônia, áudio e música em módulos próprios.
- Perfil e carreira usam localStorage. Não equivalem a login Google/Apple, conta na nuvem ou ranking global.

A presença de um módulo ou teste não prova correção de todos os seus fluxos. Validar critérios abaixo antes de distribuição comercial.

### Catálogo atual, extraído de tracks.js

| ID interno | Nome exibido | Comprimento configurado | Grid específico |
|---|---|---|---|
| neon | Neon Strip · Las Vegas | 5100 m | 20 |
| portazur | Port Azur | 3800 m | 12 |
| valeverde | Vale Verde Circuit | 4200 m | padrão do modo |
| indianapolis | Crossroads Speedway | 3200 m | padrão do modo |
| daytona | Seabreeze International | 4023.36 m | padrão do modo |
| milwaukee | Lakeside Mile | 1633.49 m | padrão do modo |
| pocono | Pine Ridge Raceway | 4023.36 m | padrão do modo |
| talladega | Red Clay Superspeedway | 4281 m | padrão do modo |
| bristol | Steel Bowl | 858 m | padrão do modo |
| phoenix | Saguaro Raceway | 1640 m | padrão do modo |
| darlington | Blackwood Speedway | 2200 m | padrão do modo |
| gateway | River Bend Raceway | 2012 m | padrão do modo |
| michigan | Great Lakes Speedway | 3219 m | padrão do modo |

IDs históricos podem diferir dos nomes exibidos. Exemplo: indianapolis corresponde a Crossroads e daytona a Seabreeze. O cabeçalho diz até 33 carros, não 33 em todas as pistas: Port Azur define 12 e Neon Strip define 20.

### Decisões do proprietário a preservar

1. Celular: aceleração automática opcional; permitir acelerar, virar e pausar com múltiplos toques. PC mantém controles por teclado.
2. Colisões podem provocar rodadas, mas não podem prender o carro no muro nem impor recuperação excessivamente lenta. Níveis de dirigibilidade devem acomodar jogadores diferentes.
3. Amarela para carro parado/engavetamento ou risco real, não para todo toque. Remover abandonados; IA deve planejar combustível e parada.
4. Pace car com intervenção curta; houve autorização para retornar ao modelo simplificado de entrada/saída. Não reintroduzir espera artificial por um adversário parado no box.
5. Box com separação entre circulação e atendimento, sem sobreposição de carros; muretas impedem entrada depois do ponto correto. Limite solicitado: 120 km/h. Direção livre após serviço, com limitador.
6. P2P recarregado no serviço e efeito de abertura de asa solicitado. Confirmar comportamento atual ao tocar nesses sistemas.
7. Cerimônia de pódio deve celebrar o resultado, com piloto/troféu/champanhe e cenário de pista; não reduzir novamente a três blocos estáticos.
8. Priorizar câmera externa, incluindo posição próxima. Não tratar câmera de bordo como resposta ao pedido de realismo.
9. Efeito de calor rejeitado. Versão visual 2D rejeitada. Não reativar como padrão.
10. Monetização foi discutida, inclusive vídeo recompensado para liberar pistas além da primeira. É intenção de produto, não integração de anúncios validada.

Esses itens são requisitos e histórico de decisões. Os parâmetros atuais do código prevalecem para descrever a implementação; divergências devem virar pendências explícitas, nunca ser escondidas.

## 6. Arquitetura e pontos de manutenção

| Arquivo em dist/ | Responsabilidade principal |
|---|---|
| index.html, style.css | Estrutura, menus, controles visíveis e referências aos assets |
| tracks.js | Catálogo, coordenadas, comprimentos, elevação, inclinação e perfis de pista |
| neon-strip.js | Cenário especial Bellagio, Paris e Venetian |
| engine3d.js, shaders.js | Geometria e renderização WebGL, iluminação e materiais |
| reference-car.js, indy-model.js, car-layouts.js | Modelos e pinturas; verificar quais são carregados no index antes de editar |
| game.js | Estado e laço central da corrida, física e tráfego |
| dynamics.js, racecraft.js, rules.js | Dinâmica, comportamento de corrida e regras/limitador |
| controls.js | Entrada de teclado/toque |
| pit-service.js | Atendimento no box |
| audio.js, music.js | Sons e música |
| ceremony.js, podio.html | Apresentação de fim de prova e pódio |
| pilot.js, pilot-ui.js, career.js | Perfil local e carreira |
| clean-hud.js, menu.js, diagnostics.js | HUD, navegação e diagnóstico |
| sw.js, manifest.webmanifest | Cache e configuração web instalável |

O código usa scripts globais e ordem de carregamento explícita. Não converter módulos isoladamente sem verificar dependências. Arquivos históricos podem permanecer sem carregamento ativo.

### Atenção aos assets com hash

O index carrega cópias em `dist/assets/nome.HASH.js`, não necessariamente o arquivo legível `dist/nome.js`. Editar apenas a cópia sem hash pode produzir a impressão de que a alteração não funcionou. Após editar, gerar nova cópia com hash do conteúdo, atualizar a referência do index e a lista/cache do sw.js. Não remover assets antigos indiscriminadamente enquanto clientes usam caches anteriores. Conferir também referências CSS, imagens e páginas auxiliares.

A v116 usa `neon-strip.7c4a45fba0.js` e `shaders.57753d8338.js`. Não trocar numeração ou hashes para simular atualização sem atualizar bytes. O package.json ainda diz 0.35.0: numerações web, package e Android não estão uniformizadas.

## 7. Android: estado real e recuperação

O projeto versionado usa Capacitor 8.5.2, appId `com.oval90.game`, nome Indy Retro Racing, versionCode 11 e versionName 0.43.0. Android SDK configurado: mínimo 24, compile/target 36; Gradle wrapper 8.14.3. São valores do projeto preservado, NÃO identificação garantida do APK v114.

O APK v114 foi encontrado entre arquivos recebidos. Foi incluído como referência histórica, sem recompilação ou teste de instalação nesta entrega. Não contém necessariamente o cenário web v116. O script histórico v109 substituía assets e alterava o manifesto binário de um APK base v47 para `com.oval90.hudtest`, versão 0.109.0. Esse script está incluído apenas para documentar o caminho usado, não é um pipeline moderno recomendado e não produz sozinho uma atualização assinada válida. O APK base v47 necessário a esse script também foi preservado.

Caminho recomendado para consolidar builds futuros:

1. Instalar ambiente Node/JDK/Android SDK compatível com as versões fixadas no projeto; consultar as exigências do Capacitor antes de atualizar dependências.
2. Em projeto/, executar `npm ci` e `npm run android:sync`.
3. Abrir com `npm run android:open` e sincronizar no Android Studio.
4. Antes de release, alinhar nome, applicationId, versionCode e assinatura com o APK instalado que deve ser atualizado. Não presumir que game e hudtest sejam o mesmo app.
5. Configurar assinatura usando a chave correta, com senha fora do repositório. Gerar APK de teste ou AAB de release conforme a distribuição.
6. Testar instalação limpa E atualização por cima da versão instalada. Não orientar desinstalação sem avisar que o progresso local pode ser perdido.

A chave encontrada chama-se `Indy-Retro-Racing-assinatura-teste.jks`. Não foi testada contra o certificado do APK v114, e sua senha não foi localizada/validada nesta entrega. Preservar a chave não garante compatibilidade de assinatura. O documento histórico `projeto/docs/android.md` retrata uma etapa antiga e contém afirmações já superadas como ausência de APK; usar esta seção como status de transferência.

## 8. Publicação e progresso dos jogadores

O backup não migra nem republica o site. O endereço atual foi mantido. `dist/` é a saída estática e pode ser servida por hospedagem HTTP/HTTPS; a configuração atual de Sites está em `.openai/hosting.json`. Para publicar no fluxo atual, usar a identidade existente e o acesso do proprietário, com código e assets correspondendo ao mesmo commit.

Perfis, recordes e carreira armazenados no navegador NÃO estão no ZIP de código. Eles pertencem ao armazenamento local de cada origem/aparelho. Trocar domínio, apagar dados do navegador ou reinstalar o aplicativo pode afetar esse progresso. Uma exportação/importação de save é uma melhoria de portabilidade a considerar antes de migrações.

## 9. Validação desta entrega e limitações

Em 26/11/2026: snapshot Git limpo no commit registrado; bundle completo verificado; testes `node tests/tracks.cjs` e `node tests/neon115.cjs` passaram. O primeiro usa mensagem histórica 'three closed tracks', mas o código percorre todas as definições. Neon testa geometria finita, afastamento dos marcos, box reto e orçamento inferior a 120 mil triângulos.

As notas v116 registram compilação/link GLES2 e bloqueio da prévia por 'WebGL indisponível' na implementação anterior. Esses registros foram preservados; não houve novo teste visual, FPS em celular ou compilação de APK nesta entrega. Não afirmar que esses testes foram feitos.

Antes de aprovar qualquer próxima versão:
- Notebook e Android/iPhone real: largada, áudio após toque, pausa/retomada, dois dedos e rotação.
- Corrida completa: chegada, classificação e cerimônia, sem controles cobrindo resultado.
- Tráfego: colisões, rodadas, muretas, entrada/saída do box sem sobreposição ou espera indevida.
- Estratégia: combustível em dez voltas, abandonos, amarelas e reinício.
- Desempenho: 15 minutos com grid máximo aplicável, tempo por quadro, aquecimento e variação de qualidade.
- Atualização: nova versão visível, cache correto, progresso preservado e APK instalando sobre a versão anterior.
- Neon Strip: avaliar reconhecimento Bellagio/Paris pela câmera de corrida antes de ampliar arquitetura.

## 10. Pendências e ordem sugerida

P0 • Consolidar pipeline Android e identificar pacote/certificado em uso; documentar a senha da chave em cofre privado, caso disponível.
P0 • Garantir recuperação por clone do bundle e execução HTTP independente do Work.
P1 • Avaliação visual de v116 em aparelho: Bellagio–Paris ainda precisa da aprovação do proprietário.
P1 • Medir renderização e memória no celular; não ampliar detalhes sem orçamento por pista.
P1 • Uniformizar números de versão, revisar testes históricos e automatizar geração dos assets com hash.
P2 • Refinar demais resorts após aprovação do trecho piloto.
P2 • Revisar cerimônia, licenças de recursos e marcas antes da comercialização.
P2 • Exportação/importação de progresso local.
Futuro • Ranking/login em nuvem, amigos/multiplayer, anúncios recompensados e publicação comercial. Não tratados como prontos.

## 11. Histórico resumido

O projeto começou como oval retrô, evoluiu para 3D, novos circuitos e APK. As decisões históricas incluem controles simultâneos, pits separados, danos/rodadas, IA, estratégias, iluminação e materiais, relevo e áudio de contato. O diretório docs contém notas de v52 a v101 e v115/v116, com lacunas. Não inventar notas para as versões ausentes.

v114: base recebida do Claude e preservada no Git.
v115: introdução do cenário específico Neon Strip.
v116: refinamento focado em Bellagio–Paris, fontes animadas e otimização de elementos finos. Venetian e física não foram expandidos nessa revisão.

O histórico de commits preserva os estados efetivos, mas muitas mensagens são genéricas ('Update Site source'); usar diffs e documentos para entender cada mudança. Esta síntese não substitui uma exportação integral da conversa, caso o proprietário queira guardá-la separadamente.

## 12. Instruções para a próxima IA ou pessoa desenvolvedora

Leia este documento e docs/v116-bellagio-paris.md antes de alterar. Verifique o commit real do repositório existente contra este backup, pois ele pode ter avançado. Preserve os avanços do Claude. Não recomece o jogo do zero nem substitua pelo protótipo 2D. Trabalhe em mudanças pequenas, valide lógica e assets, explique limitações visuais e publique apenas no endereço autorizado. Não declare APK atualizado quando só atualizou dist. Nunca invente resultados de testes em aparelho. Priorize a experiência em celular horizontal e HUD limpo. Mantenha chaves e credenciais fora dos commits e pacotes de código compartilháveis.
