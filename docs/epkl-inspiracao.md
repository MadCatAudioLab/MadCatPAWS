# Brainstorm: EPKL como inspiração (customização de digitação)

Status: **brainstorm** — nada implementado. Data: 2026-12-03.

## Créditos
- **EPKL — EPiKaL Portable Keyboard Layout** e **DreymaR's Big Bag of Keyboard Tricks**, de
  Øystein "DreymaR" Bech-Aase — https://github.com/DreymaR/BigBagKbdTrixPKL · https://dreymar.colemak.org
- Baseado no **PKL** original de Máté Farkas (2008). Licença do EPKL: **GPL-3**.
- Colemak: Shai Coleman. Colemak-DH: comunidade Colemak (SteveP, DreymaR e outros).
- Usamos **ideias e conceitos**; não copiamos código do EPKL (AutoHotkey/GPL). Tabelas de layout que
  usarmos serão escritas por nós e creditadas. Se um dia copiarmos arquivos do EPKL, o projeto precisa
  ficar compatível com GPL-3.

## Diferença essencial
EPKL é um **programa no PC** (intercepta teclas no Windows). Nosso site **grava configurações no firmware**
do teclado. O que gravamos funciona em qualquer PC/SO, sem programa rodando — mas só vale o que o
firmware sabe fazer. Coisas que dependem do site aberto não servem para digitação do dia a dia.

## O que o firmware oferece (pelo SDK, a confirmar no MK60)
- 4 camadas (`Fn0` principal, `Fn1`–`Fn3`), tecla transparente `△`.
- Keycode de 16 bits com **modificadores embutidos**: byte alto `0x10 | mods` (1=Ctrl 2=Shift 4=Alt 8=Win).
  Ex. do próprio SDK: `0x1807` = Win+D, `0x1329` = Ctrl+Shift+Esc. ⇒ uma tecla pode mandar `Shift+1` (`!`),
  `Ctrl+Z` etc. sem macro. Formato `0x1000 | mods<<8 | tecla` confirmado no código da aba Combine do
  site oficial; falta testar no MK60.
- Teclas avançadas: **MT** (toque = tecla A, segurar = tecla B), **TGL** (alterna), **DKS** (até 4 ações
  conforme profundidade), **MPT**, **END**, **RS**, **SOCD**, MDS, TURBO.
- 16 macros (com modos de repetição).
- 4 perfis (Fn+1…4), troca de SO Win/Mac.
- Luz: `setLightingCaps({R,G,B})` (cor do Caps Lock), base/paleta/por tecla por perfil (a confirmar),
  `setLightingDirectDrive` (luz em tempo real controlada pelo PC — só com o site aberto).

## Ideias do EPKL × viabilidade

| Ideia EPKL | Como faríamos | Viável? |
|---|---|---|
| **Layouts alternativos** (Colemak, Colemak-DH, Dvorak…) + **Remaps** | Botão aplica a permutação na camada 0. SO continua em US/QWERTY. | ✅ alto — só `setKeyCode` |
| **Ergo mods** (Angle, Wide, Sym) | Permutações extras sobre o layout | ✅ (geometria do 60% limita alguns) |
| **Extend** (Caps vira camada de navegação: setas, Home/End, PgUp/Dn, Del, Ctrl+Z/X/C/V) | Caps = `Fn1`; camada Fn1 pré-montada; atalhos via keycode com modificador | ✅ alto — carro-chefe |
| **Tap-or-Mod (ToM)**: Caps toca = Backspace/Esc, segura = Extend | **MT** com `[Backspace, Fn1]` | 🟡 testar se MT aceita tecla de camada no "segurar" |
| **Home row mods** (A/S/D/F seguram = Ctrl/Alt/Shift/Win) | MT em várias teclas | 🟡 depende do limite de teclas avançadas e do tempo do MT |
| **Multi-Extend** (Ext2 = teclado numérico, Ext3 = símbolos) | Camadas Fn2/Fn3 pré-montadas | ✅ |
| **SwiSh/FliCK** (estados extras de Shift) | Equivalente: camadas + keycodes com modificador | ✅ parcial |
| **Sticky / One-shot mod** (toca Shift, solta, próxima tecla sai maiúscula) | Feito no firmware modificado v9 (22/12/2026), por perfil: Teclas avançadas > Sticky keys. No oficial não há | ✅ com o firmware v9 |
| **Dead keys** (acentos em duas teclas) | O SO já faz (ABNT2 / US-Internacional). Podemos montar uma camada de acentos que manda as sequências por macro | 🟡 limitado a 16 macros |
| **Compose** (digita `e'` + Compose ⇒ `é`, depois do fato) | Precisa de programa no PC que leia e apague texto | ❌ no firmware |
| **Repeat key** (repete a última tecla) | Firmware não guarda "última tecla" | ❌ |
| **PowerStrings** (tecla digita um texto: assinatura, e-mail) | Macros (16, tamanho limitado) | ✅ pequeno |
| **Suspender para jogos** | Perfil 1 = digitação (Colemak/Extend), Perfil 2 = jogo (QWERTY puro); Fn+1/Fn+2 | ✅ |
| **Help image** (imagem do layout na tela) | Mostrar/exportar PNG de cada camada no site, para imprimir | ✅ (no site) |
| **LayStack / overrides / arquivos .ini** | Exportar/importar o layout como JSON; "receitas" combináveis (layout + Extend + mods) | ✅ (no site) |

## Iluminação ("bobagens" úteis)
- Cor do **Caps Lock aceso** — `setLightingCaps`. ✅ se o MK60 suportar.
- **Cor por perfil** — cada perfil com sua cor; ao trocar (Fn+1…4) a cor já mostra onde você está. ✅ se a luz
  for salva por perfil (testar).
- Cor ao segurar camada (Extend aceso em outra cor) — firmware não expõe; com o site aberto daria via
  DirectDrive, mas não serve para uso diário. ❌/🟡

## Proposta de ordem (quando sair do brainstorm)
1. Testes rápidos no MK60 (lista em `CLAUDE.md`): Combine, MT com `Fn1` no segurar, limite de MT,
   `setLightingCaps`, luz por perfil.
2. Tela **"Layouts"**: presets Colemak / Colemak-DH / Dvorak + visualização + exportar PNG.
3. Preset **Extend** (Caps ⇒ Fn1 navegação), com variante ToM se o MT permitir.
4. Camadas Numpad/Símbolos, perfil "jogo".
5. Cor do Caps e cor por perfil.
