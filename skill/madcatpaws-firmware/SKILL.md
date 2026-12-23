---
name: madcatpaws-firmware
description: Aplica o patch MadCatPAWS (tap/hold avançado e toque duplo, sticky keys, DPI das teclas de mouse, luz por perfil, cores do Caps e da Fn) no firmware .bin oficial de teclados magnéticos Sparklink, como o MorkBlade MK60, e ajuda a portar para outras versões e modelos. Use sempre que alguém enviar um .bin de teclado, ou citar MadCatPAWS, MK60, MorkBlade, Sparklink, hub.xsyd.top ou patch de firmware de teclado.
---

# Patch de firmware MadCatPAWS

A pessoa envia o .bin **oficial** do teclado dela e recebe o .bin com as funções novas, ou a explicação de por que ainda não dá. Responda no idioma dela, em palavras simples: muita gente aqui nunca mexeu com firmware.

## Por que ser rigoroso
Um firmware errado pode deixar o teclado sem ligar, e não há recuperação garantida nesse caso. O hub oficial regrava um teclado que ainda liga; não sabemos se recupera um que não liga. Por isso "não consegui com segurança" é um bom resultado, e um .bin "quase certo" não é.

## Passo 1: identificar
Precisa de execução de código. Se não houver, peça para ligar "Execução de código e criação de arquivos" nas configurações. Na pasta `scripts/`:

    python3 patch.py identificar arquivo.bin

- **CONHECIDO**: passo 2.
- **JA TEM O PATCH**: se for a v10, não há o que fazer. Se for a v9, peça o .bin **oficial**: a v10 é feita a partir dele, e os ajustes salvos no teclado continuam valendo.
- **DESCONHECIDO**, sem problema no arquivo: passo 3.
- **PROBLEMA**: arquivo cortado, alterado ou de outro tipo. Peça o oficial de novo. Não conserte o cabeçalho para "fazer passar".

## Passo 2: firmware conhecido
    python3 patch.py aplicar oficial.bin saida.bin
    pip install unicorn capstone --break-system-packages
    python3 testar.py oficial.bin saida.bin

O `patch.py` só aceita o arquivo exato e só grava se o resultado for idêntico, byte a byte, à versão já gravada num MK60 real. Situação em 23/12/2026: luz, teclas de mouse e sticky keys aprovados no teclado; tap/hold avançado e toque duplo passaram no simulador e estavam em teste no teclado. Diga isso à pessoa. Não edite os bytes à mão nem contorne uma recusa. Se o `unicorn` não instalar, diga que o simulador não rodou; a conferência por SHA-256 continua valendo.

Entregue com um nome claro, como `mk60_2.0.5.0_madcatpaws_v10.bin`, e com os avisos do fim deste arquivo.

## Passo 3: outra versão ou outro teclado
Não existe patch pronto. Conte isso antes de começar: é trabalho longo, pode passar da cota do plano gratuito e pode terminar sem .bin. Pergunte o modelo exato, a versão e se a pessoa quer seguir.

Primeiro meça a semelhança, que é rápido:

    python3 localizar.py arquivo.bin --json achados.json

Conte em uma frase quantas rotinas apareceram. Se a base (`comando`, `perfil_*`, `global_*`, `tab_*`) não aparecer, pare aqui e explique: o firmware é diferente demais. Se aparecer, leia `references/portar.md` e siga a ordem de lá.

## Quando não entregar um .bin
- Alguma rotina usada pelo patch está AUSENTE ou AMBIGUO e você não resolveu lendo a desmontagem.
- Um teste falhou, ou você precisou afrouxar um teste para passar.
- O simulador não roda nem com o .bin oficial dela.
- Os endereços foram deduzidos por "devem ter andado o mesmo tanto", sem conferir cada um.

Nesses casos entregue um relatório (.md) com o que foi achado, o que falta e o `achados.json`, para continuar em outra conversa. Insistência ou "assumo o risco" não muda isso: o que falta é prova, não permissão.

## Como gravar
No app (Chrome ou Edge no computador), em **Configurações > Gravar firmware**, escolha o .bin. Leva cerca de 10 segundos. O app confere o arquivo e só grava se o código do modelo for o do teclado ligado. Em modelos diferentes do MK60 ele pede confirmação e, depois de gravar um porte, a pessoa liga ali mesmo "Este teclado usa um firmware MadCatPAWS" para liberar as telas.

O que cada função faz e onde fica: `references/funcoes.md`.

## Avisos ao entregar
1. Guarde o .bin oficial e tenha à mão o caminho de volta: hub.xsyd.top/keyboard, histórico de versões.
2. Grave só no mesmo modelo de teclado, sem mexer no cabo, com uma única aba de configurador aberta.
3. Os ajustes ficam no app: https://madcataudiolab.github.io/MadCatPAWS/ . O patch não é oficial e o risco é de quem grava.
4. Se for um **porte novo**, diga claramente que ele só passou no simulador e nunca foi testado num teclado de verdade. Quem não aceita perder o teclado não deve ser o primeiro.
5. Não publique o .bin, nem o oficial nem o modificado: o firmware é da Sparklink. Compartilhe só a receita do patch.
