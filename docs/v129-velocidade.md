# v129: sensação de velocidade

Antes: o desfoque radial só aparecia acima de 300 km/h (qualidade alta); o campo de visão da câmera "atrás" quase não mudava (65° → 68°).
Agora, `Oval3D.speedFeel(v)` (engine3d.js) dá três curvas suaves de 60 a 330 km/h:
- campo de visão da câmera "atrás": +9° no máximo (a "perto" já tinha o seu)
- desfoque nas bordas até 0,55 (somado ao do Push to Pass), em `racecraftExtras`
- vento: ruído passa-alta no áudio, ganho quadrático com a velocidade

Não alterado: câmera de bordo, tremor (era de poucos milímetros, não mexi), linhas de velocidade no HUD (removidas de propósito).
Limite conhecido: o desfoque só existe em qualidade alta (o pós-processamento); em média/baixa valem só o campo de visão e o vento.
Não ouvido nem medido em aparelho: o nível do vento (0,35) e o custo em FPS no celular.
Teste: `tests/speed-feel.cjs`.
