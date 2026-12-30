# MadCatPAWS

🌐 [English](README.md) | **Português**

*Purrs After Wicked Sessions*

Configurador aberto, no navegador, para teclados magnéticos Sparklink (星闪悦动), teclados do qmk.top, MADLIONS, AULA e VGN, mais um firmware modificado, para os Sparklink, com funções que o teclado consegue fazer, mas o programa oficial não oferece. O teclado de referência é o **MorkBlade MK60**.

- **Usar:** https://madcataudiolab.github.io/MadCatPAWS/ (Chrome ou Edge, no computador; o WebHID não funciona no Firefox, no Safari nem no celular)
- **Código:** https://github.com/MadCatAudioLab/MadCatPAWS
- **Resumo do projeto:** [MadCatPAWS-resumo.md](app/public/MadCatPAWS-resumo.md)

Tudo fica salvo no próprio teclado. Nenhum programa precisa ficar aberto.

## O que funciona com o firmware oficial
| Área | O que faz |
|---|---|
| Teclas | Troca de teclas em 4 camadas, atalhos (Combine), arrastar e soltar |
| Performance | Acionamento, rapid trigger, zona morta, switches, calibração e teste de curso |
| Teclas avançadas | SOCD (snap tap), DKS, MPT, tap/hold comum, TGL, END e RS |
| Iluminação | Efeitos, cor por tecla, RGB e HEX, efeito ao vivo no desenho |
| Caracteres | º, ª, §, travessão e outros em qualquer tecla, por macro (Windows, Num Lock ligado) |
| Macros e perfis | Gravação de macros, exportar e importar perfis, um por vez ou todos de uma vez em um .zip (aceita arquivos do oficial) |
| Firmware | Gravação pelo app, conferindo o arquivo, o modelo e cada bloco |

A tabela é dos teclados Sparklink. O app aceita os 586 modelos do hub oficial (lista de 23/12/2026) e mais 2 do v2; **destes, só o MK60, o AE64 Pro e o VGN Flash Extreme foram usados de verdade.** Os teclados da família antiga da Sparklink (230 modelos na lista de hub.sparklinkplayjoy.com) também são reconhecidos, ainda sem teste em um de verdade.

Os teclados do qmk.top (GearHub, do fabricante RongYuan: Akko, Epomaker, MonsGeek, Attack Shark e outros) têm as mesmas áreas do site: teclas (combinações, macros, DKS, MT, TGL, Snap), rapid trigger, iluminação, perfis, calibração e outros ajustes. Na camada Fn, o app também deixa trocar as funções que o site mantém fixas. **Em teste: fora o G84 HE, falta provar num teclado de verdade.** Ficam de fora a atualização de firmware, as imagens da telinha e os modelos que só funcionam sem fio.

Os teclados MADLIONS (hub.fgg.com.cn: MAD60, MAD63, MAD68, FIRE68, NANO68, MAG68, Z60, Z68, MAD Smart e FGG MIX68; 96 modelos) têm teclas nas 4 camadas, acionamento, rapid trigger, zona morta, Travel Test, calibração, iluminação, cor por tecla, luz lateral, SOCD, RS, OKS, MT, TGL, DKS, macros, exportar e importar. O app também grava firmware oficial em boa parte dos modelos; ficam de fora o MIX68 e os 32 modelos que usam o protocolo do NANO68. **Em teste: falta provar com este app num teclado de verdade, principalmente a gravação de firmware.**

Os teclados magnéticos da AULA falam seis protocolos diferentes, e o app escolhe o certo sozinho. Têm teclas, acionamento, rapid trigger, zona morta, Travel Test, iluminação, exportar e importar; a maioria também tem SOCD, MT, TGL, DKS, macros, cor por tecla e calibração. **Em teste: falta provar com este app num AULA de verdade.** A lista completa está abaixo. Ficam de fora os mecânicos, mouses, fones, receptores sem fio e a atualização de firmware dos AULA.

Os teclados magnéticos da VGN (hub.vgnlab.com) falam quatro protocolos que o app já conhecia: Sparklink v1 e v2, o do qmk.top e o do NANO68. O FLASH68 tem ainda os quatro perfis do teclado, a luz lateral, a zona morta e o modelo do switch por tecla, e 16 macros por perfil. **Em teste: fora o Flash Extreme, falta provar com este app num VGN de verdade.** Ficam de fora os mecânicos (V98 Pro, V87, V108, S99, S87, N75, N87, VXE75 e FLASH68+), mouses, fones, receptores sem fio e a atualização de firmware do FLASH68.

## Teclados testados
| Teclado | VID:PID | Protocolo | Firmware | Situação |
|---|---|---|---|---|
| MorkBlade MK60 | 0x1CA6:0x1504 | 1.2.1.0 | 2.0.5.0 e 2.0.9.0 | Testado ✔ com o firmware oficial e com o modificado |
| AE64 Pro | 0x1CA6:0x300A | Sparklink v2 | oficial | Conecta e funciona ✔ (23/12/2026). O firmware modificado ainda não foi gravado nele |
| Epomaker G84 HE (qmk.top, modelo 2959) | 0x3151:0x5030 | gen2 | 405 | Testado ✔ (24/12/2026): teclas, tecla Fn mudada de lugar, camada Fn, perfis e iluminação. Falta provar: acionamento, teclas avançadas, macros, calibração, exportar e importar |
| VGN Flash Extreme | 0x1CA6:0x0103 | Sparklink v2 | 1.1.3.2 (oficial) | Conecta e funciona ✔ (26/12/2026): desenho, acionamento lido igual ao do VGN HUB e efeitos de luz. Falta provar: macros e teclas avançadas, que quem testou não usa, além de troca de teclas, calibração, exportar e importar. O firmware modificado ainda não foi gravado nele |

## Enviar um relato
O botão **Enviar relato** fica na tela de conectar e acima da versão, em qualquer teclado. Serve para erros, resultados de teste, sugestões e teclados que o app não reconheceu. Não precisa de conta. Você vê tudo antes de enviar, nada sai sozinho e o número de série é tirado. O relato vai para a conta Google do projeto.

## Suporte teórico, não testado
Estes modelos estão no app, e o protocolo só foi conferido em teclados simulados. O app mostra a etiqueta **não testado** neles. Se você tem um, conte como foi em **Enviar relato**, no app.

| Marca ou família | Modelos | Protocolo | Situação |
|---|---|---|---|
| Sparklink v2 | Os outros 585 modelos do hub.sparklinkplayjoy.com e do v2-dev | Sparklink v2 | Não testado |
| Sparklink v1 | 230 modelos da família antiga | Sparklink v1 | Não testado |
| qmk.top (RongYuan) | Akko, Epomaker, MonsGeek, Attack Shark e outros | yc500, gen2 | Não testado, fora o G84 HE |
| MADLIONS / FGG | MAD60, MAD63, MAD68, MAG68, Z60, Z68, MAD Smart, FGG MIX68 (64 modelos) | FGG | Não testado |
| MADLIONS | FIRE68, MAD68 R, MAD68 Pro R, NANO68 (32 modelos) | NANO68 | Não testado |
| AULA HERO | HERO 68 HE (também o sem fio, no cabo), 68 HE NEO, 68 HE JIS, 68 MINI, 68 MINI Air, 68 Air, 68 XS, 75 HE, 75 AIR, 84 HE, 84 HE JIS, 87 HE, 99, 99 HE, 108; WIN68HE Ultra | HERO | Não testado |
| AULA MINI e F75 | MINI 60 HE, MINI60HE MAX, MINI 60 HE PRO, MINI 68 HE, MINI 68 HE PRO, MINI68 HE MAX, F75 HE | MINI | Não testado |
| AULA WIN (Standard) | WIN 60 HE, WIN 68 HE: também teclas de mídia, mouse, atalhos e luz | WIN | Não testado |
| AULA WIN SE | WIN 60 SE com o firmware 0.1.0.1: teclas, acionamento, rapid trigger, iluminação e perfis. Mídia, mouse e combinações de teclas são experimentais. Outras versões são só leitura | WIN SE | Não testado |
| AULA com Sparklink v2 | AG60, AG60 PRO, AG60 MAX, AG63, AG63 PRO, AG75, AG75 PRO, AG75 Ultra/MAX, AULA 60, AULA 66, GALAXY 600, F68RX, WIN 60 EVO, WIN 68 EVO, BOX 63, BOX 63 MAX | Sparklink v2 | Não testado |
| AULA com Sparklink v1 | HERO 68 HE PRO, HERO 68 HE ULTRA, WIN 60 HE PRO/MAX, WIN 68 HE PRO/MAX | Sparklink v1 | Não testado |
| VGN FLASH68 | FLASH68 (0x391D:0x2007 e 0x2011) | NANO68, com 4 perfis | Não testado |
| VGN no qmk.top | Neon68 Extreme, Neon68 Turbo, Neon75, Neon75 HE, Neon75 Extreme (Tri-mode), Neon75 Air, Neon75 Turbo | gen2 | Não testado |
| VGN com Sparklink | Flash75 (v1); Neon75 e Neon75 Extreme com fio, Neon68 Extreme+ (v2) | Sparklink v1 e v2 | Não testado |

O AULA WIN60 V2 e o WIN60 V2 SE são reconhecidos, mas ainda sem suporte: o app só lê o número deles, o que nos ajuda se você enviar um relato com o Log.

Recursos que exigem protocolo 1.3.1.0 ou mais novo, como a iluminação de duas cores, não valem para o MK60.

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

Nenhuma função vem ativada. O que já existia continua funcionando: se duas funções conflitam, o app avisa e você escolhe uma.

## Como conseguir o firmware modificado
Não distribuímos arquivos de firmware. No app, em Configurações, há uma skill para o Claude: você envia o .bin oficial do seu teclado e recebe o arquivo modificado.
- **MK60 com a 2.0.9.0:** a skill gera o arquivo com todas as funções e a correção do Combine. Aprovado no MK60. Depois ela informa o espaço livre e, se você quiser, acrescenta a correção do reset, a do SOCD e do RS, os modos da Fn e as funções de luz (firmware v18, também aprovado no MK60).
- **MK60, próxima versão (v19):** tem as funções da v18, com o código refeito em C em vez de remendos, e corrige defeitos do firmware oficial, como a mudança de tecla que se perdia ao trocar de perfil logo em seguida. **Em teste:** está em uso num MK60 desde 30/12/2026 (liga, digita e troca de perfil), e as outras funções ainda estão sendo conferidas. A skill continua gerando a v18; o app já reconhece o arquivo da v19.
- **AE64 Pro com a V0.0.5.0:** a skill gera o arquivo com todas as funções. Passou no simulador e ainda não foi gravado num teclado de verdade.
- **VGN Flash Extreme com a 2.0.0.2 ou a 1.1.3.2:** a skill gera o arquivo com todas as funções. Passou no simulador e ainda não foi gravado num teclado de verdade.
- **AULA WIN 60 HE MAX e WIN 68 HE MAX com a 1.1.1:** a skill gera o arquivo com todas as funções e os modos da Fn. Nele, Windows ou Mac passa a ser um botão no app, e a tecla de perfil troca na hora. O SOCD responde sem a espera de fábrica, com a opção de as duas teclas valerem no fundo, e o RS não solta mais as duas quando ficam na mesma altura. A leitura das teclas ficou mais rápida e mais precisa, com proteção contra toques fantasmas, dá para escolher qualquer switch da lista (um por vez) o app mostra as cores dos LEDs ao vivo e o Rapid Trigger pode ser contínuo ou normal (de fábrica, só existe o contínuo). A versão anterior (v8) foi gravada num WIN 68 HE MAX de verdade em 27/12/2026, e as luzes engasgavam. No simulador apareceu uma causa: depois do primeiro toque em cada tecla, a leitura dela ficava mais pesada para sempre e sobrava pouco tempo para as luzes. Desde a v10 isso está corrigido, e as teclas paradas são lidas por um caminho mais curto, com menos da metade do trabalho da v9. A v11 também reconhece antes um toque de verdade quando o ponto de acionamento é raso. A v12 travou ao ser gravada num teclado de verdade, que voltou com o oficial, e foi retirada; a causa não está provada. A v13 mantém as teclas paradas no caminho curto o tempo todo (na v11, isso se perdia em cerca de 10 segundos) e tem o mesmo tamanho de envio da v8, a última que gravou. A atual (v14) também percebe antes a volta da tecla no Rapid Trigger. Só passou no simulador; no WIN 60 HE MAX nenhuma foi gravada ainda. O app já grava firmware nesses dois modelos (Configurações, com a chave MadCat): os comandos são iguais, um a um, aos que o hub oficial usou para gravar um WIN 68 HE MAX de verdade, e a gravação pelo próprio app ainda falta confirmar.
- **MonsGeek FUN60 Pro (2304, só com cabo, firmware 3.09) e FUN60 Ultra (2307, firmware 3.06):** a skill gera o arquivo a partir do `.pacote` do qmk.top, com Fn1, Fn2 e Fn3 exclusivas de cada perfil e em qualquer tecla (momentary, one-shot e toggle), SOCD e RS com todas as regras, tap/hold avançado, sticky keys, luz própria por perfil, cor do Caps Lock por perfil, teclas de mouse com DPI, △ que desce uma camada por vez, Windows/Mac pelo app (só no Pro), predefinições QWERTY e Colemak-DH e aviso ao trocar de perfil (no Ultra, também de conexão). O app mostra no desenho a luz do teclado. Passou no simulador e nunca foi gravado num teclado de verdade. No FUN60 Pro, o app grava o firmware em Mais > Firmware, também só provado em simulador; no Ultra, ainda não grava. Outros FUN60 têm firmware diferente e não servem.
- **Outros modelos e versões:** a skill traz o passo a passo para o Claude fazer o porte com o .bin que você enviar. É trabalho longo, só entrega o arquivo se passar no simulador e ainda não foi provado em nenhum outro teclado.

## Riscos
- Gravar firmware modificado é por sua conta. Guarde o oficial para voltar.
- Não sabemos recuperar um teclado que não liga mais.
- Projeto independente, sem ligação com a Sparklink, a MorkBlade, a MADLIONS (FGG), a AULA ou os fabricantes do qmk.top.

## Agradecimentos
- Um grande, grandíssimo obrigado ao meu irmão **Pedro Vasconcelos**. Sem ele eu não teria conseguido testar o **Epomaker G84 HE (testado ✔)** nem ajustar a interface para a família de teclados do qmk.top. E obrigado pela caminhada na estrada da vida.
- **DanDan Tech**, pela ajuda nos testes dos teclados e pela solicitude de sempre em apoiar a comunidade. Canal no [YouTube](https://www.youtube.com/@dandantech) e grupo no [Telegram](https://t.me/dandantechdesconto).
- **Ryan Tech**, pela ajuda nos testes e pelas fotos e informações sobre o VGN Flash Extreme. Canal no [YouTube](https://www.youtube.com/@ryantechofc) e, no Telegram, [Ryan Tech News](https://t.me/RYANTECHNEWS) e [Ryan Tech Promos](https://t.me/RYANTECHPROMOS).
- **S7ØRMΞX**, do servidor do Discord MechKeys, por testar o MK60 e apontar erros no aplicativo: os valores mínimos que não apareciam nos ajustes de curso e a falta do Rapid Trigger contínuo.
- **[hanew](https://youtube.com/@haneww)**, do servidor do Discord MechKeys, por gravar o firmware oficial num WIN 68 HE MAX pelo hub oficial e capturar cada etapa. Foi essa captura que permitiu conferir a gravação deste aplicativo com um teclado de verdade.

## Créditos
- Teclados Sparklink: comunicação pelo SDK `@sparklinkplayjoy/sdk-keyboard-v2` (licença MIT).
- Teclados do qmk.top (RongYuan): informações do protocolo vindas das notas públicas do sharkfin, de dniminenn, e do site qmk.top. Nenhum código deles foi usado.
- Teclados MADLIONS: informações do protocolo vindas dos projetos madlions-control, de NasirA1991, mad68-linux, de m3lonxd, OpenMAD, de acciaw, keyboard-protocol, do OpenMouse Project, e LibreLions, de wmrasw, e do hub.fgg.com.cn. Nenhum código deles foi usado.
- Teclados AULA: informações do protocolo vindas do hub.aulacn.com, observado com teclados simulados, e dos projetos hero68-config, de MeWeGo, aula-hero-configurator, de nadsuus, aula-hero68-webdriver, de b9rnardo, aula-hero68-he-config, de adroyyyyy, OpenAula, de shizunavn, keyboard-protocol, de OpenMouse Project, Aether-HE, de MrWhosNexus, aula-he-socd-switcher, de henwasd, AulaControl, de sgtflixy, reaula, de MizProject e Opentility, de foiledgd. Nenhum código deles foi usado.
- Sticky keys: ideia do EPKL, de DreymaR. Nenhum código dele foi usado.

## Estrutura do repositório
- `app/`: o configurador (Vite, JS puro e o SDK oficial pelo npm). Acrescente `?demo` ao endereço para ver a interface com um teclado simulado, `?demo&paws` para um com o firmware modificado, `?demo&v1` para um WIN 60 HE MAX, `?demo&v1=paws` para ele com o firmware modificado, `?demo&v1=win68` para um WIN 68 HE MAX, `?demo&v1=paws68` para ele com o firmware modificado, `?demo&v3=gen2zero` para um do qmk.top, `?demo&v3=fun60` para um FUN60 Ultra, `?demo&v3=fun60pro` / `?demo&v3=fun60propaws` (FUN60 Pro), `?demo&v3=fun60paws` para ele com o firmware modificado, `?demo&fgg` para um MADLIONS, `?demo&fgg=nano` para um NANO68 ou `?demo&aula=hero`, `=mini60`, `=f75`, `=win60` e `=win60se` para os AULA.
  - `src/main.js`: lógica da página
  - `src/i18n.js` e `src/en.js`: idioma. Os textos são escritos em português no código; o inglês fica no dicionário
  - `src/devices.js`: VID/PID aceitos dos Sparklink (os mesmos do webdriver oficial; usagePage 0xFFB0, usage 0x01)
  - `src/v3*.js` e `src/telav3.js`: teclados do qmk.top
  - `src/fgg*.js`, `src/arbiter.js` e `src/telafgg.js`: teclados MADLIONS
  - `src/relato.js`: a tela Enviar relato
  - `src/hero.js`, `src/hfd.js`, `src/rlw.js`, `src/photon.js` e `src/aulamodelos.js`: teclados AULA, nas mesmas telas dos MADLIONS
- `skill/`: a skill do Claude que prepara o firmware modificado. Depois de mudar, rode `tools/empacotar-skill.sh`
- `referencia/vendor/`: pacotes npm oficiais (@sparklinkplayjoy/*, licença MIT) como publicados
- `referencia/vendor-pretty/`: os mesmos pacotes formatados, para leitura
- `referencia/docs-upstream/`: documentação do SDK (github.com/sparklinkplayjoy/keyboard-docs, em chinês)
- `tools/baixar-webdriver-console.js`: script que baixa o webdriver oficial completo, para estudo; a cópia não fica neste repositório

## Como editar
- **Pelo GitHub:** aperte `.` na página do repositório para abrir o editor, faça a alteração e dê commit em `main`. O GitHub Actions compila e publica sozinho (aba **Actions**, 1 a 2 minutos).
- **No computador:** `cd app && npm install && npm run dev` e abra http://localhost:5173 (o WebHID exige localhost ou https).
- **Para testes:** nos teclados Sparklink, o objeto `keyboard` no Console do navegador (F12) dá acesso direto ao SDK, por exemplo `await keyboard.getDevicesInfo()`.

## Achados do webdriver oficial da Sparklink (v2-dev.xsyd.top)
- Vite, Vue 3, Pinia, vue-router, vue-i18n e TDesign; o SDK HID vem embutido no arquivo principal.
- Cria o SDK com `new XDKeyboardV2({ configs: <lista de VID/PID>, usage: 1, usagePage: [65456] })`.
- Rotas: /connect, /performance, /lighting, /customKey, /advancedKey, /macro, /settings, /handle, /threeD, /voice, /config.
- Parte da configuração vem cifrada (AES-CBC pelo WebCrypto), provavelmente perfis e layouts baixados do servidor.
