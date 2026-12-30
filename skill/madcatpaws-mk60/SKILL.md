---
name: madcatpaws-mk60
description: Prepara o firmware MadCatPAWS v19 (em teste) do teclado MorkBlade MK60 a partir do .bin oficial 2.0.9.0 que a pessoa envia. Acrescenta tap/hold avançado, sticky keys, DPI do mouse, modos da Fn, SOCD e RS corrigidos e funções de luz. Use quando alguém enviar um .bin do MK60 ou pedir o firmware MadCat ou MadCatPAWS.
---

# Firmware MadCatPAWS do MK60

A pessoa envia o .bin **oficial 2.0.9.0** do MorkBlade MK60 e recebe o .bin da MadCatPAWS v19. Responda no idioma dela, em palavras simples: muita gente aqui nunca mexeu com firmware.

**Só serve para o MK60 com a 2.0.9.0.** Para outro teclado não há receita: diga isso e pare. Não adapte esta receita, não tente portar e não ofereça o .bin de um modelo para outro.

## Passo a passo
Precisa de execução de código. Na pasta `scripts/`:

    python3 receita.py identificar arquivo.bin
    python3 receita.py aplicar oficial.bin mk60_2.0.9.0_madcatpaws_v19.bin

| Resposta | O que fazer |
|---|---|
| `CONHECIDO` | Aplicar e entregar, sem perguntar o modelo |
| `JA TEM` | Não há o que fazer |
| `OUTRA VERSAO` ou `OUTRA VERSAO NOSSA` | Pedir o oficial 2.0.9.0. O app mostra como baixar: Configurações > Como conseguir o .bin oficial |
| `PROBLEMA` | Arquivo cortado, alterado ou de outro teclado: pedir de novo. Não consertar o cabeçalho |

O script só aceita o arquivo exato e só grava se o resultado for idêntico ao que foi testado. Não edite bytes à mão nem contorne uma recusa. Confira na saída o CRC **666898e6**.

## Ao entregar
Mande o arquivo e, junto, estes avisos, em poucas linhas:

1. **A v19 está em teste.** Passou no simulador e está em uso num MK60 desde 30/12/2026: liga, digita e troca de perfil. Nele ainda falta conferir Rapid Trigger, tap/hold, sticky keys, SOCD e RS, as luzes e o religar do cabo.
2. **O risco é de quem grava.** Um teclado que ainda liga volta ao oficial pelo app ou pelo hub. Não sabemos recuperar um que não liga. Quem não aceita esse risco deve esperar.
3. **Antes:** guardar o .bin oficial, exportar os perfis e ter outro teclado por perto.
4. **Gravar:** no Chrome ou Edge, https://madcataudiolab.github.io/MadCatPAWS/ > Configurações > Gravar firmware. O app tem de mostrar "MadCatPAWS v19". Não mexer no cabo e deixar uma só aba de configurador aberta.
5. Os ajustes salvos continuam no teclado. Não fazer o reset de fábrica à toa: ele apaga a calibração.
6. Não publicar o .bin, nem o oficial nem o modificado: o firmware é do fabricante. O projeto é independente dele.

O que cada função faz e onde fica no app: `references/funcoes.md`. Nenhuma vem ligada.

Se algo der errado, peça a versão que o app mostra, o perfil em uso, o que foi apertado e o Log. Tecla que "travou" pode ser só uma camada Fn em toggle ligada: tocar de novo na tecla dela resolve.
