# Etapa 3: novidades da luz (v15, só MK60 2.0.9.0)

    python3 patch.py aplicar oficial.bin mk60_2.0.9.0_madcatpaws_v15.bin --luz

Entregue o arquivo com o estado que o script imprimir. Traz tudo da v14 (etapas 1 e 2) e mais:
- **Capturar e Salvar também na indicação de perfil:** dois padrões por perfil, o da iluminação, que fica rodando, e o da indicação, que toca uma vez ao entrar.
- **Brilho e Velocidade** valem para o padrão da iluminação (100 e 50 = igual ao capturado). O da indicação tem velocidade própria.
- **Misturar ou Primeiro a indicação:** a indicação toca junto da iluminação, ou sozinha com o resto apagado, e a iluminação só entra quando ela termina. Vale também para a indicação configurada à mão.

Os dois padrões do mesmo perfil dividem 8 KB. Se não couberem, o app refaz um deles em menos quadros e avisa.

## Para quem mexe no código
- `exemplos/mk60-2.0.9.0/efeito.c` (padrões e comandos `05 06` índices 46 e 47) e `indica.c` (indicação e ordem). Montar: `python3 -B efeito.py v14.bin v15.bin` (aceita também a v12). Formato no topo do `efeito.c`.
- 3646 bytes de código, nenhum byte novo de RAM. Livres: 1314 + 664 dentro do arquivo e 440 no fim.
- **Não use a flash depois de 0x08030000:** é a cópia de reserva da gravação.
- O motor de luz não redesenha o quadro a cada passada. Escurecer em cima do próprio quadro acumula e pisca; parta de `MOSTRADO`.
- Testes: `testar_arm.py` (mapa com `func` 255 e `versao` 15) e `testar_luz.py`, em `exemplos/mk60-2.0.9.0/`.
