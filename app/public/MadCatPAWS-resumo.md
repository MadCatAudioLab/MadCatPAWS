# MadCatPAWS: resumo do projeto

*Purrs After Wicked Sessions*. Atualizado em 30/12/2026, app 0.9.49 e firmware v18 (MK60), com a v19 em teste.

Configurador aberto, no navegador, para teclados magnéticos Sparklink (星闪悦动), mais um firmware modificado com funções que o teclado consegue fazer, mas o programa oficial não oferece. O teclado de referência é o **MorkBlade MK60**.

- **Usar:** https://madcataudiolab.github.io/MadCatPAWS/ (Chrome ou Edge, no computador)
- **Código:** https://github.com/MadCatAudioLab/MadCatPAWS

Tudo fica salvo no próprio teclado. Nenhum programa precisa ficar aberto.

## O que funciona com o firmware oficial
| Área | O que faz |
|---|---|
| Teclas | Troca de teclas em 4 camadas, atalhos (Combine), arrastar e soltar |
| Performance | Acionamento, rapid trigger, zona morta, switches, calibração e teste de curso |
| Teclas avançadas | SOCD (snap tap), DKS, MPT, tap/hold comum, TGL, END e RS |
| Iluminação | Efeitos, cor por tecla, RGB e HEX, efeito ao vivo no desenho |
| Caracteres | º, ª, §, travessão e outros em qualquer tecla, por macro (Windows, Num Lock ligado) |
| Macros e perfis | Gravação de macros, exportar e importar perfis (um por vez ou todos em um .zip), com as luzes decorativas (aceita arquivos do oficial) |
| Firmware | Gravação pelo app, conferindo o arquivo, o modelo e cada bloco |

O app aceita os 586 modelos do hub oficial (lista de 23/12/2026) e mais 2 do v2. **Destes, só o MK60, o AE64 Pro e o VGN Flash Extreme foram usados de verdade.** Os teclados da família antiga da Sparklink (230 modelos na lista de hub.sparklinkplayjoy.com) também são reconhecidos, ainda sem teste em um de verdade.

Teclados do qmk.top (GearHub, do fabricante RongYuan: Akko, Epomaker, MonsGeek, Attack Shark e outros) têm as mesmas funções do site: teclas (combinações, macros, DKS, MT, TGL, Snap), disparo rápido, iluminação, perfil local, calibração e outros ajustes. **Em teste: falta provar num teclado de verdade.** Ficam de fora a atualização de firmware, as imagens da telinha e parte dos sem fio.

Teclados magnéticos AULA (HERO, MINI, F75 HE, WIN e os que usam Sparklink): teclas, acionamento, rapid trigger, iluminação e, na maioria, SOCD, MT, TGL, DKS, macros e calibração. **Em teste: falta provar num teclado de verdade.** A lista está no README.

Teclados MADLIONS (hub.fgg.com.cn, 96 modelos): teclas, acionamento, rapid trigger, calibração, iluminação, luz lateral, SOCD, RS, OKS, MT, TGL, DKS, macros, exportar e importar. **Em teste: falta provar num teclado de verdade.**

## O que o firmware modificado acrescenta
| Função | Situação |
|---|---|
| Cores do Caps Lock e da camada Fn | Aprovada no MK60 |
| Indicação de perfil: teclas à escolha, até 4 cores, piscar ou efeitos, junto da iluminação ou antes dela | Em uso no MK60 |
| Capturar e Salvar: o padrão do EchoRGB guardado no teclado, como iluminação ou como indicação de perfil (só MK60) | Em uso no MK60 |
| SOCD e RS corrigidos: a tecla certa vale sempre, o RS solta no ponto normal, e no SOCD dá para escolher que as duas valham no fundo (só MK60) | Aprovado no MK60 |
| Atalho de ligar a luz: escolher o que a tecla OnOff acende antes de desligar (as duas, só a superior, só a inferior), no teclado todo (só MK60) | Em uso no MK60 |
| Teclas de mouse com velocidade constante e DPI ajustável | Aprovada no MK60 |
| Sticky keys: toque no Shift, solte, e a próxima letra sai maiúscula | Aprovada no MK60 |
| Tap/hold avançado: tocar, segurar e toque duplo com qualquer tecla, caractere, atalho, camada Fn, perfil ou macro | Aprovada no MK60 |
| Modos da Fn: momentary, one-shot ou toggle on/off (só onde couber no firmware) | Aprovado no MK60 |
| Predefinições Colemak-DH e QWERTY, em todas as famílias. Com o patch: letras, Fn1 a Fn3 e tap/hold do Caps e do Enter. Com o firmware de fábrica: só as letras, com o Esc e as camadas Fn originais | Testada no teclado simulado |

Essas telas aparecem com a **chave MadCat** (a da patinha, no topo do app), que vem desligada. **No MK60 com o patch não há chave:** o app reconhece o teclado, habilita tudo e mostra a tag MadCat no lugar dela. Com o firmware oficial, a chave não liga e mostra como conseguir o patch. Desligar a chave só esconde as telas: o que está salvo no teclado continua valendo.

Nenhuma função vem ativada no teclado. O que já existia continua funcionando: se duas funções conflitam, o app avisa e você escolhe uma.

## Como conseguir o firmware modificado
Não distribuímos arquivos de firmware. No app, em Configurações, há uma skill para o Claude: você envia o .bin oficial do seu teclado e recebe o arquivo modificado.
- **O .bin oficial:** o guia da chave MadCat mostra como salvá-lo pelo hub da Sparklink.
- **MK60 com a 2.0.9.0:** a skill gera o arquivo com todas as funções e a correção do Combine. Aprovado no MK60. Depois ela informa o espaço livre e, se você quiser, acrescenta a correção do reset, a do SOCD e do RS, os modos da Fn e as funções de luz (firmware v18, também aprovado no MK60).
- **MK60, próxima versão (v19):** tem as funções da v18, com o código refeito em C em vez de remendos, e corrige defeitos do firmware oficial, como a mudança de tecla que se perdia ao trocar de perfil logo em seguida. **Em teste:** está em uso num MK60 desde 30/12/2026 (liga, digita e troca de perfil), e as outras funções ainda estão sendo conferidas. A skill continua gerando a v18; o app já reconhece o arquivo da v19.
- **AE64 Pro com a V0.0.5.0:** a skill gera o arquivo com todas as funções. Passou no simulador e ainda não foi gravado num teclado de verdade.
- **VGN Flash Extreme com a 2.0.0.2 ou a 1.1.3.2:** a skill gera o arquivo com todas as funções. Passou no simulador e ainda não foi gravado num teclado de verdade.
- **AULA WIN 60 HE MAX e WIN 68 HE MAX com a 1.1.1:** a skill gera o arquivo com todas as funções e os modos da Fn. Nele, Windows ou Mac passa a ser um botão no app, e a tecla de perfil troca na hora. O SOCD responde sem a espera de fábrica, com a opção de as duas teclas valerem no fundo, e o RS não solta mais as duas quando ficam na mesma altura. A leitura das teclas ficou mais rápida e mais precisa, com proteção contra toques fantasmas, dá para escolher qualquer switch da lista (um por vez) o app mostra as cores dos LEDs ao vivo e o Rapid Trigger pode ser contínuo ou normal (de fábrica, só existe o contínuo). A versão anterior (v8) foi gravada num WIN 68 HE MAX de verdade em 27/12/2026, e as luzes engasgavam. No simulador apareceu uma causa: depois do primeiro toque em cada tecla, a leitura dela ficava mais pesada para sempre e sobrava pouco tempo para as luzes. Desde a v10 isso está corrigido, e as teclas paradas são lidas por um caminho mais curto, com menos da metade do trabalho da v9. A v11 também reconhece antes um toque de verdade quando o ponto de acionamento é raso. A v12 travou ao ser gravada num teclado de verdade, que voltou com o oficial, e foi retirada; a causa não está provada. A v13 mantém as teclas paradas no caminho curto o tempo todo (na v11, isso se perdia em cerca de 10 segundos) e tem o mesmo tamanho de envio da v8, a última que gravou. A atual (v14) também percebe antes a volta da tecla no Rapid Trigger. Só passou no simulador; no WIN 60 HE MAX nenhuma foi gravada ainda. O app já grava firmware nesses dois modelos (Configurações, com a chave MadCat): os comandos são iguais, um a um, aos que o hub oficial usou para gravar um WIN 68 HE MAX de verdade, e a gravação pelo próprio app ainda falta confirmar.
- **Atalhos (Combine) que escrevem só a letra:** é um defeito do firmware oficial em algumas versões novas, como a 2.0.9.0 do MK60. A skill procura e corrige. Aprovado no MK60; em outros modelos, falta provar num teclado.
- **MonsGeek FUN60 Pro (2304, só com cabo, firmware 3.09) e FUN60 Ultra (2307, firmware 3.06):** a skill gera o arquivo a partir do `.pacote` do qmk.top, com Fn1, Fn2 e Fn3 exclusivas de cada perfil e em qualquer tecla (momentary, one-shot e toggle), SOCD e RS com todas as regras, tap/hold avançado, sticky keys, luz própria por perfil, cor do Caps Lock por perfil, teclas de mouse com DPI, △ que desce uma camada por vez, Windows/Mac pelo app (só no Pro), predefinições QWERTY e Colemak-DH e aviso ao trocar de perfil (no Ultra, também de conexão). O app mostra no desenho a luz do teclado. Passou no simulador e nunca foi gravado num teclado de verdade. No FUN60 Pro, o app grava o firmware em Mais > Firmware, também só provado em simulador; no Ultra, ainda não grava. Outros FUN60 têm firmware diferente e não servem.
- **Outros modelos e versões:** nos teclados ARM parecidos com o MK60 e o VGN, um script da skill tenta o porte sozinho e recusa se tiver dúvida. Nos demais, a skill traz o passo a passo para o Claude fazer o porte com o .bin que você enviar. É trabalho longo, só entrega o arquivo se passar no simulador e ainda não foi provado em nenhum outro teclado.

## Riscos
- Gravar firmware modificado é por sua conta. Guarde o oficial para voltar.
- Não sabemos recuperar um teclado que não liga mais.
- Projeto independente, sem ligação com a Sparklink ou a MorkBlade.

## Créditos
- Comunicação com o teclado: SDK `@sparklinkplayjoy/sdk-keyboard-v2` (licença MIT).
- Sticky keys: ideia do EPKL, de DreymaR. Nenhum código dele foi usado.
