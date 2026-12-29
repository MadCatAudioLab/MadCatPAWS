# O reset que prendia a camada Fn (MK60 2.0.9.0, v18)
Aprovado num MK60 de verdade em 29/12/2026. Vem no arquivo da etapa 2.

## O defeito, para explicar à pessoa
O padrão de fábrica troca o mapa das teclas, mas o firmware oficial esquece de soltar o que está ativo. Quem põe a Fn em outra tecla (por exemplo, no Caps) e reseta com ela segurada fica preso na camada: a tecla voltou a ser Caps e ninguém mais solta a Fn. A luz também para de obedecer. Só trocar de perfil ou tirar o cabo resolvia. Uma tecla comum segurada na hora também ficava "apertada".

## A causa, no código
A rotina do reset (0x0800E868, chamada pelo comando `02 01` e pela tecla F200) apaga, recarrega e salva. Não zera as camadas (0x200046EE) nem as teclas ativas.

## A correção
`reset.py`, 56 bytes em 0x0800E470, no fim da rotina. Chama as três funções que o próprio fabricante usa na troca de perfil (0x080275F0): esvazia os relatórios na fila (0x080156F8), manda ao computador tudo solto (0x0801572C) e limpa as teclas ativas (0x08015798). Depois zera as camadas e o bit 0x20 de 0x200096EC. Nenhuma RAM nova.

    python3 -B reset.py v17.bin v18.bin
    python3 -B testar_reset.py oficial.bin v18.bin
    python3 -B testar_luz.py v18.bin
    cd ../arm && python3 -B testar_arm.py oficial.bin v18.bin v18.bin.mapa.json

O `testar_reset.py` tem de **falhar** com a v17 no lugar.

## Em outro teclado
Não conferido. Prove no simulador: Fn em outra tecla, segure, resete, solte e digite. Se as teclas saírem trocadas, procure o trecho que a troca de perfil usa para soltar tudo e chame-o no fim do reset.
