# O que o app MadCatPAWS espera do firmware

O app (https://madcataudiolab.github.io/MadCatPAWS/) fala por WebHID, página de uso 0xFFB0, pacotes de 64 bytes. A resposta repete os dois primeiros bytes. Se o firmware não seguir isto, o app esconde a função ou diz que o teclado não confirmou.

## Versão e funções: `05 06 0 0 0 0 1E 01`
Resposta: `05 06 V F 0 0 1E 4D`
- `V` = versão do patch. O tap/hold avançado exige 10 ou mais.
- `F` = funções presentes: 1 tap/hold, 2 sticky keys, 4 teclas de mouse, 8 luz do perfil e do Caps/Fn, 16 modos da Fn. Some os valores. **0 quer dizer "todas"** e é só do MK60. Num porte, declare apenas o que existe: o app esconde o resto (desde a 0.3.51).
- O byte seguinte a `F` traz mais funções: 1 atalho de ligar a luz, 2 SOCD e RS novos (só MK60).
- `4D` no byte 7 é a assinatura. O oficial não a envia.

## Cuidado com o `05 06`
No firmware oficial de outros teclados ele **grava a cor do Caps** e ignora índice e modo. Regras do porte:
- índice 0 e modo 0: deixar para a rotina original, a não ser que o porte tenha as cores do Caps e da Fn (o AE64 Pro tem: responde a todos os índices);
- índice 30 (0x1E), modo 1: responder a versão;
- outro índice que o porte não tenha, ou qualquer leitura: responder **sem** o `4D` e sem mudar nada.

Pelo mesmo motivo, fora do MK60 o app só faz essa pergunta depois que a pessoa marca "Este teclado usa um firmware MadCatPAWS".

## Tap/hold avançado: `06 02 linha coluna 03 dados(16)` e `06 01 linha coluna`
Dados: toque(2), segurar(2), tempo em ms(2), toque duplo(2), espera do duplo em ms(2), opções(1), **A5**(1), zeros(4). Números com o byte menor primeiro.
- Segurar 0 = repete o toque. Duplo 0 = sem duplo e sem espera. Opções, bit 0 = outra tecla apertada no meio conta como segurar.
- **Sem o A5, roda o MT de fábrica**, sem nenhuma diferença.
- O `06 02` oficial recusa códigos a partir de 0x1000: o porte aceita só quando há o A5.
- Depois de gravar, o app lê com `06 01` e compara tudo. Recusa = FF no byte 4.

## SOCD: `06 02 linha coluna 06 dados`
Dados: linha e coluna do par, código próprio(2), código do par(2), atraso(2), modo(1), **opção do fundo**(1). Com o bit 2 acima, `A6` na opção = as duas valem quando chegam ao fundo. O app grava as duas teclas e confere com `06 01`.

## Outros índices do `05 06`
Valor inválido: não grave e responda com o valor atual e o `4D`. O app compara e avisa que não foi aceito.

Sticky keys (45), mouse (44), luz e cores (0 a 43): tabela em `portar.md`. O comportamento de cada função está em `funcoes.md`.

## Gravação pelo app
- `08 01` entra no modo de gravação; `08 02 endereço(4) tamanho(2) dados(até 56)` manda blocos desde o byte 0 do arquivo; `08 03` valida; `08 04` volta. Medido no MK60. No AE64, os comandos existem no firmware, mas a sequência ainda não foi vista no teclado.
- O app recusa arquivo com placa diferente da do teclado, tamanho ou CRC32 errado, ou começo de programa que não reconhece. O tipo sai do próprio arquivo: ARM como o MK60 (até 0x28000 bytes) ou RISC-V como o AE64 Pro (até 0x40000). Outro processador ou endereço de carga exige mudar `app/src/gravador.js`.
