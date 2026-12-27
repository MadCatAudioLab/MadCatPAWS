# Passo a passo do porte, para qualquer teclado e versão

Siga na ordem. Cada passo diz o que fazer, como reconhecer o que procura e **como provar**. Só avance com a prova. Anote tudo em `andamento.md`.

Nas buscas, use `mapear.py BIN --lista s.txt` e `--ver s.txt 0xENDERECO 80`. Os números entre parênteses são os do AE64 Pro V0.0.5.0: servem para comparar a forma, **nunca para copiar**. Os do MK60 estão em `mapear.md` e `portar.md`.

## 0. Qual é o caso
Rode `patch.py identificar`, depois `mapear.py`.

| O que apareceu | Caminho |
|---|---|
| Tem receita | `patch.py aplicar`. Fim |
| ARM | Primeiro `exemplos/arm/portar_arm.py` (SKILL.md, passo 3a). Só siga abaixo para o item que ele disser que faltou |
| Tabela de comandos achada, ARM ou RISC-V | Mesmo programa: passos 1 a 9. É a maior chance de dar certo |
| Tabela de comandos achada, outro processador | Os mesmos passos, sem o `localizar.py`. Precisa de compilador e simulador para ele |
| Processador reconhecido, sem a tabela | Outro programa, como a família antiga (FFA0). Só o passo 1 e os testes se aproveitam: ache varredura, lista de teclas, relatório e comandos do zero. Avise que a chance é bem menor e que o app talvez não fale com esse teclado |
| Não é `a5 5a af be`, ou não reconhece o processador | Pare e conte o que viu |

Arquivo de versão que já traz defeito conhecido (no AE64 V0.1.0.0 e no MK60 2.0.9.0, o Combine falha): porte nele se foi o que a pessoa mandou, corrija o defeito junto (passo 7) e avise que ele vem do oficial.

## 1. Achar as rotinas
`python3 localizar.py BIN --json achados.json`. Funciona para ARM (formas do MK60) e RISC-V (formas do AE64). Para cada rotina ele dá o endereço e, embaixo, `antigo->novo` dos endereços que ela usa: **é daí que sai a RAM nova**.

- EXATO: abra na lista e confira se faz o que a tabela do passo 2 diz.
- PROVAVEL, AMBIGUO, AUSENTE: ache pelo passo 2.
- Quase tudo AUSENTE: o compilador ou a versão mudou muito. Vá direto ao passo 2, que não depende da forma.

## 2. Achar à mão, pela função
Comece pela tabela de comandos do `mapear.py`, porque ela dá nome às coisas. Cada linha leva à seguinte.

| Item (`alvo.h` ou gancho) | Como reconhecer | Como provar |
|---|---|---|
| `RX`, `TX` | O tratador `06 01` lê linha e coluna do pacote e escreve a resposta | Chamar com `06 01 l c`: a resposta repete `06 01 l c` |
| `MAPA`, passos 0x2E e 0x3C6 | No `06 01`: linha × 0x3C6 + coluna × 0x2E; modo em +0x11, dados em +0x1E | Escrever um código no mapa e ler por `03` |
| `ESTADO`, `PASSO_ESTADO` | No laço, a varredura percorre linhas × colunas com outro passo (0x4C); byte 9 vale 0, 1, 2 ou 0xB | Apertar no simulador e ver o byte 9 ir de 0 a 1 e 2 |
| Laço e varredura | Rotina sem argumentos que chama sensores, varredura, macros, montar relatório e enviar | Rodar o laço com um sensor apertado gera relatório |
| `aperta`, `solta` | Chamadas pela varredura com (código, dono). A primeira começa recusando código ≤ 3 e separa por faixas 0x1000 a 0xF000 | Chamar com 4: a lista ganha [4, dono] e a quantidade sobe |
| `QUANTAS`, `PENDENTE` | Quantidade: somada no aperta, lida ao montar o relatório. Pendente: byte que o laço testa antes de montar | Idem |
| `F_FUNCAO` | Chamada para códigos 0xF2xx a 0xF5xx, com desvio por tabela | Chamar com 0xF206: o perfil vira 1 |
| `F_MT` | Desvio da varredura por modo (0 a 7), caso 3 | MT comum funciona no simulador |
| `CAMADAS`, soltar Fn | Seis bytes; o trecho que solta a Fn procura a camada mais alta ainda presa e esvazia a lista de teclas | Segurar Fn1 muda o byte da camada ativa |
| `PERFIL` (+1 = sistema) | Usado para escolher o setor da flash por perfil | Trocar de perfil pela tecla |
| `F_RELOGIO` | Rotina curtíssima, chamada em todo lugar, que lê uma palavra somada na interrupção do timer | Mudar a palavra muda o retorno |
| `REL`, `F_FILA_USB`, `F_MOUSE` | Mouse compara o código com 0x4100 a 0x4B01 e monta [4, botões, x, y, roda] | 0x4100 gera botão 1; 0x4700 gera x = +1 |
| Memória: ler e gravar tabela | Entradas de 16 bytes [nome, endereço, id, padrão], fim com id 0xFFFF. Chamadas em par, duas tabelas por área | Mudar um ajuste, salvar, zerar a RAM, carregar: volta |
| `SALVAR` | A tarefa de gravação testa bits; `05 02` liga o da luz do perfil | Ligar o bit e rodar a tarefa grava na flash |
| `AJUSTES_LUZ`, `ZONA` | O início da luz põe o ponteiro da descrição da zona nos ajustes. A descrição traz colunas, linhas e ponteiros de quadro, pintura e mostrado | Colunas × linhas = número de LEDs; mudar o modo muda o quadro |
| `F_MOTOR`, `F_QUADRO` | A tarefa da luz chama o motor com (ajustes, estado), soma o retorno ao relógio, e a cada 10 ms chama o quadro | Rodar e ler o quadro |
| Tamanho do estado do motor | Distância entre os estados das duas zonas, ou o tamanho que o motor zera ao trocar de modo | O segundo motor não escreve fora do dele |
| `VAR_EFEITOS` | Variáveis de RAM que os efeitos usam fora do estado (L8 e L14). Liste todas as escritas das rotinas de efeito | Teste "RGB em L8 e L14 com a luz do perfil por cima" |
| Pintura de Fn, Caps e perfil | Chamada pelo quadro. Laço de linhas × colunas lendo o mapa; depois o Caps; depois os bits de troca de perfil (0x78) com 500 ms | Fn, Caps e perfil mudam o quadro |
| `EVENTOS` | Palavra em que esses bits são testados e apagados | Idem |
| Fim da RAM zerada | Laço no começo do programa que zera de um endereço a outro | Encher de lixo e rodar o laço |

## 3. Conferir medidas
Linhas, colunas do mapa, colunas de LED, posição do Caps e número de LEDs mudam entre teclados. No C há medidas escritas direto: 90 LEDs (15 × 6), Caps na linha 3, coluna 0 (LED 45), passos 0x3C6 e 0x2E. O app usa LED = linha × 15 + coluna e três palavras por máscara (até 90 LEDs). Teclado maior que isso: deixe a luz do perfil de fora e mantenha as outras.

## 4. Simulador com o oficial
Adapte `exemplos/ae64-pro/simulador.py` (RISC-V) ou `exemplos/arm/simulador.py` (ARM). Troque por imitações só a flash, a espera dos sensores, o envio USB e o `printf`. **Prova:** apertar e soltar uma tecla pelo valor do sensor gera os dois relatórios certos; a luz muda o quadro; salvar e ler funciona. Sem isso, nada do que vem depois vale.

**Aproveite e procure o erro do Combine:** com o oficial no simulador, aperte uma tecla 0x1106 (Ctrl+C) e veja se o modificador sai antes da tecla. Como decidir e corrigir: `combine.md`. Em ARM, `combine.py procurar` já aponta o lugar.

## 5. Espaço
- **Arquivo:** código novo no fim. Limites medidos: 0x28000 bytes no MK60 e 0x40000 no AE64. Em outra placa, procure a rotina de cópia de reserva ("App backup start"): o tamanho que ela copia é o limite. O patch usa cerca de 6,5 KB.
- **RAM:** 1400 bytes. Procure a sobra logo depois da área zerada ao ligar e confirme, por todas as referências, que não é pilha, heap nem memória do USB. Aumente o limite do laço que zera. Se não houver sobra, tire do topo da pilha depois de medir o uso (como no MK60).

## 6. Montar
Copie `exemplos/ae64-pro/` e troque: `alvo.h` (tudo), `SIM`, SHA-256 e ganchos de `monta.py`, registradores de `ganchos.S`. Em cada gancho, leia as instruções em volta e anote: que registradores estão vivos, quais o trecho original mudava, para onde voltar. `velhos.txt` recebe os bytes antigos, lidos do arquivo **dela**: na primeira vez o `monta.py` imprime as linhas que faltam; confira cada uma na lista antes de aceitar.

Em ARM Thumb, compile o mesmo C (`--target=thumbv7em-none-eabi`) e refaça os ganchos com `bl`/`b.w`, como em `exemplos/mk60-2.0.9.0/`.

Ligue em `FUNCOES` só o que estiver portado: 1 tap/hold, 2 sticky, 4 mouse, 8 luz (16 = modos da Fn, etapa 2).

## 7. Uma função por vez
Correção do Combine, se o erro existir (`combine.md`), tap/hold, sticky, mouse, comando `05 06` com memória, luz. Depois de cada uma, rode os testes dela **e** a comparação com o oficial.

## 8. Provar tudo
`testar.py` inteiro e `testar_novas.py` inteiro, adaptados. Obrigatórios: funções desligadas = oficial idêntico; sorteio com tudo ligado sem nada preso; memória lida pelo oficial; pilha medida; fora dos ganchos, nenhum byte mudado; Combine com o modificador antes da tecla. Troque o modificado pelo oficial e veja os testes das funções novas falharem.

**O vazio também pode estar em uso.** Se o código novo ficou em espaço livre depois do programa, rode o oficial com todos os efeitos de luz, camadas e comandos, anotando as leituras acima do fim dele. No FUN60, o fabricante lia um byte fora de uma tabela e contava com 0xFF ali: com código no lugar, a luz desenhava no endereço errado. Achou uma leitura dessas, comece o código depois dela.

## 9. Entregar
O .bin com a versão no nome e `_teste`, o aviso de porte novo do `SKILL.md`, a lista do que funciona e do que ficou de fora, e a pasta do porte com o `andamento.md` (sem o .bin). Com essa pasta, a próxima pessoa com o mesmo firmware não começa do zero.

## ARM: completar o que o automático não achou
1. `python3 -B portar_arm.py oficial.bin --mapa` mostra tudo o que foi achado. A mensagem de recusa diz o símbolo.
2. Ache o endereço pela tabela do passo 2. O mapa comentado da amostra VGN (`exemplos/arm/amostra_vgn.py`) mostra o que cada nome é.
3. Faça uma cópia de `amostra_vgn.py` com os endereços deste firmware e o SHA-256 dele, e gere as assinaturas: `python3 -B gerar_assinaturas.py oficial.bin mapa.py ../../assets/assinaturas-arm2-<modelo>-<versão>.json`. O `portar_arm.py` usa todas as amostras que achar em `assets/`.
4. Rode o `portar_arm.py` de novo. Os testes são os mesmos: endereço errado não passa.

Se a recusa for de forma (outros registradores num gancho, outra medida de LED), a adaptação é no `portar_arm.py` ou em `exemplos/arm/ganchos.S`; mudou o C ou os ganchos, rode `compila.sh` (precisa de clang).
