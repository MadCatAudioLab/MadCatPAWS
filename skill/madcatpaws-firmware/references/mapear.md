# Abrir e mapear o firmware de qualquer teclado Sparklink

A ordem do trabalho está em `passo-a-passo.md`. Aqui ficam o mapa das duas amostras e as explicações.

Base deste roteiro: MK60 (ARM Cortex-M4) e AE64 Pro (RISC-V, família HPMicro HPM53xx por dedução). São processadores diferentes, mas **o programa é o mesmo**, compilado para cada um. As estruturas, a ordem das rotinas e a tabela de comandos se repetem. O que muda são endereços, tamanhos e, entre versões, alguns campos. Com duas amostras isso é uma boa aposta, não uma garantia: confira cada item.

## 1. O arquivo
`python3 mapear.py arquivo.bin`. Cabeçalho: magia `a5 5a af be`, placa (4 bytes), início 0x1000, tamanho dos dados, CRC32 dos dados. Igual nos dois.

## 2. O processador
| Sinal nos primeiros bytes de 0x1000 | Processador |
|---|---|
| Palavra 0x2000xxxx e depois um endereço ímpar | ARM Cortex-M (pilha e início) |
| `97 xx xx xx` (`auipc gp`) e `93 81 xx xx` (`addi gp,gp`) | RISC-V |
| Nada disso | Pare. "Parece criptografado" só depois de testar os outros processadores e de ver se há textos legíveis |

## 3. O endereço de carga
O código guarda endereços absolutos de textos. Subtraia a posição do texto no arquivo de cada endereço: a diferença que mais se repete é o endereço do byte 0. Deu 0x08008000 no MK60 (56 votos contra 9) e 0x80020000 no AE64 (145 contra 25). Votação apertada = conferir à mão.

## 4. A desmontagem
`python3 mapear.py arquivo.bin --lista saida.txt` (precisa de `capstone`), depois `--ver saida.txt 0xENDERECO`. Em RISC-V, `gp` aponta para o meio da RAM e muitos acessos usam `gp+n`: o valor dele tem de estar certo, na leitura e no simulador. Errar o `gp` não dá erro, só resultado falso (aconteceu).

## 5. Os pontos de apoio
1. **Tabela de comandos HID**, impressa pelo `mapear.py`. `06 01` lê e `06 02` grava função avançada; `05 06` é a cor do Caps; `03` é o mapa de teclas; `08 01` entra no modo de gravação. Do tratador saem os endereços do pacote recebido, da resposta e do mapa de teclas.
2. **Textos de depuração**: "Loading Config KeyParam", "App backup start" ficam dentro das rotinas de memória.
3. **Laço da tarefa**: chama, nesta ordem, leitura dos sensores, varredura das teclas, macros, montagem do relatório e envio. Quem chama a varredura é ele.
4. **Varredura**: no AE64, desvia por uma tabela de 8 entradas (modo 0 a 7); a do modo 3 é o MT. É nela que ficam as chamadas de apertar e soltar, e o trecho que solta a camada Fn.

## 6. Mapa das duas amostras
| O quê | MK60 2.0.5.0 | AE64 Pro V0.0.5.0 |
|---|---|---|
| Byte 0 do arquivo / limite medido | 0x08008000 / 0x28000 | 0x80020000 / 0x40000 |
| Laço da tarefa | 0x0801BE44 | 0x8002793C |
| Varredura | contém 0x08018EA8 | 0x80026108 |
| Leitura dos sensores | não isolada | 0x80026B88 |
| Apertar (código, dono) / soltar | 0x080170B8 / 0x0801549C | 0x80025732 / 0x80025836 |
| MT de fábrica (estado, dados, dono) | 0x08012F70 | 0x80025BC0 |
| Perfil, luz e macro (código, estado) | 0x08019CC8 | 0x8002531A |
| Relógio em ms | 0x08015F7C | 0x80033330 |
| `06 02` grava / `06 01` lê | 0x0801338C / 0x08013310 | 0x8002D2B6 / 0x8002D400 |
| `05 06` | 0x08017B00 | 0x8002CEA0 |
| Mapa de teclas | 0x20007284 | 0x84FD0 |
| Estado das teclas, passo da tecla / da linha | 0x20004B24, 0x50 / 0x690 | 0x82A68, 0x4C / 0x63C |
| Camada ativa, próxima, Fn0 a Fn3 | 0x200045F8 | 0x82A50 |
| Lista de apertadas / quantidade | 0x2000139C / 0x20000600 | 0x805E0 / 0x8D2A4 |
| Perfil e sistema | 0x200045EC | 0x82A5C |
| Tarefa da luz / quadro | 0x08026028 / 0x08024CFC | 0x8002B468 / 0x8002AFE2 (chamado em 0x8002B4C6) |
| Motor de efeitos (ajustes, estado) | 0x080233BC | 0x8002AD92, estado de 552 bytes em 0x80AC0 |
| Ajustes da luz | 0x20009C44 | 0x80F10 |
| Descrição da zona das teclas | na flash | 0x8003B730: 15 × 6 LEDs, quadro 0x8D12C, pintura 0x8CFC4, mostrado 0x8CCF4 |
| Pintura de Fn, Caps e troca de perfil | 0x08013C60 | 0x80034D08 |
| Variáveis fixas de L8 e L14 | 0x2000A100 | 0x8D2F0 |
| Mouse: apertar e repetir / soltar | ver o do MK60 2.0.9.0 em `mapa.py` | 0x80025386 / 0x80025488; relatório em 0x807FF |
| Tabelas da memória, por perfil / global | ver o do MK60 2.0.9.0 em `mapa.py` | 0x80039394 e 0x8003B860 / 0x8003A50C e 0x8003A2FC |
| Ler e gravar uma tabela | ver o do MK60 2.0.9.0 em `mapa.py` | 0x8002B68A / 0x8002B6C0 (endereço, tamanho, tabela) |
| Pedidos de gravação | 0x2000A2AC | 0x8D378: 1 luz do perfil, 8 global |
| Pacote recebido / resposta | 0x20009970 / 0x2000071C (varia por tratador) | 0x81010 / 0x80FD0 |

Na V0.1.0.0 do AE64, o estado da tecla já tem 0x48 bytes, em vez de 0x4C: **versão nova pede mapa novo**, mesmo no mesmo teclado.

### Terceira amostra: VGN Flash Extreme (placa 0x10003, ARM)
Mapa em `exemplos/arm/amostra_vgn.py`. ARM como o MK60, com as medidas de tecla do AE64 (0x4C por tecla na 2.0.0.2; 0x44 na 1.1.3.2). O que ela ensinou:
- **A ordem dos efeitos de luz muda entre teclados.** O estático é o L1 no MK60 e o L21 no VGN; L2 a L9 do MK60 são L1 a L8 nele. `portar_arm.py` reconhece cada efeito pelo código e traduz (`ordem_efeitos`).
- **A varredura muda de registradores a cada versão.** Por isso ela é lida pela função de cada trecho, não pela forma.
- A camada Fn pinta de branco toda tecla com função, e não há indicador de troca de perfil de fábrica.
- Num Cortex-M o endereço 0 é legível: o arco-íris oficial de L4 a L6 lê dali. No simulador, mapeie essa área.
- A partida zera a RAM até o topo da pilha, inclusive a parte que o patch usa.

### Quarta amostra: MK60 2.0.9.0 (ARM)
Mapa em `exemplos/mk60-2.0.9.0/mapa.py`. Mesmo teclado da primeira amostra, outra disposição: 0x48 bytes por tecla, relatório de teclas em NKRO, modos avançados até 9 e uma passada do MT antes da varredura. Perfis e ajustes salvos ficam nos mesmos lugares da 2.0.5.0, com os mesmos números. O que ela ensinou: `patch-em-c.md`.

### Igual nos dois
- Mapa de teclas: 6 linhas × 21 colunas, 46 bytes (0x2E) por tecla, 0x3C6 por linha. Bytes 0 a 15 = 8 camadas (sistema × 4 + camada), 0x11 = modo avançado, 0x1E a 0x2D = 16 bytes de dados do modo.
- Modos: 1 DKS, 2 MPT, 3 MT, 4 TGL, 5 END, 6 SOCD, 7 RS.
- Estado da tecla: bit 0x80 do byte 0 = continuar processando; byte 9 = 0 solta, 1 acabou de apertar, 2 segura, 11 acabou de soltar; 0x1A = curso; 0x38 = hora e 0x3C = fase do modo.
- Dono de uma tecla na lista = (linha+1) × (coluna+1), em 8 bits. Combine usa 0xFC e macro, 0xF0.
- Códigos: 0x00xx tecla, 0x1Mxx Combine (M = 1 Ctrl, 2 Shift, 4 Alt, 8 Win), 0x2xxx e 0x3xxx mídia, 0x4xxx mouse, 0xF10n camada Fn, 0xF2xx a 0xF5xx perfil, luz e macro.

## 7. Simulador antes de mudar qualquer coisa
Rode o **oficial** no `unicorn` até uma tecla apertada virar o relatório USB certo. O jeito mais fiel é o do AE64: escrever o valor do sensor na RAM e deixar o firmware calcular curso, acionamento e relatório (`exemplos/ae64-pro/simulador.py`). Lá, só foram trocadas por imitações a flash, a espera do sensor, o envio USB e o `printf`.

## 8. Escrever e encaixar
- Escreva em **C** (`exemplos/ae64-pro/taphold.c`): a lógica é a mesma em todo teclado e só o `alvo.h` muda. Os ganchos são poucas linhas de montagem por processador (`ganchos.S`). Em ARM, o molde é `exemplos/mk60-2.0.9.0/`.
- Um arquivo por função em `exemplos/ae64-pro/`: `taphold.c`, `sticky.c`, `mouse.c`, `luz.c` e `ajustes.c` (comando `05 06` e memória). **Porte todas de uma vez**: é o que a pessoa espera.
- Ganchos das outras (AE64, em `monta.py`): sticky, só as chamadas de apertar e soltar **da varredura**; mouse, apertar, segurar, soltar e enviar; luz, pintura da Fn, do Caps e da troca de perfil, escolha dos LEDs com o RGB desligado e a chamada do quadro; memória, as quatro chamadas de ler e gravar, com uma tabela a mais em cada.
- Memória: cada ajuste tem um número próprio (0x8280 a 0x82AC) que não pode existir nas tabelas do oficial. Gravando em tabelas separadas, uma área cheia faz o firmware apagar tudo e regravar só a tabela da vez: salve as outras de novo.
- Soltar a Fn limpa a lista de teclas **sem mandar relatório**. Quem põe tecla virtual na lista (sticky) tem de pedir o relatório, senão o modificador fica preso no computador. O sorteio com tudo ligado achou isso no AE64.
- Ganchos do tap/hold: apertar, soltar, chamada do MT na varredura, teste de camada ativa na varredura, antes da varredura, antes do relatório, validação do `06 02` e o `05 06`.
- Antes de cada troca, confira os bytes antigos e aborte se forem outros. Depois, confira que nada fora dos ganchos mudou.
- Código novo vai no fim do arquivo. Compare o tamanho final com o da versão oficial mais nova: ficar abaixo dela é um bom sinal de que cabe.
- RAM: prefira a sobra logo depois da área zerada ao ligar e aumente essa área, para começar sempre em zero (AE64: 1400 bytes em 0x8D430). Confirme que não é heap, pilha nem memória do USB. No MK60 a RAM saiu do topo da pilha, e por isso precisou de uma marca de "já iniciada".
- Meça a pilha usada com o oficial e com o modificado.
- Refaça tamanho e CRC32.

## 9. Provar
Rode `exemplos/ae64-pro/testar.py` (tap/hold e comparação com o oficial) e `testar_novas.py` (sticky, mouse, luz, memória e tudo junto), adaptados. O mínimo:
1. Os casos de uso (toque, segurar, duplo, Fn, perfil, mídia, digitação rápida).
2. Sem as opções novas, relatórios **e memória** idênticos aos do oficial, com todos os modos misturados.
3. Sorteio de eventos: nenhuma tecla ou camada presa.
4. Salvar, desligar e ler de volta, no novo e no oficial.
5. O teste com oficial contra oficial tem de falhar, senão não prova nada.

## O Combine falha em versões novas
Causa conhecida e com correção: `combine.md`. A V0.1.0.0 do AE64 e a 2.0.9.0 do MK60 mandam Ctrl e C no mesmo relatório NKRO, com os modificadores depois das teclas.
