# Portar o patch para outro firmware

**Porte novo em ARM: escreva em C, com `patch-em-c.md`.** Esta página descreve a v10 original, em assembly, e serve para entender os ganchos. Leia inteiro antes de escrever código. Referência: MK60 2.0.5.0, carga 0x08009000, Cortex-M4. O código até a v9 está em `codigo-v9.asm`, desmontado; endereços marcados `;original` são rotinas do firmware oficial e precisam ser trocados. O que a v10 acrescenta (tap/hold) está em `patch-v10.py`, em assembly comentado, com os bytes conferidos em cada gancho. A v10 também tira do mouse os modos 1 e 2: num porte novo, faça só o constante.

## Ordem de trabalho
1. **Cabeçalho.** `fw.cabecalho` sem erros. Placa, tamanho, CRC. Se o endereço de carga não for 0x08009000, pare e descubra o certo pelo vetor inicial e pelos ponteiros.
2. **Localizar.** `localizar.py`. EXATO e PROVAVEL são candidatos, não prova. Para cada um, compare com `desmontar.py` o contexto e quem chama (`--refs`). As linhas `antigo->novo` mostram como mudaram os endereços de RAM e das tabelas.
3. **Mapa novo.** Tabela com função, endereço antigo, novo e como foi conferido. Inclua a RAM: posição errada de RAM não aparece na busca e corrompe dados em silêncio.
4. **Simulador com o oficial dela.** Copie `E` de `simulador.py`, troque todos os endereços e faça digitação, luz e memória funcionarem no .bin original. Sem isso nenhum teste posterior vale. Endereços não listados em `localizar.py` (`ini`, `main`, `prep`, `rx`, `tx`, `lista` etc.) têm de ser achados na desmontagem. Matriz, passos de tabela (0x3C6, 0x2E, 0x690, 0x50, 0xD2) e número de LEDs (90) também mudam entre modelos.
5. **Uma função por vez**, nesta ordem, porque o app decide o que mostrar pelo número da versão (índice 30), e as versões se acumulam: luz (7), mouse (8), sticky (9), tap/hold (10). Responda só a versão cujo conteúdo está todo presente.
6. **Testar** com `testar.py` adaptado. Compare sempre com o oficial dela: desligado, tudo tem de ficar idêntico. Rode também o teste com oficial contra oficial: os testes das funções novas têm de falhar, senão não provam nada.
7. **Revisão final.** Desmonte cada gancho no arquivo pronto e releia. Confira que nenhum byte fora do planejado mudou.

## Como o patch é montado
- **Código novo no fim da imagem.** Ganchos trocam uma instrução por `bl`/`b.w` para lá. Limite medido no MK60: arquivo de 0x28000 bytes.
- **RAM própria tirada do topo da pilha.** O valor inicial da pilha aparece em dois lugares (0x08009000 e 0x08009228). Patch usa 1152 + 80 + 48 + 80 bytes. Meça o uso real de pilha antes e confirme que ninguém usa a região.
- **Memória:** as tabelas de ajustes são copiadas para o fim com entradas novas de 16 bytes `[nome, endereço na RAM, id, padrão]`. Três lugares usam cada tabela. Ids: por perfil 0x8280 a 0x82AC; globais 0x8280 a 0x82A8. Confirme que não existem no firmware dela.
- **Depois de editar,** `fw.fecha` refaz tamanho e CRC.
- Antes de cada troca, confira os bytes antigos no endereço e aborte se forem outros.

## Ganchos no MK60 2.0.5.0
| Onde | Vai para | Função |
|---|---|---|
| 0x08017B00 | CMD, CMD_LUZ, CMD_MOUSE, CMD_STICKY | base |
| 0x0800E90A, EA38, ED0A | tabela por perfil | base |
| 0x0800E03E, E9E0, EB52 | tabela global | base |
| 0x08013D3C | PINTA com índice 0 (Caps) | luz |
| 0x08013DA4 | LACO_FN | luz |
| 0x08013F54, 0x0801405E | AVISO | luz |
| 0x0801416A | ZONA e LIMPA | luz |
| 0x080260A2 | RODA | luz |
| 0x08024D42 | TINTA | luz |
| 0x0801BE5C | VARRE | mouse |
| 0x080190BC, 0x080190EA | APERTA_MOUSE, SEGURA_MOUSE | mouse |
| 0x08018FDC, 0x08019064 | SOLTA_MOUSE | mouse |
| 0x08018D8A | ENVIA | mouse |
| 0x080170B8 | OUTRA | sticky |
| 0x08019146 | ARMA | sticky |
| 0x08019038, 0x08019044 | SOLTA | sticky |
| 0x0801BE80 | VOLTA | sticky |
| 0x0801BE80 | DRENA, que segue para VOLTA | tap |
| 0x0801BE5C | PRE, que segue para VARRE | tap |
| 0x080170B8, 0x0801549C | APERTA e SOLTA da fila (a primeira segue para OUTRA) | tap |
| 0x08018F5E | MTX, no lugar do tratador do modo 3 | tap |
| 0x08018EA8 | MODO: mantém o modo 3 da tecla em andamento com camada Fn ativa | tap |
| 0x080133D0 | VALIDA: aceita códigos de 0x1000 para cima quando há a marca A5 | tap |

## Tap/hold avançado
Gravar `06 02 linha coluna 03` + 16 bytes; ler `06 01 linha coluna`. Bytes: toque(2) segurar(2) tempo(2) duplo(2) espera(2) opções(1, bit 0 = outra tecla conta como segurar) **A5** 0(4). Sem o A5 roda o tap/hold original. Segurar 0 repete o toque; duplo 0 não espera. Na gravação, a v10 devolve 0 no byte do modo quando aceita e FF quando recusa.
Códigos: `0x1000 | mods<<8 | tecla` (Ctrl 1, Shift 2, Alt 4, Win 8), F100 a F103 camadas, F205 a F208 perfis, F500 a F50F macros. Fica salvo com o mapa de teclas.
Estado da tecla (0x20004B24 + linha × 0x690 + coluna × 0x50): situação em +9 (1 apertou, 2 segura, 0xB soltou, 0 parada), hora em +0x38, passo em +0x3C.

## Comando `05 06 B G R A índice modo` (0 grava, 1 lê; resposta com 4D no fim)
| Índice | Conteúdo | Salvo |
|---|---|---|
| 0 a 7 | Cores do Caps (0) e da camada Fn (1 a 7); A = 0 não pinta | perfil |
| 8 | B = LEDs com RGB desligado (1 sul, 2 norte, 3 ambos); G = efeito sobre a pintura | perfil |
| 9 a 12 | Cor da luz do perfil 1 a 4 | global |
| 13 a 16 | [piscadas, +0x80 fica aceso; aceso; intervalo; subida], em 10 ms | global |
| 17 a 28 | Teclas, 3 palavras por perfil (bit = linha × 15 + coluna); bits 90 a 94 = fade em 100 ms; bit 95 = também a tecla do perfil | global |
| 29 | Testar a luz agora | não |
| 30 | Versão, só leitura | não |
| 31 | [efeito, 0 = piscar; duração em 100 ms; velocidade; opções] | perfil |
| 32 a 43 | Mais 3 cores, cada uma [cor, 3 palavras de teclas] | perfil |
| 44 | Mouse: [DPI, 2 bytes; roda por segundo; modo, usar 0] | global |
| 45 | Sticky: [tempo em ms, 2 bytes; modificadores na ordem HID; 0] | perfil |

## Armadilhas já encontradas
- O keystone monta errado desvio condicional para endereço absoluto: use rótulo local e `b.w`. Também não monta `udiv`. Releia sempre o código montado.
- O keystone também trunca em silêncio `cbz`/`cbnz` fora do alcance: use desvios longos (`beq.w`).
- Teste pelo comando real, não escrevendo na RAM: o comando valida e pode recusar.
- A RAM tirada da pilha tem lixo ao ligar: a fila da v10 confere uma marca antes de usar.
- Um simulador com a mesma suposição errada aprova o erro. Aconteceu com o mapa de teclas: o índice é sistema × 4 + camada, não o contrário.
- L5, L6 e L7 com arco-íris leem um ponteiro nulo no simulador; o patch bloqueia essa combinação.
- L8 e L14 usam variáveis fixas (0x2000A100 a 0x2000A10F), trocadas em volta da segunda cópia do efeito.
- `aviso_1` aparece como AMBIGUO até no próprio 2.0.5.0: o certo é o primeiro dos dois.
- No 2.0.9.0 do MK60 o Combine parou de funcionar no teclado real, sem patch. Causa e correção em `combine.md`: procure o mesmo erro em todo firmware.

## Porte aprovado
Gere uma receita nova em `assets/patch-<modelo>-<versão>.json`, no formato da existente, com o SHA-256 do oficial e do resultado. Trechos do firmware original entram como `copia` (posição e tamanho no arquivo dela), nunca como bytes. Só chame de aprovado depois que um dono gravar e confirmar no teclado.
