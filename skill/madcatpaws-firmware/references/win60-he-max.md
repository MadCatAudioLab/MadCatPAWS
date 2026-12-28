# AULA WIN 60 HE MAX e WIN 68 HE MAX 1.1.1 (família antiga da Sparklink, "v1")

Outro processador (WCH, RISC-V, carga em 0x4000) e outro formato: o .bin **não tem** o cabeçalho com placa e CRC. Por isso o `patch.py` só o reconhece pela SHA-256 do arquivo inteiro. Nenhum outro modelo ou versão da família v1 tem patch: não tente adaptar trocando a soma.

**Os dois rodam o mesmo programa**, com as rotinas nos mesmos endereços. No WIN 68 mudam: o mapa de fábrica (15 colunas, 68 teclas), a tabela de canais dos sensores (0x6DC4), a curva do switch 14 (0x5DC4), o sentido das fileiras de LED, a placa (0x06021901; no WIN 60, 0x0A021902), o PID (1901 e 1902) e os nomes. **O arquivo de um não serve no outro**: o app confere a placa, e o `patch.py`, a soma. O que segue vale para os dois, e os números medidos são do WIN 60 quando não houver indicação.

## O arquivo oficial
A AULA publica um programa, `WIN60_HE_MAX_V1.1.1.exe`, com o .bin dentro. Para tirar o .bin, sem abrir o programa: `pip install git+https://github.com/mos9527/evbunpack --break-system-packages`, depois `evbunpack WIN60_HE_MAX_V1.1.1.exe pasta/`. O arquivo é `XS105_SI2825C_App_0.01_v1.1.1_20250120a.bin`, 101208 bytes; no WIN 68, o programa é o `WIN68_HE_MAX_V1.1.1.exe` e o arquivo, `fw/XS105_SI2828C_App_0.01_v1.1.1_20250120a.bin`, também com 101208 bytes (SHA-256 609a2a6f…). Confira com `patch.py identificar`.

## O que o patch faz
- Tap/hold com toque duplo, sticky keys, velocidade das teclas de mouse e cor do Caps.
- Fn momentary, one-shot e toggle (já inclusos: não há etapa 2) e correção dos defeitos de camada do firmware original.
- Troca de perfil pela tecla **na hora** (de fábrica são 3 segundos segurando). Se houver ajuste do app ainda não salvo, espera até 0,5 s o teclado salvar.
- Luz do perfil: quaisquer teclas, até 4 cores, estático, piscar ou os efeitos L8 a L16 do próprio teclado só nelas. Sem tecla escolhida, acende a que troca para o perfil.
- **SOCD sem espera.** De fábrica, ao trocar de tecla o firmware solta as duas e espera de 16 a 35 ms, sorteados. Agora a troca sai na mesma volta, nos quatro modos. O campo de atraso do SOCD deixa de ter efeito. Opção "As duas valem quando chegam ao fundo", como no MK60, desligada de início.
- **RS com margem.** De fábrica, com as duas teclas na mesma altura, as duas soltavam. Agora vale sempre a mais funda e, com as duas no fundo (3,35 mm), as duas valem.
- Alguns jogos proíbem SOCD, como o Counter-Strike 2: avise a pessoa.
- Cores ao vivo mandadas pelo computador (comando 61, para uso futuro com o OpenRGB): o firmware já aceita; ainda não há programa que use.
- **Cores ao vivo no app** (comando 62): o app mostra no desenho o que os LEDs mostram. Desde a v9, o quadro inteiro vem numa resposta só (4 pacotes), com número, hora e idade: `[número, bandeiras, brilho, hora (2 bytes), idade (255 = ainda sem cópia), RGB de cada LED, 4D]`. Quem monta a cópia é a tarefa de luz, e só enquanto o app pergunta; a leitura das teclas só a envia (cerca de 2370 instruções com o envio, contra 4 vezes 1860 na v8 e 2270 do curso ao vivo de fábrica).
- **Luz sem engasgo** (v9). A leitura das teclas tem prioridade máxima e recomeça a cada tique (1/3937 s); a luz só anda no que sobra. Quando a leitura ocupa quase o tique inteiro, os LEDs param por 50 a 90 ms. O firmware oficial tem o mesmo defeito, em outra faixa de carga; a v8, por ser mais rápida, caiu nele em cargas em que o oficial não caía. Com um quadro atrasado mais de 6 ms, o firmware cede um tique a mais, no máximo uma volta sim, outra não; na v10 isso quase não acontece, porque sobra processador. No simulador: 20 ms por quadro em toda carga, o mais longo de 24 ms. A carga real do teclado não foi medida. Prova: `junto.py`.
- **Relógio** (v9): de fábrica, se as teclas interrompessem a luz no meio da leitura da hora, o relógio saltava 4 s. Corrigido.
- **Leitura das teclas muito mais leve** (v10). Instruções por volta, com o teclado já usado: parado, 5.300 (v9: 14.000; oficial: 15.100 ou mais); com uma tecla mudando, 11.200 (v9: 20.400). O resultado de cada leitura é o mesmo da v9, byte a byte (`gemeo.py`). O que mudou:
  - Defeito das versões até a v9: os 2 bits de cima do estado da tecla (0x20007400 + tecla) ficam ligados depois do primeiro toque, e o atalho da tecla parada exigia estado 0. Depois de usada uma vez, a tecla nunca mais pegava o atalho. **Medir sempre com todas as teclas já apertadas uma vez**: com o teclado "limpo" o defeito não aparece.
  - `g_calma`: tecla parada e dentro da faixa segue por um caminho curto, com a mesma conta. Qualquer outra situação vai pelo caminho de sempre na mesma leitura, sem espera.
  - `junta()` e `acha()` refazem 0x16fda (estado de cada tecla para a varredura) e 0x16db0 (procura de um código na camada), comparadas com as de fábrica em `junta.py`.
- **Do toque ao relatório** (`resposta.py`, simulador, ciclos por instrução supostos de 1,6 a 3): ponto de 1,2 mm, tecla descendo em 3 a 8 ms: média de 0,26 a 0,41 ms; v9, 0,44 a 1,42; oficial, 0,55 a 1,11. Ponto de 0,3 mm com a tecla descendo tudo em 3 ms: 0,57 a 0,69 na v11, 0,82 a 0,94 na v10, 0,61 a 1,03 no oficial. Ponto de 0,1 mm: 0,75 a 0,87, contra 1,00 a 1,12 e 0,70 a 1,11.
- **Toque raso confirmado antes** (v11). Tecla solta: vale na terceira leitura, e não na quarta, se ela já fugiu ao menos o triplo da primeira, o que toda descida em velocidade constante ou crescente faz. Um salto que fica ou volta continua esperando quatro. Picos de 1 e 2 leituras, de qualquer forma: iguais aos da v10. **O que piorou sobre a v10:** uma rajada falsa que suba por 3 leituras seguidas agora passa, porque é igual ao começo de um toque; no oficial ela também passa, e de 40 contagens só pega com o ponto quase em zero. Prova: `fantasma2.py`. Aceitar já na segunda leitura foi testado e recusado: deixava passar picos de 2 leituras.
- **Repouso estável** (v13). De fábrica, a cada 5 s o repouso de cada tecla perde 1 contagem sem olhar a leitura, e a subida corta a sobra: ele para 7 ou 8 abaixo do real. Até a v11, isso tirava as teclas do caminho curto: com 10 s parado, de 4.300 para 18.400 instruções por volta no WIN 68 (oficial: 11.800). `g_rep` arredonda a subida e anda 1 na direção da leitura; o caminho curto aceita de 3 abaixo a 3 acima. Medido até 120 s: 4.360. Com a luz junto, as teclas usam de 26 a 55% do tempo, contra 91 a 190% na v11. Prova: `deriva.py`. **Medir sempre também com o teclado parado há mais de 40 s.** A ideia veio da v12, feita por outra ferramenta; foi refeita e medida de novo.
- **Rapid Trigger percebe antes a volta** (v14). O pico e o vale seguiam a leitura com média de 3/4 + 1/4, e só isso já atrasava; passou a 1/2 + 1/2, sem gastar espaço. RT de 0,1 mm, ruído comum, quanto a tecla anda até soltar, a 60 e 150 mm/s: v13 141 e 205 µm; v14 123 e 152; oficial 1.1.1 244 e 305; oficial 1.1.4 do WIN 68, 235 e 257. Parada por 1 s com RT de 0,01 a 0,1 mm: 0 trocas falsas até ruído 6. Sem média nenhuma ganharia mais um pouco, mas deu 3 trocas falsas com ruído 6: recusado.
- **Ponto muito raso.** No oficial 1.1.1, com o ponto em 0,1 mm ou menos, a tecla pode não soltar (o ponto de soltar vira 0). No patch ela solta. O oficial 1.1.4 baixou o piso de 0,1 para 0,05 mm e zera o curso abaixo disso: corrige em 0,08 e 0,1, mas ainda prende em 0,05 ou menos. O piso do patch segue 0,1: com 0,05 deu 2 acionamentos falsos com ruído 3.
- **Leitura mais precisa.** Com ruído comum, o erro com a tecla em movimento cai de 26 a 93 µm para 5 a 15 µm. Rapid Trigger de 0,1 mm: a volta é percebida em cerca de 125 a 157 µm, e não 212 a 252.
- **Sem toque fantasma por pico do sensor.** Um salto só vale se a leitura seguinte confirmar: 4 seguidas com a tecla solta, 2 com ela em uso, 3 num salto grande. Zona morta 0 e tudo em 0,01 mm: picos de uma leitura, de qualquer tamanho, deram 0 mudanças; no original, os de 40 contagens ou mais passam. Picos de duas leituras: 0 com a tecla segura, 4 com ela solta (original: 124 e 383). Rajada mais longa que isso é igual a um toque. A v6 não tinha esta proteção e era pior que o original nos picos pequenos: **não use a v6**.
- Tremor com a tecla parada no meio: 9 µm contra 5 com ruído comum, sem mudar o estado da tecla.
- **Rapid Trigger que ficava ligado:** com o repouso um tico abaixo do calibrado, a tecla solta continuava "no meio do RT" e o toque seguinte acionava cedo demais. Corrigido.
- **Rapid Trigger contínuo ou normal** (v8). De fábrica só há o contínuo. No normal, acima do ponto de acionamento a tecla solta e o Rapid Trigger termina: o toque seguinte só aciona no ponto. Fica no campo 8 da tecla, metade alta = 3 (2 = contínuo). O firmware original trata o 3 como tecla de curso próprio, sem RT: voltar a ele não estraga nada. A folga para soltar é a de fábrica para uma tecla comum (20 a 60 µm). Prova: `rt.py`.
- **Switch da lista** (índice 18, geral: curso em µm e coeficiente). O firmware original já aceita 4 switches por tecla (11, 1, 14 e 3 na numeração do hub; o 1 e o 3 têm a mesma curva). O patch põe no lugar do último qualquer switch da lista da família v2, um por vez. Depois de trocar, calibrar.
- **Padrão de fábrica apaga a calibração** (no original também): avise para calibrar depois.
- **Sai o conjunto de teclas Mac do firmware**, para dar espaço. Windows ou Mac passa a ser um botão no app, que troca as teclas do perfil em uso. Quem usava o lado Mac reconfigura. No hub oficial, o botão MAC deixa de fazer efeito, sem travar nada.

## Situação: EM TESTE
A v14 só passou no simulador. **A v12 travou ao ser gravada pelo hub oficial num WIN 68 HE MAX de verdade (28/12/2026); o oficial 1.1.1 entrou de novo.** A causa não está provada: o programa de gravação do teclado nunca foi lido. A diferença certa é o tamanho enviado, que o hub completa até múltiplo de 512: 105.984 na v8, que gravou, e 106.496 da v9 à v12. O hub manda apagar e não confere a resposta; se o teclado recusar, ele fica parado. Por isso `monta.py` agora recusa arquivo acima de 105.984 bytes (0x19E00). O limite dentro do firmware oficial é outro, 0x1C000. A v8 foi gravada num WIN 68 HE MAX de verdade por hanew (27/12/2026), que relatou engasgo nas luzes; não se sabe ainda por qual programa gravou. Se a v14 acaba com o engasgo no teclado, falta provar.

Os números acima são do simulador, com ruído simulado. Passou no simulador, comparado com o oficial. O MadCatPAWS grava este modelo desde a 0.9.13 (Configurações > Gravar firmware, chave MadCat ligada). Os pacotes são iguais aos que o hub oficial usou para gravar o oficial 1.1.1 num WIN 68 HE MAX de verdade (captura de 27/12/2026); **a v14 e a gravação pelo app ainda não foram provadas num teclado**: diga isso ao entregar, e que é melhor gravar antes o oficial 1.1.1. Um teclado parado no modo de gravação já foi recuperado com o `WIN60_HE_MAX_V1.1.1.exe`. O primeiro passo da gravação já apaga o começo do programa: dali em diante o teclado fica no modo de gravação até receber um arquivo completo.

Recuperação: um WIN 60 parado no modo de gravação já foi recuperado com o programa oficial, `WIN60_HE_MAX_V1.1.1.exe`. O que não se sabe é se o teclado volta ao modo de gravação sozinho quando o arquivo entra inteiro mas trava ao ligar. Diga as duas coisas.

## Refazer e testar
Em `exemplos/win60-he-max/` (clang, ld.lld, llvm-objcopy, llvm-nm, gcc):

    gcc -O3 -shared -fPIC -o cpu.so cpu.c
    export OFICIAL=/caminho/oficial.bin         # do WIN 60 ou do WIN 68: o montador e os testes reconhecem pelo arquivo
    python3 monta.py $OFICIAL saida.bin
    python3 testar.py saida.bin; python3 novos.py saida.bin; python3 luz.py saida.bin
    python3 rt.py saida.bin; python3 ram.py saida.bin
    python3 pares.py saida.bin; python3 aovivo.py saida.bin; python3 pesado.py saida.bin
    python3 leitura.py saida.bin; python3 sensor2.py saida.bin
    python3 ritmo.py saida.bin antes.bin; python3 junto.py saida.bin   # ritmo da luz, sozinha e disputando o processador com as teclas
    python3 deriva.py saida.bin                # repouso e custo com o teclado parado por 2 minutos
    python3 junta.py saida.bin                 # as duas rotinas refeitas contra as de fábrica
    python3 gemeo.py antes.bin depois.bin      # a leitura dos sensores dá a mesma memória nas duas versões
    python3 resposta.py antes.bin saida.bin    # do toque ao relatório, com a luz junto e o teclado já usado
    python3 envio.py saida.bin                 # custo de responder ao app
    python3 fantasma.py saida.bin               # toques fantasmas, atraso e erro, comparados com o original
    python3 fantasma2.py saida.bin              # picos com forma: sobe, cai, triângulo, sorteio
    python3 sensor.py saida.bin                 # tabela de precisão, comparada com o original
    python3 igual.py antes.bin depois.bin 24    # duas versões: mesmos relatórios, no mesmo ms

Do `testar.py` ao `sensor2.py`, fora o `fantasma.py`, cada teste termina com `FALHAS 0`. O comando do app é o 60 (`5C tam 60 soma [0 lê | 1 grava, índice, 4 bytes]`); índices e bits estão no começo de `patch.c`. A opção do fundo fica nas palavras 22 a 25 do perfil (índices 0x96 a 0x99), nas duas teclas do par, e não nos dados do SOCD: ali o firmware oficial deixaria o par mudo.

A tela do app contra o arquivo: `python3 ui.py saida.bin`, com o app em `npx vite --port 4179` (precisa do Playwright e do Chrome).

No WIN 68, os efeitos L20 e L21 guardam estado por LED e, com 68, avançam 24 bytes na área que o WIN 60 deixa livre (até EFEITO + 0x1A8): por isso as cores do efeito do perfil mudam de lugar (`CORES_B` e `CORES_C` em `alvo.h`).

Sobram 120 bytes no WIN 60 e 52 no WIN 68, até 0x19E00. As mensagens de depuração (`kprintf` e `puts`) não fazem mais nada, e o lugar dos textos delas e do filtro antigo virou código. RAM: nada além do que o oficial já reservava; a cópia do quadro mora no fim do buffer dos LEDs, que tem lugar para 105 (`COPIA` em `alvo.h`), e mais 8 bytes em 0x200073F8; a curva escolhida usa 130 bytes em 0x20007304, que só o SOCD e o RS de fábrica usavam.
