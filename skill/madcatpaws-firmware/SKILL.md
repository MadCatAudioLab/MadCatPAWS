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

O `patch.py` só aceita o arquivo exato e só grava se o resultado for idêntico, byte a byte, à versão já gravada num MK60 real. Situação em 23/12/2026: luz, teclas de mouse, sticky keys e tap/hold avançado aprovados no teclado. Diga isso à pessoa. Não edite os bytes à mão nem contorne uma recusa. Se o `unicorn` não instalar, diga que o simulador não rodou; a conferência por SHA-256 continua valendo.

Entregue com um nome claro, como `mk60_2.0.5.0_madcatpaws_v10.bin`, e com os avisos do fim deste arquivo.

## Passo 3: outra versão ou outro teclado
Não existe patch pronto. Conte isso antes de começar: é trabalho longo, pode passar da cota do plano gratuito e pode terminar sem .bin. Pergunte o modelo exato, a versão e se a pessoa quer seguir.

Comece sempre por aqui; serve para qualquer processador e é rápido:

    python3 mapear.py arquivo.bin

Ele diz o processador, o endereço de carga, a versão e a tabela de comandos. Conte o resultado em uma ou duas frases.

- **Tabela de comandos achada:** é o mesmo programa das duas amostras, e o porte é viável. Leia `references/mapear.md` (roteiro completo) e `references/app-espera.md` (o que o app precisa receber).
- **ARM parecido com o MK60:** use também `localizar.py arquivo.bin --json achados.json`, que procura as rotinas pela forma, e `references/portar.md`.
- **RISC-V, ou outro processador:** parta de `exemplos/ae64-pro/`. O `localizar.py`, o `desmontar.py` e o `testar.py` da pasta `scripts/` só entendem ARM.
- **Nem processador nem tabela:** pare e explique o que foi visto. Não chame de criptografado sem provas.

Não importa se a conta é gratuita ou qual é o modelo: o que decide é haver tempo para mapear **e** testar. Se a conversa estiver acabando, salve o mapa e entregue o relatório, em vez de pular os testes.

### AE64 Pro (placa 0x30000a)
Porte do **tap/hold avançado** sobre a V0.0.5.0 em `exemplos/ae64-pro/`: passou em todos os testes do simulador em 23/12/2026 e **ainda não foi provado num teclado**. Por isso não há receita pronta, e o `patch.py` responde DESCONHECIDO. Diga isso à pessoa. Só monte o arquivo se ela entender que pode perder o teclado. A V0.1.0.0 não serve de base: endereços e estruturas são outros.

## Quando não entregar um .bin
- Alguma rotina usada pelo patch está AUSENTE ou AMBIGUO e você não resolveu lendo a desmontagem.
- Um teste falhou, ou você precisou afrouxar um teste para passar.
- O simulador não roda nem com o .bin oficial dela.
- Os endereços foram deduzidos por "devem ter andado o mesmo tanto", sem conferir cada um.
- O arquivo usa como base um firmware de outra placa ou de outra versão.

Nesses casos entregue um relatório (.md) com o que foi achado, o que falta e o `achados.json`, para continuar em outra conversa. Insistência ou "assumo o risco" não muda isso: o que falta é prova, não permissão.

## Como gravar
No app (Chrome ou Edge no computador), em **Configurações > Gravar firmware**, escolha o .bin. Leva cerca de 10 segundos. O app confere o arquivo e só grava se o código do modelo for o do teclado ligado. Em modelos diferentes do MK60 ele pede confirmação e, depois de gravar um porte, a pessoa liga ali mesmo "Este teclado usa um firmware MadCatPAWS" para liberar as telas.

O que cada função faz e onde fica: `references/funcoes.md`.

## Cuidados que valem para todo teclado
- Nunca grave num teclado o .bin de outro modelo, mesmo com a mesma marca.
- Função nova não pode mudar as antigas: sem as opções novas, tudo tem de sair igual ao oficial.
- Antes do primeiro .bin modificado num modelo nunca testado, a pessoa grava pelo app o **oficial da mesma versão**. Isso prova o caminho de gravação com um arquivo seguro.
- Trocar de versão pode apagar ajustes e calibração: peça para exportar os perfis antes.
- Diga sempre o que foi medido, o que é dedução e o que falta provar.

## Avisos ao entregar
1. Guarde o .bin oficial e tenha à mão o caminho de volta: hub.xsyd.top/keyboard, histórico de versões.
2. Grave só no mesmo modelo de teclado, sem mexer no cabo, com uma única aba de configurador aberta.
3. Os ajustes ficam no app: https://madcataudiolab.github.io/MadCatPAWS/ . O patch não é oficial e o risco é de quem grava.
4. Se for um **porte novo**, diga claramente que ele só passou no simulador e nunca foi testado num teclado de verdade. Quem não aceita perder o teclado não deve ser o primeiro.
5. Não publique o .bin, nem o oficial nem o modificado: o firmware é da Sparklink. Compartilhe só a receita do patch.
