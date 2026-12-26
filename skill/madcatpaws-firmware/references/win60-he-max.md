# AULA WIN 60 HE MAX 1.1.1 (família antiga da Sparklink, "v1")

Outro processador (WCH, RISC-V, carga em 0x4000) e outro formato: o .bin **não tem** o cabeçalho com placa e CRC. Por isso o `patch.py` só o reconhece pela SHA-256 do arquivo inteiro. Nenhum outro modelo ou versão da família v1 tem patch: não tente adaptar trocando a soma.

## O arquivo oficial
A AULA publica um programa, `WIN60_HE_MAX_V1.1.1.exe`, com o .bin dentro. Para tirar o .bin, sem abrir o programa: `pip install git+https://github.com/mos9527/evbunpack --break-system-packages`, depois `evbunpack WIN60_HE_MAX_V1.1.1.exe pasta/`. O arquivo é `XS105_SI2825C_App_0.01_v1.1.1_20250120a.bin`, 101208 bytes. Confira com `patch.py identificar`.

## O que o patch faz
- Tap/hold com toque duplo, sticky keys, velocidade das teclas de mouse e cor do Caps.
- Fn momentary, one-shot e toggle (já inclusos: não há etapa 2) e correção dos defeitos de camada do firmware original.
- Troca de perfil pela tecla **na hora** (de fábrica são 3 segundos segurando). Se houver ajuste do app ainda não salvo, espera até 0,5 s o teclado salvar.
- Luz do perfil: quaisquer teclas, até 4 cores, estático, piscar ou os efeitos L8 a L16 do próprio teclado só nelas. Sem tecla escolhida, acende a que troca para o perfil.
- **SOCD sem espera.** De fábrica, ao trocar de tecla o firmware solta as duas e espera de 16 a 35 ms, sorteados. Agora a troca sai na mesma volta, nos quatro modos. O campo de atraso do SOCD deixa de ter efeito. Opção "As duas valem quando chegam ao fundo", como no MK60, desligada de início.
- **RS com margem.** De fábrica, com as duas teclas na mesma altura, as duas soltavam. Agora vale sempre a mais funda e, com as duas no fundo (3,35 mm), as duas valem.
- Alguns jogos proíbem SOCD, como o Counter-Strike 2: avise a pessoa.
- Cores ao vivo mandadas pelo computador (comando 61, para uso futuro com o OpenRGB): o firmware já aceita; ainda não há programa que use.
- **Cores ao vivo no app** (comando 62): o app mostra no desenho o que os LEDs mostram.
- **Leitura das teclas mais rápida.** Ao apertar uma tecla, a volta do firmware custa 9587 instruções; no original, 13638. Com três seguras, 11976 contra 13992. Parado, igual (3135 contra 3085).
- **Leitura mais precisa.** O filtro acompanha o ruído medido e há reta entre os pontos da curva. Erro médio com a tecla em movimento: de 69 a 93 µm para 7 a 33 µm. Com Rapid Trigger de 0,1 mm, a volta é percebida em torno de 150 a 180 µm, e não 220 a 247. O tremor com a tecla parada no meio sobe um pouco (de 5 a 10 para 9 a 17 µm), sem acionamento falso.
- **Rapid Trigger que ficava ligado:** com o repouso um tico abaixo do calibrado, a tecla solta continuava "no meio do RT" e o toque seguinte acionava cedo demais. Corrigido.
- **Switch da lista** (índice 18, geral: curso em µm e coeficiente). O firmware original já aceita 4 switches por tecla (11, 1, 14 e 3 na numeração do hub; o 1 e o 3 têm a mesma curva). O patch põe no lugar do último qualquer switch da lista da família v2, um por vez. Depois de trocar, calibrar.
- **Padrão de fábrica apaga a calibração** (no original também): avise para calibrar depois.
- **Sai o conjunto de teclas Mac do firmware**, para dar espaço. Windows ou Mac passa a ser um botão no app, que troca as teclas do perfil em uso. Quem usava o lado Mac reconfigura. No hub oficial, o botão MAC deixa de fazer efeito, sem travar nada.

## Situação: EM TESTE
Os números acima são do simulador, com ruído simulado. Passou no simulador, comparado com o oficial; **nunca foi gravado num teclado**. O MadCatPAWS ainda não grava firmware nesta família: diga isso ao entregar e não invente um caminho. O primeiro passo da gravação já apaga o começo do programa: dali em diante o teclado fica no modo de gravação até receber um arquivo completo.

Recuperação: um WIN 60 parado no modo de gravação já foi recuperado com o programa oficial, `WIN60_HE_MAX_V1.1.1.exe`. O que não se sabe é se o teclado volta ao modo de gravação sozinho quando o arquivo entra inteiro mas trava ao ligar. Diga as duas coisas.

## Refazer e testar
Em `exemplos/win60-he-max/` (clang, ld.lld, llvm-objcopy, llvm-nm, gcc):

    gcc -O3 -shared -fPIC -o cpu.so cpu.c
    export OFICIAL=/caminho/oficial.bin
    python3 monta.py $OFICIAL saida.bin
    python3 testar.py saida.bin; python3 novos.py saida.bin; python3 luz.py saida.bin
    python3 pares.py saida.bin; python3 aovivo.py saida.bin; python3 pesado.py saida.bin
    python3 leitura.py saida.bin; python3 sensor2.py saida.bin
    python3 sensor.py saida.bin                 # tabela de precisão, comparada com o original
    python3 igual.py antes.bin depois.bin 24    # duas versões: mesmos relatórios, no mesmo ms

Do `testar.py` ao `sensor2.py`, cada teste termina com `FALHAS 0`. O comando do app é o 60 (`5C tam 60 soma [0 lê | 1 grava, índice, 4 bytes]`); índices e bits estão no começo de `patch.c`. A opção do fundo fica nas palavras 22 a 25 do perfil (índices 0x96 a 0x99), nas duas teclas do par, e não nos dados do SOCD: ali o firmware oficial deixaria o par mudo.

Sobram 1144 bytes. RAM: nada além do que o oficial já reservava; a curva escolhida usa 130 bytes em 0x20007304, que só o SOCD e o RS de fábrica usavam.
