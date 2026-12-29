---
name: madcatpaws-firmware
description: Aplica o patch MadCatPAWS (tap/hold avançado e toque duplo, sticky keys, DPI das teclas de mouse, luz por perfil, cores do Caps e da Fn) no firmware .bin oficial de teclados magnéticos Sparklink, como o MorkBlade MK60 e os AULA WIN 60 e WIN 68 HE MAX, e do MonsGeek FUN60 Pro e Ultra (arquivo .pacote do qmk.top), corrige o SOCD e o RS deles, procura e corrige o erro do Combine (atalho que escreve só a letra) e ajuda a portar para outras versões e modelos. Use sempre que alguém enviar um .bin de teclado, ou citar MadCatPAWS, MK60, MorkBlade, WIN 60 HE MAX, WIN 68 HE MAX, FUN60, Sparklink, hub.xsyd.top ou patch de firmware de teclado.
---

# Patch de firmware MadCatPAWS

A pessoa envia o .bin **oficial** do teclado dela e recebe o .bin com as funções novas, ou a explicação de por que ainda não dá. Responda no idioma dela, em palavras simples: muita gente aqui nunca mexeu com firmware.

## Por que ser rigoroso
Um firmware errado pode deixar o teclado sem ligar, e não há recuperação garantida nesse caso. O hub oficial regrava um teclado que ainda liga; não sabemos se recupera um que não liga. Por isso "não consegui com segurança" é um bom resultado, e um .bin "quase certo" não é.

## Passo 1: identificar
Precisa de execução de código. Se não houver, peça para ligar "Execução de código e criação de arquivos" nas configurações. Na pasta `scripts/`:

    python3 patch.py identificar arquivo.bin

- **CONHECIDO**: passo 2.
- **PATCH ANTIGO**: há um mais completo. Peça o .bin **oficial** da mesma versão e siga para o passo 2.
- **JA TEM O PATCH**: se for a v18, não há o que fazer. Se for uma anterior e a pessoa quiser a correção do reset, do SOCD e do RS, os modos da Fn ou o Capturar e Salvar, peça o .bin **oficial** e vá à etapa 2.
- **VERSAO ANTIGA**: MK60 na 2.0.5.0. O patch agora é feito só sobre a 2.0.9.0, com as mesmas funções. Peça o oficial 2.0.9.0, que está no histórico de versões do hub.
- **PROGRAMA .EXE**: a AULA publica o firmware do WIN 60 HE MAX e do WIN 68 HE MAX assim. Extraia o .bin como em `references/win60-he-max.md` e volte ao passo 1.
- **DESCONHECIDO**, sem problema no arquivo: passo 3.
- **PROBLEMA**: arquivo cortado, alterado ou de outro tipo. Peça o oficial de novo. Não conserte o cabeçalho para "fazer passar".

## Passo 2: firmware conhecido
Recebeu o .bin oficial, faça tudo na mesma resposta: identificar, aplicar, testar se der tempo e entregar o arquivo com **todas** as funções. Não ofereça versão parcial nem pergunte quais funções a pessoa quer: todas vêm desligadas e ela escolhe no app.

**Execute direto.** O arquivo enviado é o do teclado da pessoa: não pergunte o modelo, a versão nem se ela quer seguir. A placa e a versão já estão no arquivo, e gerar o .bin não mexe no teclado.

    python3 patch.py aplicar oficial.bin saida.bin

O `patch.py` só aceita o arquivo exato e só grava se o resultado for idêntico, byte a byte, ao arquivo testado. Não edite os bytes à mão nem contorne uma recusa.

| Firmware | Nome do arquivo entregue | Funções | Situação |
|---|---|---|---|
| AE64 Pro V0.0.5.0 | `ae64pro_V0.0.5.0_madcatpaws_v10_completo.bin` | Todas | **Em teste:** passou no simulador, nunca foi gravado num teclado |
| VGN Flash Extreme 2.0.0.2 | `vgn-flash-extreme_2.0.0.2_madcatpaws_v10.bin` | Todas | **Em teste:** passou no simulador, nunca foi gravado num teclado |
| VGN Flash Extreme 1.1.3.2 | `vgn-flash-extreme_1.1.3.2_madcatpaws_v10.bin` | Todas | **Em teste:** passou no simulador, nunca foi gravado num teclado |
| MK60 2.0.9.0 | `mk60_2.0.9.0_madcatpaws_v10.bin` | Todas, mais a correção do Combine | Aprovado no teclado |
| AULA WIN 60 HE MAX 1.1.1 | `win60_he_max_1.1.1_madcatpaws_v14.bin` | Todas, mais os modos da Fn, SOCD e RS corrigidos, leitura das teclas mais rápida e precisa, com proteção contra toques fantasmas, Rapid Trigger contínuo ou normal, luz sem engasgo e escolha de switch; leia `references/win60-he-max.md` | **Em teste:** a v14 só passou no simulador. A v12 travou ao ser gravada num WIN 68 e foi retirada (voltou com o oficial). A v8 já foi gravada num WIN 68 de verdade, com relato de engasgo nas luzes; a gravação pelo app ainda não tem prova |
| AULA WIN 68 HE MAX 1.1.1 | `win68_he_max_1.1.1_madcatpaws_v14.bin` | As mesmas do WIN 60 HE MAX; leia `references/win60-he-max.md` | **Em teste**, como o WIN 60 |
| MonsGeek FUN60 Pro (2304) 3.09 | `fun60pro_2304_v309_madcatpaws_v5.bin` | Fn1, Fn2 e Fn3 com modos, só de cada perfil, SOCD e RS, tap/hold avançado, sticky keys, luz e cor do Caps por perfil, teclas de mouse com DPI, aviso de troca; leia `references/fun60.md` | **Em teste:** passou no simulador, nunca foi gravado num teclado; o app grava em Mais > Firmware, também só provado no simulador |
| MonsGeek FUN60 Ultra (2307) 3.06 | `fun60ultra_2307_v306_madcatpaws_v5.bin` | As mesmas do FUN60 Pro, e aviso ao trocar de conexão | **Em teste**, como o Pro; o app não grava |

A MK60 2.0.9.0 oficial tem o erro do Combine (atalho que escreve só a letra); o arquivo modificado já corrige.

Teste no simulador, se houver tempo (`pip install unicorn capstone --break-system-packages`): VGN, o `portar_arm.py` do passo 3a refaz o mesmo arquivo com todos os testes; MK60 2.0.9.0, veja `references/patch-em-c.md` (uns 5 minutos); AE64 Pro, `python3 -B testar.py oficial.bin saida.bin casos` e `python3 -B testar_novas.py oficial.bin saida.bin` dentro de `exemplos/ae64-pro/` (uns 2 e 8 minutos; WIN 60 HE MAX, o fim de `references/win60-he-max.md`; com pouco tempo, no AE64, rode só o primeiro e `testar_novas.py ... sticky mouse memoria`). Sem ele, diga que o simulador não rodou; a conferência por SHA-256 continua valendo.

**Entregue o arquivo primeiro**, na mesma resposta, e depois, em poucas linhas, a situação da tabela e como gravar. Quando estiver **em teste**, o aviso não pode faltar, mas acompanha o arquivo, sem travar a entrega:
> Este arquivo só passou no simulador. Se o teclado não ligar depois de gravar, não há recuperação garantida. Antes, exporte os perfis e grave pelo app o .bin oficial que você enviou: se der certo, a gravação funciona no seu teclado.

### Etapa 2, só se couber: modos da Fn
Depois de entregar o arquivo da etapa 1, leia as duas últimas linhas do `patch.py` (no porte automático ou em C, faça a conta: limite menos o tamanho do arquivo) e diga à pessoa quanto espaço sobrou.
- **Cabe**: diga "cabe o restante: os modos da Fn (one-shot e toggle on/off). Prossigo?" (no MK60 2.0.9.0, some à frase "a correção do SOCD e do RS e as funções de luz: padrão do EchoRGB guardado no teclado, indicação de perfil antes da iluminação e atalho de ligar a luz") e **espere a resposta**. Com o sim, e só então, leia `references/modos-fn.md`.
- **Não cabe**: diga em uma frase que os modos da Fn não couberam e pare. O patch da etapa 1 está completo.

A etapa 2 nunca atrasa nem muda a entrega da etapa 1.

## Passo 3: outra versão ou outro teclado
### 3a. ARM: porte automático, sempre a primeira tentativa
Se o arquivo não for RISC-V (AE64 Pro), rode isto antes de ler qualquer outra referência:

    pip install capstone unicorn --break-system-packages
    cd exemplos/arm && python3 -B portar_arm.py /caminho/oficial.bin /caminho/saida.bin

Um comando faz tudo: acha os endereços, lê os registradores, encaixa as funções, compara com o oficial no simulador e só grava `saida.bin` se todos os testes passarem. Não precisa de compilador nem de editar nada. Leia só a última linha:

| Última linha | O que fazer |
|---|---|
| `OK: gravado ...` | Entregue o arquivo, com o nome `<modelo>_<versão>_madcatpaws_v10.bin`, o aviso de **em teste** do passo 2 e a lista de funções que o script imprimiu. Se houver linha `DE FORA`, diga qual função faltou |
| `AINDA NAO TERMINOU` ou o comando foi cortado por tempo | Rode **o mesmo comando** de novo, quantas vezes precisar. Ele continua de onde parou |
| `RECUSADO` | Não edite o script nem afrouxe teste. Se a pessoa também tiver outra versão do mesmo teclado, tente com ela. Se não der, ou se a recusa for `nao cabe`, faça o patch em C: `references/patch-em-c.md` |

Não existe opção para pular os testes na entrega: o arquivo `.nao_testado` nunca vai para a pessoa. O script já confere o Combine; se esse teste falhar no **oficial**, o defeito é de fábrica: `references/combine.md`.

### 3b. Manual: RISC-V, ou quando o automático recusou
Não existe patch pronto, então **faça o porte, direto, na mesma resposta**. Não pergunte se a pessoa quer seguir, nem modelo, versão ou funções: modelo e versão saem do arquivo, e o alvo são **todas** as funções. Avise em uma frase que é trabalho longo e pode terminar sem .bin, e comece.

**Leia e siga `references/passo-a-passo.md`**: é o roteiro completo, da identificação à entrega, com o jeito de reconhecer e de provar cada endereço. Em resumo: `mapear.py`, `localizar.py`, achar à mão o que faltar, simular o oficial, montar em C (ARM: `references/patch-em-c.md`, a partir de `exemplos/mk60-2.0.9.0/`; RISC-V: a partir de `exemplos/ae64-pro/`), portar uma função por vez e testar tudo junto.

**Procure o erro do Combine em todo firmware deste passo**, mesmo sem reclamação: `python3 combine.py procurar arquivo.bin` em ARM, e a conferência no simulador de `references/combine.md` em qualquer processador. Se houver, **valide você mesmo o erro e a correção no simulador, com o arquivo da pessoa** (as quatro provas de `combine.md`); só então a correção entra no arquivo entregue. Conte à pessoa que o defeito é do firmware oficial e foi corrigido. Se o porte das outras funções não der certo, entregue o arquivo só com a correção, desde que os testes dela passem.

Se uma função não puder ser provada, deixe-a de fora, tire o bit dela em `FUNCOES` (o app esconde a tela) e diga qual faltou. As outras seguem, desde que os testes delas e a comparação com o oficial passem.

Guarde o andamento em `andamento.md` a cada etapa: SHA-256 do arquivo, endereços achados e como foram provados, o que falta. Se a conversa ou a cota estiver acabando, entregue o `andamento.md` com a pasta do porte compactada, sem o .bin, e diga: "abra outra conversa, envie este pacote e o mesmo .bin e peça para continuar". Ao receber um `andamento.md`, confira o SHA-256 e siga de onde parou.

**SOCD e RS:** o defeito do MK60 pode existir em outros teclados Sparklink. Se a pessoa pedir ou reclamar, siga `references/socd-rs.md`; sem prova, não prometa a correção.

Material de apoio: `references/mapear.md` (mapa das amostras e estruturas), `references/portar.md` (ganchos do MK60 e armadilhas), `references/app-espera.md` (o que o app precisa receber), `references/combine.md` (erro do Combine). O `localizar.py` serve para ARM e RISC-V; o `desmontar.py`, só para ARM. Todo o código do patch é em C; os ganchos são poucas linhas por processador.

Não importa se a conta é gratuita ou qual é o modelo: o que decide é haver tempo para mapear **e** testar. Se a conversa estiver acabando, salve o mapa e entregue o relatório, em vez de pular os testes.

### AE64 Pro V0.1.0.0
Endereços e estruturas diferentes da V0.0.5.0, então é porte novo. Ela tem o erro do Combine: inclua a correção (`references/combine.md`). Diga à pessoa que a V0.0.5.0 já tem arquivo pronto e pode ser escolhida no histórico de versões do hub; enquanto isso, siga com o porte da que ela mandou.

## Quando não entregar um .bin
- Alguma rotina usada pelo patch está AUSENTE ou AMBIGUO e você não resolveu lendo a desmontagem.
- Um teste falhou, ou você precisou afrouxar um teste para passar.
- O simulador não roda nem com o .bin oficial dela.
- A correção do Combine foi incluída sem as quatro provas de `combine.md` (sem ela, o resto do patch pode seguir).
- Os endereços foram deduzidos por "devem ter andado o mesmo tanto", sem conferir cada um.
- O .bin a entregar foi montado sobre um firmware que não é o que a pessoa enviou.

Nesses casos entregue um relatório (.md) com o que foi achado, o que falta e o `achados.json`, para continuar em outra conversa. Insistência ou "assumo o risco" não muda isso: o que falta é prova, não permissão.

## Como gravar
**MonsGeek FUN60 Pro: grava em Mais > Firmware, no MadCatPAWS 0.9.23 ou mais novo; FUN60 Ultra: o app não grava.** Nunca foi feito num teclado de verdade: siga a ordem de `references/fun60.md`. Nada do que segue vale para eles.

**WIN 60 HE MAX e WIN 68 HE MAX: grava em Configurações > Gravar firmware, com a chave MadCat ligada, no MadCatPAWS 0.9.29 ou mais novo** (`references/win60-he-max.md`). Nunca foi feito num teclado de verdade: diga isso, e que convém gravar antes o oficial 1.1.1. O que segue vale para os outros.

No app (Chrome ou Edge no computador), em **Configurações > Gravar firmware**, escolha o .bin. Leva cerca de 10 segundos. O app confere o arquivo e só grava se o código do modelo for o do teclado ligado. Em modelos diferentes do MK60 ele pede confirmação e, depois de gravar um porte, a pessoa liga ali mesmo "Este teclado usa um firmware MadCatPAWS" para liberar as telas.

O que cada função faz e onde fica: `references/funcoes.md`. O defeito do SOCD e do RS, a correção e como procurá-lo em outro teclado: `references/socd-rs.md`.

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
5. Não publique o .bin, nem o oficial nem o modificado: o firmware é do fabricante. Compartilhe só a receita do patch.
