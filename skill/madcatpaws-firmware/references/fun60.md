# MonsGeek FUN60 Pro (2304) e FUN60 Ultra (2307)

Família qmk.top (chip AT32F405), diferente dos teclados Sparklink. O patch v3 foi feito e provado **só no simulador; nunca foi gravado num teclado**.

| Modelo | Firmware oficial | Conexão |
|---|---|---|
| FUN60 Pro, 2304 | 3.09 | Só cabo |
| FUN60 Ultra, 2307 | 3.06 | Cabo, Bluetooth e 2.4 GHz |

Há outros FUN60 com nome igual e firmware diferente (Pro 2305, 2464, 2600 e 2785; Ultra 2352, 2381 e 2387; Max; o comum, 2299). **Nenhum deles serve aqui, e o arquivo de um modelo nunca vai em outro.** O número do modelo aparece no app em Mais > Sobre o teclado.

## Fazer o arquivo
A pessoa envia o oficial, `.pacote` (como o qmk.top entrega, comprimido) ou `.bin`:

    python3 -B scripts/patch.py aplicar oficial.pacote saida.bin

O script descompacta, confere o SHA-256 e só grava se o resultado for idêntico ao testado. Recusou, pare: não é este modelo ou esta versão. Leva segundos e não precisa de compilador. Para refazer do código e rodar todas as provas (uns 4 minutos, precisa de `arm-none-eabi-gcc`): `python3 -B exemplos/fun60/provas/provar.py 2304 oficial.pacote`.

## O que muda
- **Fn1 e Fn2** em qualquer tecla, com momentary, one-shot e toggle; Fn + números obedece o que foi gravado; Fn própria por perfil.
- **SOCD:** última, prioridade de uma ou de outra, neutro; **RS** (a mais funda, com margem ajustável); opção de as duas valerem no fundo. O acionamento e o Rapid Trigger são os de fábrica.
- **Tap/hold avançado:** qualquer função no toque, no segurar e no toque duplo; "outra tecla conta como segurar".
- **Sticky keys** por perfil.
- **Não tem** escolha de cor do Caps Lock nem das camadas Fn, que são do MK60: aqui o Caps continua com o sinal de fábrica. Não prometa.
- Tudo vem desligado. Sem usar nada, as funções e a memória saem iguais às do oficial.
- **Luz própria por perfil** (v3): cada perfil pode ter efeito, cor, brilho e Cor por tecla só dele; sem ligar, a luz é a comum, como de fábrica.
- **Aviso de troca** (v3): as teclas escolhidas piscam ou acendem ao trocar de perfil e, no Ultra, também de conexão (Bluetooth 1 a 3, 2.4 GHz e cabo). Cor, vezes, tempos e teclas por item.
- **O app mostra no desenho** as cores que o teclado está acendendo (v3).
- **Primeira partida em teste** (v3): até o firmware provar que funciona (1 segundo ligado e um comando do app, ou 2 minutos), ligar de novo o teclado volta ao modo de gravação. Se travar, basta tirar e pôr o cabo e gravar o oficial.
- **Não use os arquivos v1 e v2.** Em Cor por tecla, eles fazem o firmware de fábrica desenhar no lugar errado: no Ultra uma tecla fica apagada, e no Pro (v2) ele escreve fora da memória da luz. A v3 corrige.

## Gravar
**FUN60 Pro (2304): no app, MadCatPAWS 0.9.19 ou mais novo, em Mais > Firmware.** Diga, ao entregar, que isso **nunca foi feito num teclado de verdade**: só o bootloader do próprio firmware, no simulador, recebeu a gravação inteira do app. Oriente nesta ordem:
1. Exportar os perfis: a gravação apaga os ajustes (a calibração fica).
2. Guardar o oficial 3.09 e **gravar primeiro o oficial**, para provar a gravação. Só depois o MadCatPAWS.
3. Ter outro teclado por perto, não tirar o cabo e não fechar a página até o app dizer "Pronto". Tirar o cabo logo depois de gravar a v3, antes de o app confirmar, faz o teclado apagar o firmware e pedir outro.
4. Falhou: o teclado continua no modo de gravação. Tirar e pôr o cabo, esperar uns segundos e tentar de novo; se fechou a página, conectar outra vez e o app abre a tela de recuperação. Nesse modo o teclado não diz qual modelo é: conferir que é o Pro.

**FUN60 Ultra (2307): o app não grava.** O bootloader aceitou a imagem no simulador, e só.

## Por dentro
- `exemplos/fun60/`: `fun60.c` junta `camadas.c` (Fn) e `avancadas.c` (SOCD, tap/hold, sticky) e `luz.c` (luz, aviso, primeira partida); os endereços ficam em `alvo-MODELO.h` e os ganchos em `monta.py`. `provas/casa.py` acha num modelo o lugar de um endereço do outro.
- Opções em 0x08038000 a 0x0803FFFF, que o fabricante não usa: quatro setores de Fn própria e quatro de opções, um por perfil, um da luz e, no último, o lacre da primeira partida. O padrão de fábrica apaga.
- Comando `D7`: `0` identifica ('M' 'P' versão recursos); `1` a `4` Fn própria; `5` e `6` leem e gravam as opções; `7` lê as cores que vão para os LEDs; `8` luz própria; `9`, `10` e `11` leem, gravam e tocam um aviso. Recursos: bit 5 SOCD, 6 tap/hold, 7 sticky; no byte 15, bit 0 luz por perfil, 1 aviso, 2 cores ao vivo, 3 primeira partida em teste.
- **O oficial lê um byte fora de uma tabela dele** (Pro 0x0801F22F, Ultra 0x0801B38E) e conta com memória vazia: o código do patch começa depois. `monta.py` confere.
- Cor por tecla: só as imagens 0 a 4. Da 5 em diante o firmware oficial trava.
- Com a caixa 0x08004800 armada, o bootloader apaga o firmware já ao ligar.
- A rotina das teclas só roda quando o curso muda, e tudo roda no laço principal.
