# Etapa 2: modos da Fn e, no MK60, SOCD, RS e funções de luz (v18)

Leia só depois que a pessoa respondeu sim. Acrescenta one-shot e toggle à tecla que é só Fn, e faz a camada esperar o macro acabar ao soltar a Fn (sem isso, um Alt+0186 sai cortado). O resto é o patch da etapa 1, sem mudança.

## MK60 2.0.9.0: receita pronta

    python3 patch.py aplicar oficial.bin mk60_2.0.9.0_madcatpaws_v18.bin --fn

Entregue o arquivo com o estado que o script imprimir. Sobram 440 bytes no fim e 1488 dentro do arquivo (`patch-em-c.md`, "Faltou espaço?"). Aprovada num MK60 de verdade em 29/12/2026. Traz também a correção do reset (`reset.md`), a do SOCD e do RS, com a leitura das teclas registrando todas as mudanças de uma vez (`socd-rs.md`), e as funções de luz: Capturar e Salvar (o padrão do EchoRGB guardado no teclado, como iluminação ou indicação de perfil), indicação junto ou antes da iluminação e a escolha do atalho de ligar a luz; veja `padrao-de-luz.md`. No simulador passou em 269 testes, 157 deles só dos modos, mais 84 da luz e os do `testar_pares.py` e do `testar_reset.py`. Com uma tecla por vez, os relatórios saem iguais aos da versão anterior, no mesmo milissegundo.

## Outros firmwares: em C, e só com prova
Não há receita pronta. Se o firmware veio do `portar_arm.py`, ele usa código já compilado, sem os modos: é preciso a pasta em C (`patch-em-c.md`; em RISC-V, `exemplos/ae64-pro/`). Avise que é trabalho longo e que o arquivo da etapa 1 continua valendo se não der.

1. **Ligue `FN_MODOS`.** Em ARM, `montar_c.py <pasta> oficial.bin saida.bin --fn`; em RISC-V, `-DFN_MODOS` na compilação. O código está em `exemplos/ae64-pro/taphold.c`.
2. **`alvo.h`** precisa de `PERFIL`, `MACROS_RAM`, `VERSAO 12` e o bit 16 em `FUNCOES`, como no do MK60.
3. **Ache `MACROS_RAM`**: na tabela de comandos HID, o grupo 7 tem ler modo (1), gravar modo (2), ler ações (3) e gravar ações (4). O tratador do 1 lê uma tabela de 16 macros de 16 bytes. **Prova:** grave um macro pelos comandos 07 02 e 07 04 (o tamanho antes das ações), aperte a tecla 0xF500 no simulador e veja o bit 0 do byte 12 dele acender e apagar. Se o firmware não for assim, ajuste `macro()`.
4. **Ponha `0702` e `0704`** em `cmds` no `mapa.py`, para o teste.
5. **Não coube?** Pare e diga. Não tire função da etapa 1 para caber.
6. **Teste tudo de novo**, com a parte `fn`: em ARM, o `testar_arm.py` de sempre já a inclui. Em RISC-V, adapte a função `fn` dele. Só `RESULTADO TUDO CERTO` permite entregar.

## Como funciona
- Usa os dados do tap/hold avançado: toque `0xF11n` (uma tecla e volta) ou `0xF12n` (fica até tocar de novo).
- **Sem nada em segurar nem em toque duplo, a tecla tem um modo só:** liga ao apertar, e segurar não muda nada. É o que o quadro da aba Teclas grava.
- **Com algo em segurar, é um tap/hold que a pessoa montou:** liga ao soltar. Segurar pode ser outra Fn (`0xF10n`, sempre momentary) ou uma tecla comum. Nunca ponha isso sozinho: foi um erro da v11.
- Uma Fn por tecla. A posição da tecla fica transparente (1) na camada que ela liga: é a volta para casa. O app cuida disso.
- One-shot volta com qualquer tecla que não seja modificador, com macro, mídia, luz ou perfil; desiste em 3 s ou com outro toque.
- Trocar de perfil com a Fn travada volta para a camada principal, porque no outro perfil a tecla pode nem ser Fn.
