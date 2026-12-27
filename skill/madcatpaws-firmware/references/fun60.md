# MonsGeek FUN60 Pro (2304) e FUN60 Ultra (2307)

Família qmk.top (chip AT32F405), diferente dos teclados Sparklink. O patch v5 foi feito e provado **só no simulador; nunca foi gravado num teclado**.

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
- **Fn1, Fn2 e Fn3**, só de cada perfil, em qualquer tecla, com momentary, one-shot e toggle. A tecla Fn que já vem no teclado é a Fn1, que nasce com as funções de fábrica; a Fn2 e a Fn3 nascem vazias, e a pessoa põe a tecla delas onde quiser. Fn + números obedece o que foi gravado. Fn + R-Alt, que de fábrica trocava entre duas camadas iguais, fica livre.
- **SOCD:** última, prioridade de uma ou de outra, neutro; **RS** (a mais funda, com margem ajustável); opção de as duas valerem no fundo. O acionamento e o Rapid Trigger são os de fábrica.
- **Tap/hold avançado:** qualquer função no toque, no segurar e no toque duplo; "outra tecla conta como segurar".
- **Sticky keys** por perfil.
- **Cor do Caps Lock** ligado, por perfil (v4). Sem escolher, continua o branco de fábrica. No Ultra, o firmware recebe o estado do Caps também pelo rádio, mas isso não foi provado com rádio de verdade.
- **Teclas de mouse em velocidade constante** (v5), como no MK60: segurar desliza o cursor ou rola, com DPI de 50 a 4000 e roda de 1 a 60 passos por segundo, em Teclas > Mouse, para todos os perfis. Já vem em 800 e 15. De fábrica, cada toque andava 5 pontos e parava. Cliques, Voltar e Avançar são os de fábrica. No Bluetooth e no 2.4 GHz, o que espera o rádio vai junto no envio seguinte; não foi provado com rádio de verdade.
- **Tecla vazia numa camada Fn = a da camada anterior** (v5), como o △ do MK60: Fn3 → Fn2 → Fn1 → principal. Por isso, Fn2 e Fn3 vazias repetem a Fn1. Para a tecla não fazer nada na camada, use a função em branco (`0a 0b`), em Teclas > Especial.
- **Windows e Mac.** No Pro não há chave: de fábrica, segurar Fn + O por uns 3 segundos troca o sistema; na v5, os botões WIN e MAC do app também trocam, e o atalho (`0a 05 03`) pode ir para qualquer tecla ou camada, em Teclas > Controle. No Ultra é uma chave física, o firmware dela desfaz qualquer outra troca, e o app só mostra a posição.
- **Não tem** cor das camadas Fn, que é do MK60. Não prometa.
- Tudo vem desligado. Sem usar nada, as funções saem iguais às do oficial, fora Fn + R-Alt.
- **Predefinições no app** (0.9.22): QWERTY e Colemak-DH, com Caps no toque e Fn1 no segurar, e a Fn2 na tecla Fn. Nada é carregado sozinho: só ao clicar em Carregar, no perfil em uso. No Ultra, Bluetooth, 2.4 GHz, cabo e bateria passam para a Fn2, nas mesmas teclas.
- **Luz própria por perfil** (v3): cada perfil tem efeito, cor, brilho e Cor por tecla só dele. O firmware nasce com uma luz comum; o MadCatPAWS 0.9.25 ou mais novo separa a dos quatro perfis sozinho, ao conectar.
- **Aviso de troca** (v3): as teclas escolhidas piscam ou acendem ao trocar de perfil e, no Ultra, também de conexão (Bluetooth 1 a 3, 2.4 GHz e cabo). Cor, vezes, tempos e teclas por item.
- **O app mostra no desenho** as cores que o teclado está acendendo (v3).
- **Primeira partida em teste** (v3): até o firmware provar que funciona (1 segundo ligado e um comando do app, ou 2 minutos), ligar de novo o teclado volta ao modo de gravação. Se travar, basta tirar e pôr o cabo e gravar o oficial.
- **O atual é o v5.** A v4 funciona no app, sem o ajuste do mouse, mas o app só grava a v5 e o oficial.
- **Não use os arquivos v1, v2 e v3.** Os códigos das camadas mudaram na v4, e o app não reconhece os anteriores. Em Cor por tecla, eles fazem o firmware de fábrica desenhar no lugar errado: no Ultra uma tecla fica apagada, e no Pro (v2) ele escreve fora da memória da luz. A v3 corrige.

## Gravar
**FUN60 Pro (2304): no app, MadCatPAWS 0.9.23 ou mais novo, em Mais > Firmware (com o nosso firmware já gravado, em Configurações).** Diga, ao entregar, que isso **nunca foi feito num teclado de verdade**: só o bootloader do próprio firmware, no simulador, recebeu a gravação inteira do app. Oriente nesta ordem:
1. Exportar os perfis: a gravação apaga os ajustes (a calibração fica).
2. Guardar o oficial 3.09 e **gravar primeiro o oficial**, para provar a gravação. Só depois o MadCatPAWS.
3. Ter outro teclado por perto, não tirar o cabo e não fechar a página até o app dizer "Pronto". Tirar o cabo logo depois de gravar a v5, antes de o app confirmar, faz o teclado apagar o firmware e pedir outro.
4. Falhou: o teclado continua no modo de gravação. Tirar e pôr o cabo, esperar uns segundos e tentar de novo; se fechou a página, conectar outra vez e o app abre a tela de recuperação. Nesse modo o teclado não diz qual modelo é: conferir que é o Pro.

**FUN60 Ultra (2307): o app não grava.** O bootloader aceitou a imagem no simulador, e só.

## Por dentro
- `exemplos/fun60/`: `fun60.c` junta `camadas.c` (Fn) e `avancadas.c` (SOCD, tap/hold, sticky) , `luz.c` (luz, aviso, primeira partida) e `rato.c` (mouse); os endereços ficam em `alvo-MODELO.h` e os ganchos em `monta.py`. `provas/casa.py` acha num modelo o lugar de um endereço do outro.
- Opções em 0x08038000 a 0x0803FFFF, que o fabricante não usa: quatro setores com a Fn1 e a Fn2 e quatro de opções, um por perfil, um da luz e do Caps, quatro da Fn3 e, no último, o lacre da primeira partida. O padrão de fábrica apaga.
- Comando `D7`: `0` identifica ('M' 'P' versão recursos); `1`, `2` e `4` gravam e leem uma camada (0 Fn1 e 1 Fn2 do Windows, 2 e 3 do Mac, 4 e 5 a Fn3 do Windows e do Mac); `3` volta uma ao padrão; `5` e `6` leem e gravam as opções; `7` lê as cores que vão para os LEDs; `8` luz própria; `9`, `10` e `11` leem, gravam e tocam um aviso; `12` e `13` leem e gravam a cor do Caps; `14` e `15`, o DPI (2 bytes) e a roda; `16 0` e `16 1`, só no Pro, passam para Windows e Mac. Recursos: bit 5 SOCD, 6 tap/hold, 7 sticky; no byte 15, bit 0 luz por perfil, 1 aviso, 2 cores ao vivo, 3 primeira partida em teste, 4 cor do Caps, 5 mouse.
- Liga e desliga a luz: `0a 09`. A `0d 00`, que tem o mesmo nome em outros qmk.top, não faz nada nestes dois.
- Códigos das teclas: `0a 01 L M`, com L = 0 Fn1, 1 Fn2, 2 Fn3 e M = 0 momentary, 1 one-shot, 2 toggle. Os comandos `10` e `90` do site oficial passam a valer para a Fn1 e a Fn2 do perfil em uso.
- Perfil sem nada gravado usa o mapa de fábrica direto do programa: `monta.py` só tira dele o Fn + R-Alt.
- **O oficial lê um byte fora de uma tabela dele** (Pro 0x0801F22F, Ultra 0x0801B38E) e conta com memória vazia: o código do patch começa depois. `monta.py` confere.
- Cor por tecla: só as imagens 0 a 4. Da 5 em diante o firmware oficial trava.
- Com a caixa 0x08004800 armada, o bootloader apaga o firmware já ao ligar.
- A rotina das teclas só roda quando o curso muda, e tudo roda no laço principal.
