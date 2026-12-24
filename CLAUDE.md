# MadCatPAWS — notas para o Claude

Webdriver próprio (WebHID) para teclados magnéticos Sparklink/星闪悦动. Teclado de teste: **MorkBlade MK60**
(VID 0x1CA6 / PID 0x1504, firmware 2.0.5.0, LED duplo em cima/embaixo da tecla).
Usuário fala português; respostas curtas e em português.

## Onde está o quê
- Site publicado: https://madcataudiolab.github.io/MadCatPAWS/ (maiúsculas importam).
  Deploy automático: push em `main` → `.github/workflows/pages.yml` (build de `app/`, publica `app/dist`).
- `app/` — Vite + JS puro. SDK `@sparklinkplayjoy/sdk-keyboard-v2@1.0.30` (MIT), ícones `lucide`.
  - `src/main.js` conexão, shell, rotas por hash, log (`→` enviado, `←` resposta, `⇠ teclado:` aviso espontâneo).
  - `src/store.js` estado + leitura de layout/camadas/perfis. `src/keyboard.js` desenha o teclado.
  - `src/pages/*.js` uma tela por arquivo; `mount()` pode devolver função de desmontagem.
  - `?demo` na URL usa teclado simulado (`src/mock.js`) — bom para screenshots sem hardware.
- `referencia/` — código do SDK (vendor, vendor-pretty) e docs upstream. Consultar, não editar.
- `tools/capturar-hid.js` — cola no console (F12) antes de conectar; `hidCapture.save()` baixa o .json.
- `docs/protocolo-hid.md` — comandos HID observados no site oficial. Ler só quando mexer em protocolo.
- `docs/epkl-inspiracao.md` — brainstorm de customização de digitação inspirado no EPKL (DreymaR, GPL-3:
  só ideias, créditos obrigatórios). Foco do projeto = digitação; Performance fica como está.

## Regras
- Não publicar/copiar o código do site oficial (v2-dev.xsyd.top): só replicar comportamento e comandos.
- O app grava firmware desde a 0.3.33 (pedido do Victor, 23/12/2026). O .bin vem do computador dele: nunca embutir, baixar ou guardar no repositório. Nunca mandar `08 04` sem o `08 03` responder 1.
- Só uma aba de webdriver aberta por vez: duas abas disputam o teclado e as escritas "somem".
- Após push, o navegador pode segurar a versão antiga até ~10 min: pedir Ctrl+Shift+R e conferir o
  nome `index-XXXX.js` no log.

## Situação (2026-12-03)
Funciona no MK60 (testado pelo usuário): trocar teclas, luzes, avisos do teclado (Fn+1/2 troca perfil;
Fn de luz manda OpenDown → OpenUp → Open → Close, ciclo do teclado: embaixo → em cima → ambos → off).
Na conexão é obrigatório chamar `getDoubleLighting()`, senão o SDK decodifica os avisos de luz errado.

### Direção do projeto
Foco = **customização de digitação**, inspirada no EPKL (ver `docs/epkl-inspiracao.md`, créditos
obrigatórios). Performance: usar o que já existe, não mexer. Iluminação: só extras simples
(cor do Caps Lock via `setLightingCaps`, cor por perfil).

### Já descoberto
- Keycodes têm estrutura tipo VIA (tabela em `docs/protocolo-hid.md`). **Combine** = `0x1000 | mods<<8 | tecla`
  (Ctrl=1 Shift=2 Alt=4 Win=8) — confirmado no código do site oficial, falta teste no MK60.
- Firmware: o oficial baixa o .bin de `api.sparklinkplayjoy.com/api/v1/getKeyboardFirmware`
  (board_id `00150004`, vid `1ca6`, pid `1504`). Host bloqueado no ambiente cloud; o usuário pode baixar
  pelo console do site oficial. Decidido: só checagem rápida se ele mandar; .bin nunca no repo público.

### Testes pendentes no MK60 (antes de implementar)
1. Combine `0x1000|…` grava e funciona; códigos fora da lista (`0x87` tecla `/?` do ABNT2, `0x2221`).
2. MT aceita camada (`0xF101` Fn1) no "segurar" (base do Tap-or-Mod / Extend no Caps).
3. Quantas teclas MT/avançadas cabem.
4. `setLightingCaps({R,G,B})` muda a cor do Caps.
5. Luz é salva por perfil.

### Próximos passos (quando o usuário pedir)
Montar os testes acima → tela "Layouts" (Colemak/Colemak-DH/Dvorak + exportar PNG) → preset Extend →
camadas Numpad/Símbolos e perfil "jogo" → cor do Caps / cor por perfil.
Versão 0.3.0 (2026-12-22): preenchidas as sub-abas que faltavam — Performance (Axis, Calibration, Travel Test),
Teclas avançadas (SOCD, DKS, MPT, MT, TGL, END, RS), Teclas (Combine), Perfis (importar/exportar JSON).
Testado só com o SDK real sobre um MK60 simulado; **falta confirmar no teclado**. Pontos incertos:
significado exato dos 8 bits do DKS (`trps`), valor do status de calibração.
0.3.6: nomes de venda dos switches em `src/switchnames.js` ("*" = só tradução; corrigir quando o usuário identificar).
0.3.5: tela de luz lê `getLightingCustom` (`05 03 00 n`, 9 pacotes) sem parar e pinta as teclas com o que os LEDs mostram.
0.3.3: lista de 250 switches do MK60 embutida (`src/switchlist.js`), enviada pelo usuário em 22/12/2026.
A API getAxisListV3 exige credencial do site oficial (401) e não vamos extraí-la. Para atualizar, ou em
outros teclados, o usuário cola na aba Axis a resposta copiada do site oficial, ou dá nome ao switch em uso (`src/switches.js`, guardado só no navegador).
`setLightingBase` precisa de `lamp` dentro do pacote, senão "Open" vira só a luz de baixo no LED duplo.
Telas oficiais por rota: connect, config, performance, lighting, customKey, advancedKey, macro, settings.
0.3.8 (2026-12-22): repo e app renomeados para MadCatPAWS. Iluminação > Avançado ganhou luzes da Fn e cor do Caps
(`src/pawsluz.js`); no firmware original do MK60 essas cores são fixas e os controles ficam desativados. Combine confirmado no MK60.
0.3.9 (2026-12-22): preset Colemak-DH na tela Teclas (`src/presets.js`, botão grava base+Fn1 de uma vez, funciona no firmware oficial).
Controles do Avançado (luz da Fn / cor do Caps) agora sempre habilitados: o oficial recusa com aviso claro, o modificado confirma (0x4D).
VALIDADO NO HARDWARE (22/12): o Victor gravou o .bin modificado, o teclado funcionou, e regravou a 2.0.9.0 oficial por cima — sobe USB e é recuperável.
Falta provar no hardware: se o patch pinta certo quando o app manda as cores (o firmware precisa estar gravado).
0.3.10 (2026-12-22): Avançado > Caps ganhou "LED com o RGB desligado" (sul/norte/ambos; `05 06`, índice 8, byte B = 1/2/3; precisa do
firmware modificado v2 sobre a 2.0.5.0). "Aplicar ao Caps" também apaga a cor pintada na tecla Caps, que cobria o RGB (branco preso).
O firmware liga os LEDs sul/norte por grupo inteiro, não por tecla: com RGB ligado a escolha segue Luz superior/inferior.
0.3.11 (2026-12-22): cor do Caps sem botão "Aplicar": presets (branco, azul, verde, amarelo, vermelho) ou Personalizar, salva sozinha 0,4 s após a escolha.
O firmware v3 ignora cor pintada na tecla Caps (desligado, segue o RGB). Com o RGB desligado, `05 03` responde "nada pintado"; a tela relê as pinturas quando a luz acende e aí apaga a pintura pendente do Caps.
0.3.12 (2026-12-22): a lista de perfis não fecha mais no caminho do mouse entre o botão e a lista (vão coberto + 700 ms de espera).
0.3.13 (2026-12-22): saiu a escolha sul/norte/ambos. Com o RGB desligado o Caps (e a Fn) acende sempre nos dois LEDs: `garantirAmbos()` lê o índice 8 ao conectar e ao trocar de perfil e grava 3 se estiver em 1 ou 2. Com o RGB ligado, segue os LEDs do RGB.
0.3.14 (2026-12-22): Iluminação > Avançado em três partes (o teclado de cima muda de função: `modo`): **Aviso de perfil** (`src/avisoperfil.js`: cor, piscadas,
tempos, ficar aceso e quaisquer teclas, por perfil), **Cores + efeito** (efeito dá o brilho, a pintura dá a cor) e **Caps e Fn**. Precisam do firmware modificado **v5**
(`05 06`, índices 9 a 29 e byte G do 8; formato em `src/pawsluz.js`). `src/arrastar.js`: em Teclas, arrastar da lista para o teclado atribui e tecla sobre tecla troca.
0.3.15 (2026-12-22): Avançado refeito, estava confuso: perfil no topo (trocar ali troca também no teclado), **Luz do perfil** (teclas, até 4 cores, pisca/fica/sempre/pulsa,
suavidade; ou um efeito L1 a L16 no teclado todo, uma vez ao entrar, e volta ao RGB) e Caps Lock e Fn. "Cores + efeito" saiu da tela: o Victor quer primeiro só o indicador de perfil, o RGB normal fica para depois (o firmware já sabe fazer: índice 8, byte G).
Precisa do firmware **v6** (índice 30 responde 6): a v5 só achava a tecla do perfil com a Fn segurada. Formato em `src/pawsluz.js`.
Mapa de teclas na RAM do firmware: `[sistema*4 + camada]`, 0x200045ED = sistema (Win/Mac), 0x200045F9 = camada ativa.
0.3.16 (2026-12-22): Luz do perfil do jeito que o Victor pediu: **piscar é só mais um efeito**. 1. quaisquer teclas e até 4 cores; 2. efeito SÓ nelas (Piscar, Cor parada, L2 a L16);
3. quando: só ao entrar (depois tudo volta ao RGB normal) ou manter. O resto do teclado nunca muda. Precisa do firmware **v7** (índice 30 responde 7). O item "teclado todo" da 0.3.15 saiu.
Prévia no desenho: `src/previas.js`, medida no simulador do firmware. L17 a L20 de fora (só acendem ao digitar); arco-íris bloqueado em L5 a L7.
Fade: começa depois do tempo aceso (0 a 3 s), separado do "Acendendo aos poucos".
0.3.17 (2026-12-22): Luz do perfil: todos os tempos com 2 casas e a mesma régua (0 a 2,50 s; o fade anda de 0,10 em 0,10, limite do firmware; Duração vai a 10 s). O Victor gravou a v7 no MK60.
0.3.19 (2026-12-22): Luz do perfil: efeitos L1 a L16; o **L1** tem dois jeitos, **Estático** (antes "Cor parada", efeito 1 no índice 31) e **Piscar** (efeito 0 = piscadas, índice 13+p).
Não confundir com o L1 do RGB original: o daqui vale SÓ nas teclas escolhidas, com a cor da luz do perfil; o do RGB normal vale no teclado todo e tem ajustes próprios. (A 0.3.18 tinha só renomeado Cor parada.)
0.3.21 (2026-12-22): Iluminação > Avançado: os PERFIS ficam à esquerda do teclado (acima dele abaixo de 1680 px) e as cores ficam no cartão "Cores" (a 0.3.20 tinha posto as cores à esquerda por engano). Arrastar uma cor, ou um dos grupos em uso,
até a tecla pinta só aquela tecla; cor nova vira um grupo novo (até 4) e grupo sem tecla some. Clicar numa cor continua trocando a cor do grupo marcado.
O Avançado segue a organização da aba Básico (pedido do Victor): botões centralizados no topo (Luz do perfil | Caps Lock e Fn) e três cartões, Cores | Modo de luz | Ajustes. O acordeão saiu.
0.3.22 (2026-12-22): Teclas > Mouse ganhou a velocidade das teclas de mouse (`src/mouse.js`): DPI do cursor, movimento (constante, pela força, acelerando) e roda. Precisa do firmware **v8** (`05 06`, índice 44, global; índice 30 responde 8). Só muda o que o teclado envia: o mouse principal e o Windows não são tocados.
0.3.23 (2026-12-22): Teclas > Mouse: em Pela força e Acelerando o app manda o dobro do DPI (o firmware usa o número como teto), para o DPI escolhido ser a velocidade do meio do caminho. Só app, firmware v8 igual.
0.3.24 (2026-12-22): Teclas > Mouse: saíram Pela força e Acelerando (o Victor não gostou); só velocidade constante. Se o teclado estiver num desses modos, a tela grava Constante ao abrir. Firmware v8 igual.
Ideia futura, só quando ele pedir: "Por altura", um DPI fixo por faixa de altura da tecla (ex.: 3 faixas), com folga na divisa. Exige firmware novo: a v8 e a v9 guardam um DPI só. **Não mencionar até ele falar do assunto.**
0.3.25 (2026-12-22): Teclas > Especial ganhou **sticky keys** (`src/sticky.js`): escolher os modificadores e o tempo (800 ms, padrão do EPKL). POR PERFIL e tudo desligado de início (pedido do Victor). Precisa do firmware **v9** (`05 06`, índice 45; índice 30 responde 9). **Aprovado pelo Victor no MK60 em 22/12.**
0.3.26 (2026-12-22): Performance > Calibration refeita pelo vídeo do Victor no site oficial: em cada tecla, "A calibrar" (azul) ou "Calibrada" (verde), o número bruto do sensor embaixo e o gráfico do curso ao vivo (`src/graficocurso.js`).
Status lido no firmware (`0x08018649`, tipo 2): 0 nunca calibrada, 1 calibrada antes, 2 calibrada nesta sessão. A tela antiga tratava 1 como concluída. Ao encerrar, o teclado salva sozinho as teclas em 2. Número bruto = `getADCSample` (sensor / 16).
0.3.27 (2026-12-22): Travel Test: as barras (o Victor achou feias) viraram um switch em corte que desce com a tecla (`src/switchvivo.js`), com régua de 0 a 4 mm, linha do ponto de acionamento e o máximo de cada tecla testada.
0.3.28 (2026-12-22): Teclas > Especial: com alguma sticky ligada, aviso de que ela atrapalha o Shift nos jogos (pedido do Victor); o ajuste é por perfil, então basta deixar desligada no perfil de jogo.
0.3.29 (2026-12-22): calibração e Travel Test estavam arrastados (Victor). Causa: `getADCSample` fora de `QUIET` (`main.js`) enchia o Log a cada leitura, e o texto só crescia. **Todo comando de leitura contínua tem de entrar em `QUIET`.** Agora ler e desenhar andam separados (`startLive`): curso de todas as linhas em toda volta, o resto em rodízio, tela no ritmo do monitor; `board.refresh()` só mexe no que mudou; Log com teto de 2000 linhas. `?demo&lat=1` simula um teclado rápido.
0.3.30 (2026-12-22): Travel Test: o switch desenhado saiu (o Victor não gostou e pediu para seguir os aplicativos oficiais). Ficou como no hub: chave "Travel Test" e barra vertical com régua de 0 a 4 mm dos dois lados (`src/regua.js`). Não voltar a inventar desenho aqui.
0.3.31 (2026-12-22): Travel Test com cores: azul = apertada sem acionar, verde = acionada (barra, número e tecla do desenho). Triângulos e linhas "Acionou em" (verde) e "Soltou em" (vermelho), contagem e selo Rapid Trigger. Vem do estado do teclado (`getKeyStatus` = byte 9 da tecla no firmware: 1 e 2 acionada, 11 acabou de soltar, 0 solta), não de conta nossa.
0.3.32 (2026-12-22): Travel Test simplificado pelo vídeo do Victor no hub: só a barra com a régua, azul-claro = apertada sem acionar, azul forte = acionada (vale para o rapid trigger). Saíram painel, triângulos, contagem e o verde da 0.3.31.
0.3.33 (2026-12-23): **Configurações > Gravar firmware**. `src/gravador.js` (protocolo, sem o SDK), `src/firmware.js` (tela), `src/mockgravacao.js` (teclado simulado). Sequência igual à captura do hub: `08 01`, 2886 blocos `08 02`, `08 03`, `08 04`; o VID/PID não muda no modo de gravação e o byte 16 do `01 02` vira 255.
Cada resposta é comparada byte a byte (a rotina `upgrade` do SDK não confere). Antes de gravar: placa, tamanho, CRC32, limite de 0x28000 bytes. Versões novas: incluir o CRC em `CONHECIDOS`. Falhou no meio: o teclado segue no modo de gravação e o app recomeça do bloco 0; ao conectar um teclado assim, abre a tela de recuperação.
Testes: `?demo&falha=bloco|mudo|cabo|validar|sumiu|permissao|perdida` e `?demo&recuperar`. **Falta provar no MK60.**
0.3.34 (2026-12-23): o Log não se perde mais quando a tela é refeita (reconectar, trocar de perfil): as linhas ficam em `src/ui.js`.
Também na 0.3.34: aviso de calibração no fim da gravação; `src/respostas.js` confere se a resposta é do comando pedido (tecla "0x52a0" e fileira sumida ao trocar de perfil).
0.3.35 (2026-12-23): regra do Victor: **sticky keys ligado = o que conflita fica inativo**, com aviso "para habilitar X, desative Y" (`src/conflitos.js`). Conflitam END em qualquer tecla e qualquer função avançada na própria tecla do modificador. Inativar = tirar do teclado e guardar a cópia no navegador; volta ao desligar o sticky.
0.3.36 (2026-12-23): **tap/hold avançado** em Teclas avançadas > MT (`src/taphold.js`, `src/caracteres.js`): toque, segurar e toque duplo, com caracteres secundários, atalhos, Fn, perfis, macros. Precisa do firmware **v10** (índice 30 responde 10; dados em `06 02 linha coluna 3` + 16 bytes com 0xA5 no byte 11). MT comum continua indo pelo SDK. A v10 não tem mais os modos de mouse "Pela força" e "Acelerando".
**Regra: função nova não quebra a antiga; se conflitarem, ele escolhe uma e as duas continuam possíveis.**
0.3.37 (2026-12-23): **inglês** (`src/i18n.js` + dicionário `src/en.js`), no molde do MadCatEQ: textos em português no código, tradução por cima do DOM, chave `mcLang` (a mesma do MadCatEQ, mesmo endereço). Texto novo = pôr a tradução em `en.js`; {} = pedaço variável. README em inglês + `README.pt-BR.md`.
**Gravação em qualquer modelo aceito**: a placa do .bin tem de ser a que o teclado informa. Fora do MK60, aviso e confirmação (nunca provado). As telas dos firmwares modificados em outro modelo só abrem com a chave "Este teclado usa um firmware MadCatPAWS" (o `05 06` no oficial pode mudar a cor do Caps).
**Skill** em `skill/` (fonte) e `app/public/madcatpaws-firmware.skill` (pacote; refazer com `tools/empacotar-skill.sh`). Resumos para baixar: `app/public/MadCatPAWS-resumo.md` e `-summary.md`: atualizar a cada versão. A receita da skill não leva bytes da Sparklink.
Correção: a v10 responde 0 no byte do modo ao gravar tap/hold (`06 02`); a 0.3.36 dizia que não salvou. Agora confere lendo de volta. `?demo&outro` = outro modelo, para testar as travas.
0.3.38 (2026-12-23): tap/hold (MT) novo já abre com 120 ms para segurar e 100 ms de espera do segundo toque, "outra tecla" desligada (pedido do Victor). O que já está salvo não muda. O botão Salvar fica: ele desistiu de salvar sozinho.
0.3.39 (2026-12-23): no tap/hold, os dois tempos usam a mesma régua (0 a 1000 ms), para valores iguais ficarem no mesmo ponto da barra (pedido do Victor; vale para telas novas com barras lado a lado ou empilhadas).
0.3.40 (2026-12-23): Teclas > Mídia: três teclas tinham o nome errado, herdado da documentação da Sparklink: 0x218A = E-mail, 0x2194 = Meu PC, 0x2223 = Navegador (eram "Vol-", "Mute" e "Vol+"). Só o nome mudou.
0.3.41 (2026-12-23): Teclas > Especial: o título "Sticky keys do perfil X" parecia dizer que a função era só daquele perfil. Agora o título é "Sticky keys" e a nota explica que funciona em qualquer perfil, com ajuste próprio em cada um. Só texto.
0.3.42 (2026-12-23): Teclas: etiqueta "Sticky" no desenho, em toda tecla que é um modificador com sticky ligado na camada aberta (pedido do Victor). Muda na hora ao ligar ou desligar.
0.3.43 (2026-12-23): tecla com MT aparece com o nome do toque (Caps, com "MT" em cima), em todas as telas, e não com a função que ficou por baixo (`src/rotulo.js`; pedido do Victor). Balão com o mouse parado (`src/balao.js`): o que a tecla faz, no desenho de Teclas e Teclas avançadas e nas listas de escolha, no lugar das dicas em chinês. As teclas avançadas são lidas já ao conectar e ao trocar de perfil. Em Teclas, tecla com MT não é arrastada e mostra o aviso com o caminho para Teclas avançadas.
0.3.44 (2026-12-23): Performance (Trigger e Dead Zone): cada tecla mostra os números nos cantos, como no hub (pedido do Victor, com print), no lugar de só "RT": acionamento em cima à direita; com RT, também pressionar (embaixo à esquerda) e soltar (embaixo à direita). Os títulos das barras têm as mesmas cores e o balão dá os nomes e as zonas mortas. `cantos` em `src/keyboard.js`. Esquerda = pressionar é escolha nossa: no print do hub os dois valores eram iguais.
0.3.45 (2026-12-23): **chave MadCat** (a da patinha, no topo; pedido do Victor): `src/chave.js`. `madcat()` = firmware modificado (índice 30 responde) e chave ligada; é ela que mostra Iluminação > Avançado, velocidade das teclas de mouse, sticky keys e o MT avançado. **Tela nova que dependa do patch: pôr atrás de `madcat()`.** Sem o patch a chave não liga e abre o guia (o que permite, passos, skill, resumo), o mesmo conteúdo de Configurações. A escolha fica no navegador, por modelo. Desligar só esconde as telas, o teclado não muda. O guia explica como conseguir o .bin oficial: `src/captura-bin.js` é texto para colar no Console do hub (salva o arquivo que o hub baixa ao escolher a versão; confere tamanho e CRC32).
0.3.46 (2026-12-23): a chave MadCat vem **desligada por padrão**, também com o patch (Victor); depois de ligada, o navegador lembra.
0.3.47 (2026-12-23): `src/devices.js` com a lista do hub (586 modelos + 2 só do v2-dev), lida dos filtros que ele passa ao `requestDevice`; antes eram 33. Motivo: o **AE64 Pro (1CA6:300A)** do Victor não aparecia. Botão "Escolher outro teclado" na tela de conectar: com dois autorizados e plugados, "Conectar" pega sempre o primeiro. Só o MK60 foi testado; o hub pode aceitar aparelhos que o app não entende.
0.3.48 (2026-12-23): luzes decorativas (Decorate1 a 5) como no hub, a pedido do Victor (AE64 Pro: 38 LEDs, L1 a L5): `src/faixa.js` põe um quadradinho por LED no lugar do teclado, para pintar com `setDecorate1Custom`; um interruptor só (superior/inferior são os dois LEDs de cada tecla). Tudo sai do `getLightingArea`, sem modelo fixo. Teste: `?demo&deco=1x38x5,2x10x8` (e `&simples` = LED simples).
0.3.49 (2026-12-23): tap/hold avançado **aprovado no MK60** pelo Victor; textos do app, resumos, README e skill atualizados.
0.3.50 (2026-12-23): exportar e importar levam as luzes decorativas de qualquer modelo (`v2light.Decorate1` a `Decorate5`, o formato que o SDK oficial importa). `lerLuz` em `configfile.js`: com a luz apagada o teclado responde "nada pintado", então acende por um instante para ler (vale também para a luz das teclas). AE64 Pro aprovado pelo Victor no app.
0.3.51 (2026-12-23): **porte do tap/hold para o AE64 Pro** (placa 0x30000a, RISC-V, sobre a V0.0.5.0): passou no simulador, **falta provar no teclado**. O `05 06` índice 30 passa a responder também as funções presentes (byte G: 1 tap/hold, 2 sticky, 4 mouse, 8 luz; 0 = todas, MK60): `temFuncao` em `pawsluz.js`, `madcat(FUNCAO)` esconde o que o firmware não tem. **Tela nova que dependa do patch: `madcat(FUNCAO)`.** `gravador.js` valida por tipo de processador (ARM até 0x28000, RISC-V do AE64 até 0x40000). Teste: `?demo&paws&ae64`. Skill virou roteiro para qualquer teclado: `scripts/mapear.py`, `references/mapear.md`, `references/app-espera.md`, `exemplos/ae64-pro/`.
0.3.52 (2026-12-23): a skill gera direto o .bin do AE64 Pro V0.0.5.0 (`assets/patch-ae64pro-0.0.5.0-v10.json`, "em teste"), sem perguntar modelo nem pedir confirmação (pedido do Victor); o aviso de risco vai junto do arquivo. Quando ele aprovar no teclado, tirar o campo `estado` da receita e trocar os textos.
0.3.53 (2026-12-23): Iluminação: Básico e Avançado empilhados à esquerda dos ajustes, no mesmo painel, para economizar altura (pedido do Victor, com montagem). Até 1300 px de largura voltam para cima, lado a lado.
0.3.54 (2026-12-23): **o app se ajusta à janela** (`src/escala.js`; pedido do Victor): zoom da página inteira para as telas caberem sem rolar em qualquer resolução e escala do Windows, de 0,75 (tamanho físico) a 1,5; chave em Configurações, ligada por padrão, só no navegador. Só visual. **Tela nova:** caber em 1064 px de altura no total; larguras em `@container corpo`, não em `@media`; vh e vw divididos por `var(--z)`; posição vinda do mouse dividida por `escala`. Luz do perfil: com largura sobrando, Ajustes em duas colunas.
0.3.55 (2026-12-23): clicar na versão, embaixo do menu, mostra ou esconde o Log (pedido do Victor). Escondido por padrão nas telas, o navegador lembra; continua registrando. Na tela de conectar fica sempre à vista.
0.3.56 (2026-12-23): Performance: com números longos embaixo (RT de 0,001 mm), a letra dos dois diminui só naquela tecla, para não se sobreporem (`encolher` em `src/keyboard.js`; pedido do Victor).
0.3.57 (2026-12-23): sticky keys saiu de Teclas > Especial e virou a última aba de **Teclas avançadas**, abaixo de RS (pedido do Victor); só com a chave MadCat e firmware com a função. A etiqueta "Sticky" aparece nos dois desenhos. O botão "Abrir sticky keys" dos avisos abre a aba ali mesmo.
0.3.58 (2026-12-23): o preset Colemak-DH segue o perfil que o Victor exportou em 23/12: a base e a Fn1 já eram iguais; entrou a Fn2 (perfis em 1 a 4, luz, volume, mídia), que agora também é substituída. A Fn3 não é tocada. Entrou também o MT do Caps (tocar Caps, segurar Fn1, 100 ms, "outra tecla" ligada), só com `madcat(TAPHOLD)`; sem ele, Caps = Fn1. Só mapa, camadas e função avançada: luz e ponto de atuação ficam como estão (pedido dele).
0.3.59 (2026-12-23): **o JSON exportado leva tudo** (regra do Victor): faltavam as funções do firmware modificado. Bloco `paws` na raiz do arquivo (`src/arquivopaws.js`): cores do Caps e da Fn, luz do perfil, sticky keys, teclas de mouse (global: importar muda em todos os perfis) e as funções inativas por causa do sticky. Arquivo sem o bloco não mexe nelas. **Função nova que grave no teclado: incluir ali.**
Também na 0.3.59 (pedidos do Victor, com imagem aprovada): Teclas ganhou a aba **Predefinições**, acima de Básico, com o Colemak-DH (só com a chave MadCat ligada, `madcat()`) e WIN/MAC; Restaurar virou um botão pequeno no canto direito do teclado. Botão do menu: "Perfis" com o nome do perfil ativo embaixo. No topo, só o nome do teclado; clicar nele mostra ou esconde o número de série (o navegador lembra, como o Log).
0.3.60 (2026-12-23): Teclas > Básico e Combine: o teclado completo cresce até encher o painel e fica no centro (pedido do Victor). `fullKeyboard` sem tamanho = automático (`.cheio` no CSS, `--u` de 40 a 64 px); nas janelas de escolha segue com tamanho fixo.
0.3.61 (2026-12-23): **duas famílias de teclado** (pedido do Victor). `src/familia.js` decide em duas etapas: interfaces USB (FFA0 = antiga/v1, FFB0 = v2) e, havendo FFA0, a pergunta de identificação da v1 (só leitura, com soma de verificação); sem resposta certa, segue pela FFB0; sem nenhuma, avisa e não manda mais nada. O `getDevicesInfo` da v2 agora também precisa responder. A lista do navegador inclui os teclados do hub antigo (hub.sparklinkplayjoy.com). O Log mostra as interfaces.
`src/v1.js` fala com a v1 e **só lê**: `podeEnviar` bloqueia o resto. `src/telav1.js` é a tela dela, fora do shell (`store.dev` fica vazio). Pacotes iguais aos do SDK `sdk-keyboard` 1.0.25; **falta provar em teclado de verdade**. Teste: `?demo&v1` (mapa real do WIN 60 HE MAX) e `?demo&v1=dupla|mudo|soma|nova|recusa`.
0.3.62 (2026-12-23): **AE64 Pro V0.0.5.0 com todas as funções do MK60** (pedido do Victor): sticky keys, teclas de mouse, cores do Caps e da Fn e luz do perfil, além do tap/hold. Código em C em `skill/madcatpaws-firmware/exemplos/ae64-pro/` (um arquivo por função); testes em `testar.py` e `testar_novas.py`. A skill gera o arquivo completo de uma vez (`..._v10_completo.bin`, CRC 98a6074f). Passou no simulador, **falta provar no teclado**. Teste do app: `?demo&paws&ae64`. O arquivo antigo, só com tap/hold (CRC c5a24f4c), ficou superado.
0.3.63 (2026-12-23): **ajustes nos teclados da família antiga** (pedido do Victor, para alguém testar): teclas das 4 camadas, acionamento (curso geral, próprio, RT, zonas mortas), luz (liga, brilho, velocidade, L1 a L20), perfil, WIN/MAC e padrão de fábrica. `podeGravar` em `src/v1.js` é a lista fechada; só vale depois da identificação, e cada gravação é relida (falhou: aviso e releitura). Pacotes iguais aos do SDK v1. Fora: teclas avançadas, macros, cores, calibração, arquivo e firmware. **Falta provar em teclado de verdade.** Teste: `?demo&v1` e `?demo&v1=surdo`.
0.3.64 (2026-12-23): **skill com passo a passo para qualquer teclado e versão** (pedido do Victor): `references/passo-a-passo.md`; sem receita, ela faz o porte direto, sem perguntar, e guarda `andamento.md` para continuar em outra conversa. `localizar.py` agora serve também para RISC-V (`assinaturas-ae64pro-0.0.5.0.json`, só hashes). `gravador.js`: o tipo de processador sai do arquivo, não da placa. As travas ficam: sem prova no simulador, não há .bin. **Falta provar num firmware de verdade que não seja as duas amostras.**
0.3.65 (2026-12-23): **família antiga com o resto das funções** (pedido do Victor): SOCD, DKS, MPT, MT, TGL, END, RS, macros, Combine, cores, calibração, Travel Test, curso geral, polling, exportar e importar (`src/v1avancadas.js`, `src/v1arquivo.js`, JSON nosso, `formato: madcatpaws-v1`). Conferido rodando o **firmware 1.1.1 real do WIN 60 HE MAX** num simulador (Unicorn), pela tela do app; **falta provar em teclado de verdade**. Fora: gravar firmware, porque o .bin desta família não diz de que placa é.
Aprendido no firmware: salva sozinho 0,5 s depois da última mudança; polling (`00 50 n`) e padrão de fábrica REINICIAM o teclado (`voltar()` espera e reconecta; na 0.3.63 isso faltava); Combine = 0x6000 | mods << 8 | tecla (diferente da v2); macro = até 84 ações por tecla e o teclado não devolve o conteúdo (cópia no navegador); SOCD lido pelo comando volta vazio se a tecla tiver RT; END sem atraso antes do protocolo 1.0.7; brilho 0 a 4 e velocidade 0 a 5.
0.3.66 (2026-12-23): o script de captura salva o .bin com o **nome da lista do hub** (`versão-data`, ex.: `v2.0.5.0-20260411.bin`; pedido do Victor), em qualquer modelo; antes era uma tabela por CRC e, fora dela, `firmware_placa_crc`. O nome vem da resposta da lista (`firmware_version`, `firmware_time`, casados pelo endereço `firmware_file`); se a lista carregou antes do script, do item escolhido na tela, conferido com a versão gravada no arquivo (o hub baixa sozinho a mais nova ao abrir a tela).
0.3.67 (2026-12-23): o script de captura ganhou um **botão na página do hub que baixa todas as versões da lista num .zip** (pedido do Victor): `firmwares_<placa>.zip`, cada .bin com o nome da lista, conferido por tamanho e CRC32; o que falhar fica de fora e sai no Console. A lista só é vista se o script for colado antes de abrir a tela de firmware (sair e entrar de novo recarrega). Escolher uma versão continua baixando só ela.
0.3.68 (2026-12-23): o script de captura **só baixa o .zip, pelo botão** (pedido do Victor, que aprovou o zip no hub): nada é salvo ao abrir a tela de firmware nem ao escolher uma versão. Saiu o código do .bin avulso (nome pela tela ou pela versão gravada no arquivo). Guia atualizado.
0.3.69 (2026-12-23): o .zip do script de captura **baixa sozinho** quando a lista chega, ao abrir a tela de firmware (pedido do Victor), uma vez por lista (por teclado); o botão roxo fica para baixar de novo ou se falhar.
0.3.70 (2026-12-23): **a skill procura e corrige o erro do Combine** em qualquer firmware (pedido do Victor): `references/combine.md`, `scripts/combine.py` (ARM: procurar, corrigir, testar) e `exemplos/combine/combine.c` (outros processadores). Causa: relatório NKRO com os modificadores depois das teclas, tudo no mesmo pacote. Correção: mandar antes um relatório só com o modificador. Conferido nas 12 versões oficiais do MK60: só a 2.0.9.0 tem o erro. A IA tem de validar em cada firmware (regra do Victor): quatro provas em `combine.md`, molde em `exemplos/combine/validar_mk60_2.0.9.0.py`. **Passou no simulador, falta provar num teclado.** O Victor fica na 2.0.5.0 com a v10, que não tem o erro. **Regra dele: a skill e o guia do patch só aparecem para os teclados v2 da Sparklink** (Configurações e chave MadCat, dentro do shell); nunca nas telas da v1, de outras famílias ou de conectar.
0.3.72 (2026-12-23): guia do patch: saiu a frase "No MK60, use a versão 2.0.5.0; nos outros, a que está no teclado" (pedido do Victor). Só texto. (A 0.3.71 não existe: virou a 0.3.73.)
0.3.73 (2026-12-23): só identificava os teclados do qmk.top (foi ao ar sem querer, por meia hora).
0.3.74 (2026-12-23): **terceira família: teclados do qmk.top** (GearHub, fabricante RongYuan; pedido do Victor), só teclados, com gravação. Telas nos **mesmos grupos do site** (pedido dele): Configurar teclado, Disparo rápido, Iluminação, Perfil local, Teste e calibração, Mais; em português e inglês.
Arquivos próprios: `src/v3.js` (protocolo), `telav3.js`, `v3avancadas.js` (SOCD, DKS, MT, TGL, macros), `v3funcoes.js`, `v3desenho.js`, `v3arquivo.js` (`formato: madcatpaws-v3`), `v3modelos.js` (VID:PID), `v3nomes.json` (número do modelo -> nome), `v3fichas.json` (limites de 46 modelos e nomes de switches), `mockv3.js` (simulado com memória). v1 e v2 não mudaram; `familia.js` só chega à v3 depois das duas. **Falta provar em teclado de verdade.**
Segurança: `podeEnviar` e `podeGravar` são listas fechadas, **nunca por faixa**: AC, 2C, 7F e 30 apagam memória ou entram no modo de gravação. Sem saber a subfamília (yc500 ou gen2: o mesmo número faz coisas diferentes), nada é gravado. Cada gravação é relida, menos as cores por tecla (o teclado não devolve). 15 ms entre pacotes: menos de 12 trava o teclado.
Calibração (só gen2), na ordem do site: `1C 01`, 2 s, `1C 00`, `1E 01`, cada tecla até o fundo, `1E 00` (salva). Tecla não apertada pode ficar descalibrada: a tela conta as que faltam.
Fatos do protocolo: documentação do sharkfin (dniminenn, GPL-3) e o JS do qmk.top que o Victor enviou; nenhum código copiado. O desenho é regra nossa (lugar = coluna x 6 + fileira), conferida com 183 modelos.
Fora: firmware, telinha, comunidade e IA do site, mouses, sem fio pela interface comum. **O IOT não é necessário** para o nosso app.
Teste: `?demo&v3` (yc500), `=gen2`, `=gen2comum`, `=ycmag`, `=lote`, `=surdo`, `=eco|mudo|duvida|fora|embaralhado|v2`.
Também na 0.3.74: etiqueta com a família do teclado (Sparklink v2, Sparklink v1, qmk.top) acima da versão do app (pedido do Victor).
0.3.75 (2026-12-23): v1: no MT, "Ao tocar" e "Ao segurar" estavam trocados desde a 0.3.65. No firmware 1.1.1 o campo 0 é o de segurar e o 1 é o do toque (conferido rodando a varredura, 0x147e0). O formato do comando e do arquivo exportado não mudou.
0.3.76 (2026-12-23): v1: **chave MadCat também na família antiga** (regra do Victor: o que acrescentamos só aparece com ela ligada; começa desligada). `src/v1paws.js`. Com o firmware original ela libera caracteres, atalhos e mídia no MT (o firmware já aceita). Com o firmware modificado do **WIN 60 HE MAX 1.1.1** (comando 60, `t.verPaws()`; só pergunta à placa 167909634): tap/hold com Fn, perfil, mouse, toque duplo e "outra tecla conta"; sticky; camada "uma vez" (0xF011 a 0xF013); velocidade das teclas de mouse; cor do Caps; luz da tecla (pisca e fade ao entrar no perfil). Exportar e importar levam tudo (`paws`). A janela de escolha é própria (`escolherV1`): a da v2 não mudou. **Tela nova da v1 que seja nossa: pôr atrás de `ligadaV1(t)`.** O patch foi testado só em simulador e o app não grava firmware na v1.
