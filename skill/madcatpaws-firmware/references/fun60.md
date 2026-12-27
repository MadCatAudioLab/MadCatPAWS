# MonsGeek FUN60 Pro (2304) e FUN60 Ultra (2307)

Família qmk.top (chip AT32F405), diferente dos teclados Sparklink. O patch v2 foi feito e provado **só no simulador; nunca foi gravado num teclado**.

| Modelo | Firmware oficial | Conexão |
|---|---|---|
| FUN60 Pro, 2304 | 3.09 | Só cabo |
| FUN60 Ultra, 2307 | 3.06 | Cabo, Bluetooth e 2.4 GHz |

Há outros FUN60 com nome igual e firmware diferente (Pro 2305, 2464, 2600 e 2785; Ultra 2352, 2381 e 2387; Max; o comum, 2299). **Nenhum deles serve aqui, e o arquivo de um modelo nunca vai em outro.** O número do modelo aparece no app em Mais > Sobre o teclado.

## Fazer o arquivo
A pessoa envia o oficial, `.pacote` (como o qmk.top entrega, comprimido) ou `.bin`:

    python3 -B scripts/patch.py aplicar oficial.pacote saida.bin

O script descompacta, confere o SHA-256 e só grava se o resultado for idêntico ao testado. Recusou, pare: não é este modelo ou esta versão. Leva segundos e não precisa de compilador. Para refazer do código e rodar todas as provas (uns 3 minutos, precisa de `arm-none-eabi-gcc`): `python3 -B exemplos/fun60/provas/provar.py 2304 oficial.pacote`.

## O que muda
- **Fn1 e Fn2** em qualquer tecla, com momentary, one-shot e toggle; Fn + números obedece o que foi gravado; Fn própria por perfil.
- **SOCD:** última, prioridade de uma ou de outra, neutro; **RS** (a mais funda, com margem ajustável); opção de as duas valerem no fundo. O acionamento e o Rapid Trigger são os de fábrica.
- **Tap/hold avançado:** qualquer função no toque, no segurar e no toque duplo; "outra tecla conta como segurar".
- **Sticky keys** por perfil.
- Tudo vem desligado. Sem usar nada, as funções e a memória saem iguais às do oficial.
- Não há luz por perfil, nem no oficial nem no patch.

## Gravar
**O MadCatPAWS ainda não grava firmware nesta família.** Diga isso ao entregar. O bootloader do próprio firmware aceitou a imagem no simulador, mas ninguém gravou num teclado. Entrar no modo de gravação apaga os ajustes: exportar os perfis antes e guardar o oficial.

## Por dentro
- `exemplos/fun60/`: `fun60.c` junta `camadas.c` (Fn) e `avancadas.c` (SOCD, tap/hold, sticky); os endereços ficam em `alvo-MODELO.h` e os ganchos em `monta.py`. `provas/casa.py` acha num modelo o lugar de um endereço do outro.
- Opções em 0x08038000 a 0x0803FFFF, que o fabricante não usa: quatro setores de Fn própria e quatro de opções, um por perfil. O padrão de fábrica apaga.
- Comando `D7`: `0` identifica ('M' 'P' versão recursos); `1` a `4` Fn própria; `5` e `6` leem e gravam as opções. Recursos: bit 5 SOCD, 6 tap/hold, 7 sticky.
- A rotina das teclas só roda quando o curso muda, e tudo roda no laço principal.
