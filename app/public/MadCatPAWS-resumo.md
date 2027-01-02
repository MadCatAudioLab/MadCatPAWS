# MadCatPAWS: resumo do projeto

*Purrs After Wicked Sessions*. Atualizado em 01/01/2027, app 0.9.58 e firmware v20 (MK60), em teste.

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
Não distribuímos arquivos de firmware. No app, em Configurações, há uma skill para o Claude: você envia o .bin oficial do seu MK60 e recebe o arquivo modificado.
- **O .bin oficial:** o guia da chave MadCat mostra como salvá-lo pelo hub da Sparklink.
- **MK60 com a 2.0.9.0:** a skill gera a **v20, em teste**. Ela tem todas as funções acima, com o código refeito em C em vez de remendos, e corrige defeitos do firmware oficial, como o atalho (Combine) que escrevia só a letra, a mudança de tecla que se perdia ao trocar de perfil logo em seguida e as teclas que ficavam presas ou eram largadas ao usar a Fn. Passou no simulador e está em uso num MK60 desde 01/01/2027, sem defeito até agora. É pouco tempo de uso, e nem todas as funções foram conferidas nele uma a uma.
- **Outros teclados:** o firmware modificado do AE64 Pro, do VGN Flash Extreme, do WIN 60 e WIN 68 HE MAX e do MonsGeek FUN60 foi retirado em 30/12/2026. Quem já gravou continua com as telas no app.

## Riscos
- Gravar firmware modificado é por sua conta. Guarde o oficial para voltar.
- Não sabemos recuperar um teclado que não liga mais.
- Projeto independente, sem ligação com a Sparklink ou a MorkBlade.

## Créditos
- Comunicação com o teclado: SDK `@sparklinkplayjoy/sdk-keyboard-v2` (licença MIT).
- Sticky keys: ideia do EPKL, de DreymaR. Nenhum código dele foi usado.
