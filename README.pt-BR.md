# MadCatPAWS

🌐 [English](README.md) | **Português**

*Purrs After Wicked Sessions*

Configurador aberto, no navegador, para teclados magnéticos Sparklink (星闪悦动), teclados do qmk.top e teclados MADLIONS, mais um firmware modificado, para os Sparklink, com funções que o teclado consegue fazer, mas o programa oficial não oferece. O teclado de referência é o **MorkBlade MK60**.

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
| Macros e perfis | Gravação de macros, exportar e importar perfis (aceita arquivos do oficial) |
| Firmware | Gravação pelo app, conferindo o arquivo, o modelo e cada bloco |

A tabela é dos teclados Sparklink. O app aceita os 586 modelos do hub oficial (lista de 23/12/2026) e mais 2 do v2; **destes, só o MK60 e o AE64 Pro foram usados de verdade.** Os teclados da família antiga da Sparklink (230 modelos na lista de hub.sparklinkplayjoy.com) também são reconhecidos, ainda sem teste em um de verdade.

Os teclados do qmk.top (GearHub, do fabricante RongYuan: Akko, Epomaker, MonsGeek, Attack Shark e outros) têm as mesmas áreas do site: teclas (combinações, macros, DKS, MT, TGL, Snap), rapid trigger, iluminação, perfis, calibração e outros ajustes. Na camada Fn, o app também deixa trocar as funções que o site mantém fixas. **Em teste: fora o G84 HE, falta provar num teclado de verdade.** Ficam de fora a atualização de firmware, as imagens da telinha e os modelos que só funcionam sem fio.

Os teclados MADLIONS (hub.fgg.com.cn: MAD60, MAD63, MAD68, FIRE68, NANO68, MAG68, Z60, Z68, MAD Smart e FGG MIX68; 95 modelos) têm teclas nas 4 camadas, acionamento, rapid trigger, zona morta, Travel Test, calibração, iluminação, cor por tecla, luz lateral, SOCD, RS, OKS, MT, TGL, DKS, macros, exportar e importar. O app também grava firmware oficial em boa parte dos modelos; ficam de fora o MIX68 e os 32 modelos que usam o protocolo do NANO68. **Em teste: falta provar com este app num teclado de verdade, principalmente a gravação de firmware.**

## Teclados testados
| Teclado | VID:PID | Protocolo | Firmware | Situação |
|---|---|---|---|---|
| MorkBlade MK60 | 0x1CA6:0x1504 | 1.2.1.0 | 2.0.5.0 e 2.0.9.0 | Testado ✔ com o firmware oficial e com o modificado |
| AE64 Pro | 0x1CA6:0x300A | Sparklink v2 | oficial | Conecta e funciona ✔ (23/12/2026). O firmware modificado ainda não foi gravado nele |
| Epomaker G84 HE (qmk.top, modelo 2959) | 0x3151:0x5030 | gen2 | 405 | Testado ✔ (24/12/2026): teclas, tecla Fn mudada de lugar, camada Fn, perfis e iluminação. Falta provar: acionamento, teclas avançadas, macros, calibração, exportar e importar |

Recursos que exigem protocolo 1.3.1.0 ou mais novo, como a iluminação de duas cores, não valem para o MK60.

## O que o firmware modificado acrescenta
| Função | Situação |
|---|---|
| Cores do Caps Lock e da camada Fn | Aprovada no MK60 |
| Luz do perfil: teclas à escolha, até 4 cores, piscar ou efeitos | Em uso no MK60 |
| Teclas de mouse com velocidade constante e DPI ajustável | Aprovada no MK60 |
| Sticky keys: toque no Shift, solte, e a próxima letra sai maiúscula | Aprovada no MK60 |
| Tap/hold avançado: tocar, segurar e toque duplo com qualquer tecla, caractere, atalho, camada Fn, perfil ou macro | Aprovada no MK60 |
| Predefinições Colemak-DH e QWERTY: letras, camadas Fn e Caps de uma vez, para o MK60 | Testada no teclado simulado |

Nenhuma função vem ativada. O que já existia continua funcionando: se duas funções conflitam, o app avisa e você escolhe uma.

## Como conseguir o firmware modificado
Não distribuímos arquivos de firmware. No app, em Configurações, há uma skill para o Claude: você envia o .bin oficial do seu teclado e recebe o arquivo modificado.
- **MK60 com a 2.0.5.0:** pronto.
- **MK60 com a 2.0.9.0:** a skill gera o arquivo com todas as funções e a correção do Combine. Aprovado no MK60.
- **AE64 Pro com a V0.0.5.0:** a skill gera o arquivo com todas as funções. Passou no simulador e ainda não foi gravado num teclado de verdade.
- **VGN Flash Extreme com a 2.0.0.2 ou a 1.1.3.2:** a skill gera o arquivo com todas as funções. Passou no simulador e ainda não foi gravado num teclado de verdade.
- **Outros modelos e versões:** a skill traz o passo a passo para o Claude fazer o porte com o .bin que você enviar. É trabalho longo, só entrega o arquivo se passar no simulador e ainda não foi provado em nenhum outro teclado.

## Riscos
- Gravar firmware modificado é por sua conta. Guarde o oficial para voltar.
- Não sabemos recuperar um teclado que não liga mais.
- Projeto independente, sem ligação com a Sparklink, a MorkBlade, a MADLIONS (FGG) ou os fabricantes do qmk.top.

## Agradecimentos
- Um grande, grandíssimo obrigado ao meu irmão **Pedro Vasconcelos**. Sem ele eu não teria conseguido testar o **Epomaker G84 HE (testado ✔)** nem ajustar a interface para a família de teclados do qmk.top. E obrigado pela caminhada na estrada da vida.
- **DanDan Tech**, pela ajuda nos testes dos teclados e pela solicitude de sempre em apoiar a comunidade. Canal no [YouTube](https://www.youtube.com/@dandantech) e grupo no [Telegram](https://t.me/dandantechdesconto).
- **Ryan Tech**, pela ajuda nos testes e pelas fotos e informações sobre o VGN Flash Extreme. Canal no [YouTube](https://www.youtube.com/@ryantechofc) e, no Telegram, [Ryan Tech News](https://t.me/RYANTECHNEWS) e [Ryan Tech Promos](https://t.me/RYANTECHPROMOS).

## Créditos
- Teclados Sparklink: comunicação pelo SDK `@sparklinkplayjoy/sdk-keyboard-v2` (licença MIT).
- Teclados do qmk.top (RongYuan): informações do protocolo vindas das notas públicas do sharkfin, de dniminenn, e do site qmk.top. Nenhum código deles foi usado.
- Teclados MADLIONS: informações do protocolo vindas dos projetos madlions-control, de NasirA1991, mad68-linux, de m3lonxd, OpenMAD, de acciaw, keyboard-protocol, do OpenMouse Project, e LibreLions, de wmrasw, e do hub.fgg.com.cn. Nenhum código deles foi usado.
- Sticky keys: ideia do EPKL, de DreymaR. Nenhum código dele foi usado.

## Estrutura do repositório
- `app/`: o configurador (Vite, JS puro e o SDK oficial pelo npm). Acrescente `?demo` ao endereço para ver a interface com um teclado simulado, `?demo&paws` para um com o firmware modificado, `?demo&v3=gen2zero` para um do qmk.top, `?demo&fgg` para um MADLIONS ou `?demo&fgg=nano` para um NANO68.
  - `src/main.js`: lógica da página
  - `src/i18n.js` e `src/en.js`: idioma. Os textos são escritos em português no código; o inglês fica no dicionário
  - `src/devices.js`: VID/PID aceitos dos Sparklink (os mesmos do webdriver oficial; usagePage 0xFFB0, usage 0x01)
  - `src/v3*.js` e `src/telav3.js`: teclados do qmk.top
  - `src/fgg*.js`, `src/arbiter.js` e `src/telafgg.js`: teclados MADLIONS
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
