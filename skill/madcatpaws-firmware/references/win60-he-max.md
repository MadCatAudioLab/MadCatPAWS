# AULA WIN 60 HE MAX 1.1.1 (família antiga da Sparklink, "v1")

Outro processador (WCH, RISC-V, carga em 0x4000) e outro formato: o .bin **não tem** o cabeçalho com placa e CRC. Por isso o `patch.py` só o reconhece pela SHA-256 do arquivo inteiro. Nenhum outro modelo ou versão da família v1 tem patch: não tente adaptar trocando a soma.

## O arquivo oficial
A AULA publica um programa, `WIN60_HE_MAX_V1.1.1.exe`, com o .bin dentro. Para tirar o .bin, sem abrir o programa: `pip install git+https://github.com/mos9527/evbunpack --break-system-packages`, depois `evbunpack WIN60_HE_MAX_V1.1.1.exe pasta/`. O arquivo é `XS105_SI2825C_App_0.01_v1.1.1_20250120a.bin`, 101208 bytes. Confira com `patch.py identificar`.

## O que o patch faz
- Tap/hold com toque duplo, sticky keys, velocidade das teclas de mouse e cor do Caps.
- Fn momentary, one-shot e toggle (já inclusos: não há etapa 2) e correção dos defeitos de camada do firmware original.
- Troca de perfil pela tecla **na hora** (de fábrica são 3 segundos segurando). Se houver ajuste do app ainda não salvo, espera até 0,5 s o teclado salvar.
- Luz do perfil: quaisquer teclas, até 4 cores, estático, piscar ou os efeitos L8 a L16 do próprio teclado só nelas. Sem tecla escolhida, acende a que troca para o perfil.
- **Sai o conjunto de teclas Mac do firmware**, para dar espaço. Windows ou Mac passa a ser um botão no app, que troca as teclas do perfil em uso. Quem usava o lado Mac reconfigura. No hub oficial, o botão MAC deixa de fazer efeito, sem travar nada.

## Situação: EM TESTE
Passou no simulador, comparado com o oficial; **nunca foi gravado num teclado**. O MadCatPAWS ainda não grava firmware nesta família: diga isso ao entregar e não invente um caminho. Não se sabe se há recuperação para um WIN 60 que não ligue: o primeiro passo da gravação já apaga o começo do programa.

## Refazer e testar
Em `exemplos/win60-he-max/` (clang, ld.lld, llvm-objcopy, llvm-nm, gcc):

    gcc -O3 -shared -fPIC -o cpu.so cpu.c
    export OFICIAL=/caminho/oficial.bin
    python3 monta.py $OFICIAL saida.bin
    python3 testar.py saida.bin; python3 novos.py saida.bin; python3 luz.py saida.bin; python3 pesado.py saida.bin

Cada teste termina com `FALHAS 0`. O comando do app é o 60 (`5C tam 60 soma [0 lê | 1 grava, índice, 4 bytes]`); índices e bits estão no começo de `patch.c`.
