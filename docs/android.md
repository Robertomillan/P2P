> **Desatualizado (etapa antiga).** Para o estado real do Android, ver a seção 7 de `CONTINUIDADE-v116.md` e o `LEIA-ME.md`.

# Oval 90: Android de teste

Preparado em 19/09/2026 com Capacitor 8.5.2. O projeto nativo está em `android/` e incorpora os arquivos locais de `dist/`, sem depender do endereço público do jogo.

## Estado verificado

- Instalação das dependências e geração do projeto Android concluídas.
- Arquivos do jogo copiados para os assets Android pelo Capacitor.
- Ainda não há APK compilado, assinatura de distribuição ou teste em aparelho.
- Este ambiente tem Java 17, mas não tem Android SDK/Android Studio configurado. A compilação precisa de um ambiente Android completo.
- Identificador provisório: `com.oval90.game`. Confirmar antes da primeira publicação na loja.
- Ícone e splash ainda são os padrões do projeto de teste; substituir antes de distribuir.

## Gerar um APK de teste

1. Instalar Node 22+ e Android Studio 2025.2.1+ com Android SDK 36 e usar o JDK compatível fornecido pelo Android Studio.
2. Na raiz do projeto: `npm ci`, depois `npm run android:sync`.
3. Executar `npm run android:open`, permitir que o Gradle sincronize e selecionar um aparelho Android conectado.
4. Executar no aparelho ou usar Build > Generate App Bundles or APKs > Generate APKs para o APK de debug.
5. Após qualquer atualização do jogo, repetir `npm run android:sync` antes de compilar.

Referência: https://capacitorjs.com/docs/getting-started/environment-setup

## Validação pendente no aparelho

- Abrir em modo avião, escolher cada uma das três pistas e iniciar a corrida.
- Testar dois dedos, aceleração automática, freio, rotação e bordas seguras da tela.
- Bloquear/desbloquear e trocar de aplicativo; corrida deve pausar, sem controles presos.
- Verificar retomada de áudio após interrupção e botão voltar do Android.
- Rodar 15 minutos com 33 carros; medir fluidez, aquecimento e consumo.
- Verificar pits, bandeiras, rodadas, combustível, classificação e pódio.

Não há anúncios, compras, conta de loja ou serviços externos de monetização integrados nesta etapa.
