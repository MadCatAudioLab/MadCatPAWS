# Fazer o patch em C (ARM)

Use quando o `portar_arm.py` recusou, ou quando ele não coube no arquivo. Exemplo completo: `exemplos/mk60-2.0.9.0/`, com **todas** as funções da v10 e a correção do Combine em 4291 bytes. **Aprovado no teclado pelo dono de um MK60 em 24/12/2026.** Isso prova a lógica em C comum, não os endereços e ganchos de outro teclado.

## As peças
| Arquivo | O que é | Muda por teclado? |
|---|---|---|
| `exemplos/ae64-pro/*.c`, `exemplos/combine/combine.c` | A lógica das funções | **Não.** Diferença de firmware vira `#define` em `alvo.h` |
| `<teclado>/alvo.h` | Endereços de rotinas e de RAM, medidas, opções | Sim |
| `<teclado>/ganchos.S` | Poucas linhas que refazem a instrução trocada | Sim, os registradores |
| `<teclado>/mapa.py` | Onde encaixar, o que havia lá, espaço livre, endereços do simulador | Sim |
| `exemplos/arm/montar_c.py` | Compila, distribui, encaixa e confere | Não |
| `exemplos/arm/testar_arm.py` | A bateria de testes | Não |

## Passos
1. Copie `exemplos/mk60-2.0.9.0/` para uma pasta nova e troque os endereços, um a um, com prova na desmontagem (`passo-a-passo.md`, `mapear.md`). O `portar_arm.py oficial.bin --mapa` já dá boa parte.
2. Monte:

       cd exemplos && python3 -B arm/montar_c.py <pasta> oficial.bin saida.bin -v

   Precisa de `clang` e `ld.lld`. O montador recusa se o trecho antigo não for o esperado, se alguma instrução de fora saltar para o meio do que mudou, se dois trechos se cruzarem, se um byte fora dos ganchos mudar ou se não couber.
3. Teste, repetindo o mesmo comando até aparecer `RESULTADO`:

       cd arm && python3 -B testar_arm.py oficial.bin saida.bin saida.bin.mapa.json

   Só `RESULTADO TUDO CERTO` permite entregar. No MK60 2.0.9.0 leva uns 5 minutos em 2 núcleos.
4. Aprovado, guarde a receita com `faz_receita.py`: a próxima pessoa não precisa compilar nada.

Sem `clang`, não dá para montar daqui; o `portar_arm.py` usa o código já compilado e continua valendo.

## Faltou espaço?
Nesta ordem, medido no MK60 2.0.9.0 (4184 bytes livres):
1. **Rotinas de fábrica que o patch substitui** (`LIVRE` em `mapa.py`): pintura da Fn, aviso de perfil, miolo do mouse, comando `05 06`. Deram 718 bytes. Só entra ali o que ficou de fato sem uso; o montador confere os saltos.
2. `TABELA_COMPACTA`: as duas tabelas da memória são montadas na pilha. Cerca de 500 bytes.
3. `PRETO` numa área da RAM que ninguém escreve, em vez de 360 zeros no arquivo.
4. Um arquivo só (`tudo.c`) e `-Oz`.
5. **O padrão de fábrica desdobrado pelo compilador: 5624 bytes, o maior ganho de todos.** Duas rotinas que só rodam com o perfil vazio (mapa de teclas, 0x0800E078; curso e Rapid Trigger por perfil, 0x08014568) ocupam 5868 bytes e cabem em 244. A v18 já sai assim: `encurtar.py` e `fabrica.c`, em `exemplos/mk60-2.0.9.0/`, depois do montador com `--fn`. Livres na v18: 0x0800E4A8 a 0x0800E68E (antes dele moram o SOCD, `pares.py`, e o reset, `reset.py`, o último passo), 0x080133A4 a 0x080135E2 (as rotinas de fábrica do SOCD e do RS) e 0x08015492 a 0x0801563E (antes dele moram as funções de luz: `efeito.py`, depois do `encurtar.py`), cheios de instrução inválida; para usar, ponha em `LIVRE`. Aprovado num MK60 em 25/12/2026. Em outro firmware, procure rotinas longas só de `strh`/`str.w` em sequência, chamadas quando a marca do perfil salvo não confere, e compare a memória nos quatro perfis.

Se ainda não couber, diga à pessoa o que ficaria de fora e deixe que ela escolha.

## Armadilhas desta versão, para procurar nas outras
- **Cada `.c` procura `alvo.h` primeiro na própria pasta.** Compilado de `ae64-pro/`, pega o do AE64 e gera um arquivo com endereços de outro teclado, sem erro nenhum. Por isso o montador copia tudo para uma pasta temporária.
- **Passada prévia do MT.** Antes da varredura, a 2.0.9.0 trata "modo 3, fase 0 e hora diferente de 0" como um tap/hold de fábrica pendente. Tecla nossa parada tem de ficar com a hora zerada: `MT_HORA_ZERO`.
- **O começo da rotina não é onde a semelhança começa.** O `localizar.py` apontou o meio do laço; chamado dali, o simulador saltou para 0. Confira o `push` e quem chama.
- **Posição do sensor.** Na 2.0.9.0 a linha está nos bits 12 a 15 (`SENSOR_12`). Com a conta errada, todas as teclas parecem apertadas.
- **Animação de primeira ligada.** Com a memória vazia, as fileiras acendem uma a cada 0,5 s (`ANIMACAO`): antes disso, metade da luz sai preta no simulador.
- **Relatório NKRO.** O teste precisa ler como o computador lê, byte a byte (`le_nkro` em `simulador.py`). Olhar só se o Ctrl e o C estão no relatório aprova o defeito.
- **Firmware com defeito de fábrica.** Compare com o oficial mais a correção isolada (`REF` em `testar_arm.py`), não com o oficial puro: assim todo o resto continua tendo de ser idêntico.
- Falhou um teste? Rode o mesmo caso no **oficial** antes de mexer no patch. No primeiro porte, todas as falhas eram do simulador ou do teste. O contrário também vale: não afrouxe um teste sem mostrar por que ele estava errado.
