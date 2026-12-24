# Erro do Combine: procurar em todo firmware e corrigir

**Sintoma:** uma tecla com atalho (Combine, como Ctrl+C numa camada Fn) escreve só a letra, ou não faz nada. Com o Ctrl de verdade funciona. O defeito é do firmware **oficial** de algumas versões novas; não vem do patch.

**Faça esta procura em todo firmware sem receita pronta**, mesmo que a pessoa não reclame. Se o erro estiver lá, a correção entra no arquivo entregue junto com o resto do patch.

## Validação obrigatória
**Valide você mesmo, no arquivo da pessoa.** A tabela abaixo e o `combine.py` são pista, não prova: outro teclado pode ter outro formato, o erro pode não existir ou ter outra causa. Só entregue a correção com as quatro provas:

| Prova | Como | Se falhar |
|---|---|---|
| 1. O erro existe neste arquivo | Executar o **oficial** no simulador: `aperta` 0x1106, montar, enviar. Modificador e tecla saem no mesmo relatório, com o modificador depois | Não corrija. Diga que o erro não foi encontrado, ou que o sintoma tem outra causa |
| 2. A correção resolve | A mesma sequência no **corrigido**: o modificador sai num relatório anterior. Ctrl+C, Ctrl+Shift+Z e Win+D | Não entregue |
| 3. Nada mais mudou | Sorteio de apertar e soltar nos dois, com teclas comuns, modificadores e Combine: iguais, menos o relatório extra. Nada preso no fim. Fora da chamada trocada, nenhum byte mudado | Não entregue |
| 4. O teste sabe falhar | Rodar as provas 2 e 3 com o oficial no lugar do corrigido: a 2 tem de falhar | O teste não vale: refaça |

Em ARM, `combine.py testar` executa só o trecho da correção: cobre parte das provas 2 e 3, **não** substitui a sequência completa (apertar, montar, enviar). Mostre à pessoa os relatórios antes e depois, e diga o que foi medido, o que é dedução e que falta o teste no teclado dela. Se ela gravar e o Combine continuar falhando, a dedução estava errada: registre isso no `andamento.md` e investigue de novo, em vez de repetir a mesma correção.

## A causa
O teclado manda ao computador um relatório com as teclas apertadas. No relatório NKRO destas versões (17 bytes: id, 15 bytes de teclas, 1 byte de modificadores), os modificadores vêm **depois** das teclas. O Combine aperta Ctrl e C no mesmo instante, os dois vão no mesmo relatório, e o computador lê o C antes do Ctrl. Com o Ctrl físico não acontece, porque ele vai num relatório anterior.

| Firmware | O que sai com Ctrl+C (tecla Combine) | Situação |
|---|---|---|
| MK60 2.0.5.0 | Um relatório comum, modificador no primeiro byte: `01 00 06` | Certo |
| MK60 2.0.7.0 | Primeiro um relatório comum só com o Ctrl, depois o NKRO com o C | Certo |
| MK60 2.0.9.0 | Um NKRO só: `01`, C, ..., Ctrl no byte 16 | **Erro** |
| AE64 Pro V0.0.5.0 | Relatório comum, modificador primeiro | Certo |
| AE64 Pro V0.1.0.0 | Um NKRO só, modificadores declarados depois das teclas | **Erro** |

Medido: a ordem dos bytes, executando os firmwares no simulador, e o sintoma relatado por um dono de MK60 e AE64. Dedução: que o computador lê nessa ordem. A correção foi **aprovada num MK60 de verdade** (2.0.9.0, 24/12/2026, dentro do patch completo). Em outro modelo ou versão ela ainda não foi provada: diga isso ao entregar.

## ARM: automático

    python3 combine.py procurar arquivo.bin
    python3 combine.py corrigir arquivo.bin saida.bin
    python3 combine.py testar arquivo.bin saida.bin

- **ERRO DO COMBINE PRESENTE**: corrija. Em `corrigir`, a entrada pode ser o oficial ou o porte já montado: rode por último, sobre o arquivo com todas as funções. Acrescenta 88 bytes e troca uma chamada.
- **NAO ACHEI**: a forma conhecida não está lá. Confirme como abaixo antes de dizer que não há erro.
- **AMBIGUO**: leia os trechos na desmontagem e resolva à mão.
- `testar` tem de terminar em OK. Ele também falha se o original não tiver o erro. Depois dele, faça a validação completa acima.

Conferido nas 12 versões do MK60 de 1.0.2.0 a 2.0.9.0: só a 2.0.9.0 tem a forma do erro.

## Como confirmar, em qualquer processador
No simulador, com o firmware oficial: chame `aperta` com 0x1106 (Ctrl+C) e um dono qualquer, depois a rotina que monta o relatório e a que envia. Anote tudo o que for posto na fila USB, na ordem.
1. O modificador sai num relatório anterior ao da tecla, ou antes dela no mesmo relatório: **não há erro**.
2. Os dois saem no mesmo relatório e o byte dos modificadores vem depois das teclas: **há erro**.

Repita com a tecla já solta e apertada de novo. Se houver dois modos (NKRO e comum, usado pela BIOS), teste o que vale ao ligar o teclado.

## Corrigir à mão (RISC-V e outros)
Use `exemplos/combine/combine.c`, que não depende do processador:
1. Ache a chamada que põe o relatório NKRO na fila USB. Logo depois dela, o firmware costuma copiar os 17 bytes para guardar o "relatório anterior", que ele compara antes de enviar o próximo.
2. Em `alvo.h`, defina `COMBINE_ANTERIOR` com o endereço dessa cópia. Se ela não existir, use 17 bytes da RAM própria e defina `COMBINE_GUARDA`.
3. Se o tamanho não for 17 ou os modificadores não forem o último byte, ajuste o C.
4. Inclua `combine.c` nos `FONTES` e troque só essa chamada por `combine_envia`. Fila e relatório são os mesmos argumentos.
5. Confira que a fila tem ao menos 2 vagas (8 no MK60).

`python3 -B exemplos/combine/testar_c.py` prova a lógica do C em RISC-V e ARM. O encaixe se prova no .bin montado.

## O que testar no .bin final
- Ctrl+C, Ctrl+Shift+Z e Win+D saem com o modificador antes da tecla, e nada fica preso ao soltar.
- Sorteio de apertar e soltar: tudo igual ao oficial, menos o relatório extra quando modificador e tecla são novos juntos.
- Tap/hold com atalho e caractere com Shift, quando o porte tiver tap/hold: usam o mesmo caminho.

## O que não fazer
- Não force o modo comum (o da BIOS) para "resolver": muda o relatório de todas as teclas.
- Não troque a ordem dos bytes do NKRO: o descritor USB teria de mudar junto.

## Endereços da MK60 2.0.9.0, para a validação completa
Esta versão já tem receita com todas as funções e a correção (`patch.py aplicar`). Os endereços ficam como molde. No arquivo completo, o `validar_mk60_2.0.9.0.py` para no fim por haver outros ganchos: ali vale a parte `combine` do `testar_arm.py`, que testa também camadas Fn, tap/hold, sticky e modificadores de verdade.

Só para o arquivo com SHA-256 `ff0b90621f6d8146be51150eb01f91369decd8eced9b61eb74306374a8de42b2`. `aperta(código, dono)` 0x08017904, `solta(código, dono)` 0x080159FC, montar 0x08017DCC, enviar 0x08019778, pôr na fila (fila, dados) 0x0801AC70, criar as filas 0x080195B8. Antes de enviar, escreva `00 02 00 00` em 0x200096EC (USB pronto). Fila NKRO 0x20000690: [entrou, saiu, vagas, tamanho, ponteiro]. Resultado esperado com 0x1106: no oficial, um relatório; no corrigido, `01 00...00 01` e depois `01 04 00...00 01`. O script pronto é `exemplos/combine/validar_mk60_2.0.9.0.py`: use-o de molde para outro firmware, trocando os endereços.
