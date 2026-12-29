# SOCD e RS: o defeito e a correção (MK60 2.0.9.0, v17)
Aprovado num MK60 de verdade em 26/12/2026. Vem no arquivo da etapa 2 (hoje a v18: depois do `pares.py`, rode o `reset.py`, ver `reset.md`).

## O defeito, para explicar à pessoa
SOCD decide qual tecla vale quando duas opostas estão apertadas, como A e D. O firmware oficial lê o teclado milhares de vezes por segundo, mas **anota só uma tecla por leitura**. Com as duas mudando quase juntas, a segunda fica para depois, e o SOCD decide com informação velha: às vezes vale a letra errada, até a pessoa soltar. No RS, a tecla só soltava quando voltava toda para cima.

## A causa, no código
- A leitura dos sensores (0x0801B1D8) registra a primeira mudança e **sai da rotina** (bloco 0x0801C0C8).
- A outra tecla fica no estado 1 ("acabou de apertar") por mais uma varredura. O SOCD age nesse aviso e aperta de novo quem já tinha perdido.
- O RS de fábrica compara o curso com 0 para soltar.

O mesmo defeito está na 2.0.5.0.

## A correção
1. **`pares.py`** troca a saída por "siga para a próxima tecla": todas as mudanças entram na mesma varredura.
2. **`pares.c`**, uma rotina para SOCD e RS, decide **pelo estado das duas teclas**, não pelo aviso. Quem chegou por último fica anotado em 2 bytes de sobra do estado da tecla: nenhuma RAM nova.
3. O RS solta no ponto normal e tem margem de 0,05 mm, para não ficar trocando com as duas na mesma altura.
4. **Defeito escondido que o item 1 revelou:** soltar uma tecla de mover o cursor (0x46xx a 0x4Bxx) zerava os botões do mouse sem mandar relatório. Com um clique solto na mesma varredura, ele ficava preso (0x08015D38). Quem fizer o item 1 em outro teclado tem de conferir isso.

## Custo, medido no simulador contra a v16
770 bytes de código, 574 devolvidos, RAM igual. Parado: igual. Com SOCD: até 0,44% de instruções a mais. A varredura em que uma tecla muda faz cerca de 27% mais trabalho, porque lê o teclado inteiro. No MK60, toque até a letra de 0,53 a 0,61 ms (oficial: 0,40 a 0,62 ms).

## Montar e testar
Sobre a v16 (`efeito.py`), em `exemplos/mk60-2.0.9.0/`:

    python3 -B pares.py v16.bin v17.bin
    python3 -B testar_pares.py v17.bin
    cd ../arm && python3 -B testar_arm.py oficial.bin v17.bin v17.bin.mapa.json

O `testar_pares.py` tem de **falhar** com a v16 no lugar: é a prova de que ele enxerga o defeito.

## Em outro teclado
AULA WIN 60 HE MAX 1.1.1: também tem correção, por outro caminho (o defeito lá é outro); veja `win60-he-max.md`. Nos demais:

Não há receita. Ache a leitura dos sensores e o SOCD, e prove o defeito no simulador com o .bin da pessoa: aperte uma tecla, a outra 1 varredura depois, espere e veja qual letra ficou. Só então corrija, na mesma ordem. Se a leitura já registra todas as mudanças, o defeito pode nem existir.

## MonsGeek FUN60 (qmk.top)
Não tem o defeito do MK60: cada tecla é resolvida na mesma leitura. De fábrica só existe "a última vence"; os outros modos e o RS vêm do patch (`exemplos/fun60/avancadas.c`, `tecla_par`). A rotina de tecla simples do fabricante roda "muda" para dizer se a tecla está apertada, já com o Rapid Trigger, e o patch só decide o que sai. Prova: `exemplos/fun60/provas/socd.py`.
