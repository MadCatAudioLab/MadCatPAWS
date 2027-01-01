# O que a v20 acrescenta ao MK60
Tudo fica no teclado; nenhum programa precisa ficar aberto. Nada novo vem ligado.

| Função | Onde fica no app | Vale para |
|---|---|---|
| Tap/hold avançado: tocar, segurar e toque duplo, com tecla, caractere, atalho, camada Fn, perfil, mídia, clique ou macro | Teclas avançadas > MT | tecla |
| Sticky keys: tocar o modificador vale para a próxima tecla | Teclas avançadas > Sticky keys | perfil |
| Modos da Fn: momentary, one-shot ou toggle on/off | Teclas > Camada Fn1 a Fn3, quadro à direita | tecla Fn |
| SOCD e RS corrigidos: a tecla certa vale sempre, o RS solta no ponto normal, e no SOCD dá para escolher que as duas valham no fundo | Teclas avançadas > SOCD e RS | par de teclas |
| Teclas de mouse com DPI e roda em velocidade constante | Teclas > Mouse | todos os perfis |
| Cores do Caps Lock e da camada Fn | Iluminação RGB > Caps Lock | perfil |
| Indicação de perfil: teclas à escolha, até 4 cores, piscar ou efeitos | Iluminação RGB > Indicação de perfil | cada perfil |
| Capturar e Salvar: padrão do EchoRGB guardado no teclado | Iluminação RGB, L21 | cada perfil |
| Atalho de ligar a luz: o que a tecla OnOff acende antes de desligar | Iluminação RGB, ao lado do teclado | teclado todo |

Defeitos do firmware oficial 2.0.9.0 corrigidos, provados no simulador:
- atalho (Combine) que escrevia só a letra;
- mudança de tecla que se perdia ao trocar de perfil em menos de meio segundo;
- camada Fn que ficava presa quando a própria tecla estava vazia nela;
- duas teclas com a mesma letra: soltar uma soltava a outra;
- TGL que ficava apertado ao ser removido pelo app;
- tecla de mídia que soltava outra que ainda estava segura;
- letra que ficava presa quando se apertava a Fn antes de soltá-la e a posição dela na Fn estava vazia;
- soltar a Fn largava todas as teclas seguradas, e não só as da Fn;
- tecla presa ou perdida depois de o computador ficar um instante sem ler o teclado.

Também mudou: a primeira tecla é enviada assim que é lida, o efeito L20 pesa menos da metade com a mesma imagem, e a indicação de perfil passa para a iluminação sem corte nem pausa no escuro.

Cuidados:
- O toque duplo atrasa o toque simples dessa tecla (100 ms por padrão, ajustável). Evite nas letras.
- SOCD é proibido em alguns jogos, como o Counter-Strike 2. O app avisa.
