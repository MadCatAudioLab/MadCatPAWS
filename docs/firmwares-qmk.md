# Firmwares oficiais do qmk.top conferidos (24/12/2026)

81 arquivos publicados pelo fabricante. Serve para saber, quando sair versão nova, o que mudar no app.

**Quando sair firmware novo de um modelo:** comparar a versão com a desta lista. Se for outra, rodar os testes de novo e atualizar a linha.
- **Macros:** não precisa mexer no app. Ele lê por [0, 4n + página], que acerta no firmware com defeito e no consertado (`macro` em `app/src/v3.js`).
- **Opções que faltam:** não precisa mexer. O app pergunta ao teclado e mostra a opção se ela passar a existir (`MARCA` em `v3.js`).
- **FUN60 (2299), camada Fn do Mac:** a proteção vale até a versão 302 (`fnEstraga` em `v3.js`). Em versão mais nova ela deixa de valer sozinha: **conferir se o defeito foi mesmo consertado**; se não foi, subir o número.

## Com o defeito dos macros: 58
O teclado grava o macro n em n x 256 e lê em n x 512.

| Modelo | Nome | Firmware |
|---|---|---|
| 2116 | TITAN68HE / TITANHUB | v304 |
| 2220 | TITAN60 / TITANHUB | v303 |
| 2227 | VK MAG75 Pro / VKMS | v303 |
| 2234 | VK MAG75 Lite / VKMS | v304 |
| 2246 | VK MAG 75 / VKMS | v303 |
| 2268 | X65HE / AttackShark | v309 |
| 2281 | AGK75 U2 / 蚂蚁电竞 | v310 |
| 2288 | AJ68-CP / Keydous | v402 |
| 2299 | FUN60 / MonsGeek | v302 |
| 2304 | FUN60 PRO / MonsGeek | v309 |
| 2305 | FUN60 PRO / MonsGeek | v305 |
| 2306 | FUN60 MAX / MonsGeek | v306 |
| 2307 | FUN60 Ultra / MonsGeek | v306 |
| 2352 | FUN60 Ultra / MonsGeek | v305 |
| 2381 | FUN60 Ultra / MonsGeek | v302 |
| 2387 | FUN60 Ultra / MonsGeek | v302 |
| 2398 | MAG75 Max / VKMS | v306 |
| 2400 | NJ80-CP V2 / Keydous | v410 |
| 2425 | AGK75 PRO / 蚂蚁电竞 | v305 |
| 2446 | Chronos 68 / Syntech | v410 |
| 2450 | GK75 / Skyloong | v307 |
| 2454 | NJ81-CP / Keydous | v413 |
| 2485 | X68 | v409 |
| 2494 | MX8.2 | v321 |
| 2626 | K5 / cherry | v319 |
| 2651 | AGK75 PRO / 蚂蚁电竞 | v302 |
| 2704 | MOD007S V3-HE UK / akko | v509 |
| 2721 | FAN / Veekos | v513 |
| 2752 | Nyf HE 82K / NyfterUG | v409 |
| 2755 | X68MAX | v504 |
| 2762 | HE68 Llte | v502 |
| 2782 | TAC75 HE / akko | v502 |
| 2811 | FUN68 / MonsGeek | v506 |
| 2816 | Storm68 / TITANHUB | v508 |
| 2831 | VK99 Gaming | v515 |
| 2839 | MOD007 V5 HE / akko | v515 |
| 2874 | M3 V5 HE / MonsGeek | v510 |
| 2876 | HTK3860UA | v516 |
| 2912 | GMK82 | v505 |
| 2917 | HTK1860UA | v511 |
| 2918 | HTK1860 | v511 |
| 2919 | HTK3860 | v512 |
| 2920 | HTK3860EU | v515 |
| 3091 | FUN68 / MonsGeek | v505 |
| 3098 | MX8.2 TMR DE / cherry | v321 |
| 3099 | Verve68 / MonsGeek | v507 |
| 3107 | K5 / cherry | v319 |
| 3113 | MOD007 V5 HE / akko | v510 |
| 3144 | 75% HE Pro | v414 |
| 3431 | Mi60 | v508 |
| 3468 | H60-Pro | v503 |
| 3474 | 75% HE Pro | v406 |
| 3513 | Core68HE | v504 |
| 3605 | HTK3860UA / Hator | v502 |
| 3606 | HTK3860 / Hator | v502 |
| 3607 | HTK3860EU / Hator | v502 |
| 3701 | MATATAKI (JIS coalowl) | v401 |
| 3708 | SK61HE | v507 |

## Sem o defeito: 18

| Modelo | Nome | Firmware |
|---|---|---|
| 2576 | NJ98CP-V3 / Keydous | v421 |
| 2800 | HTK3880UA | v518 |
| 2853 | HTK1880UA | v513 |
| 2856 | HTK1880 | v508 |
| 2857 | HTK3880 | v510 |
| 2858 | HTK3880EU | v511 |
| 2949 | M1 V5 TMR / MonsGeek | v411 |
| 3335 | X80HE | v505 |
| 3336 | NX108HE | v504 |
| 3496 | NJ98-CP V4 | v517 |
| 3627 | HTK3880UA / Hator | v501 |
| 3628 | HTK3880 / Hator | v501 |
| 3629 | HTK3880EU / Hator | v501 |
| 3795 | TOP75J | v503 |
| 3800 | 5075 V5 HE TMR / akko | v512 |
| 3813 | 5087 V5 HE TMR / akko | v507 |
| 4129 | YM75 HE | v506 |
| 4335 | YM75 HE | v501 |

## Outros casos

- **2299 (FUN60), v302:** também grava a Fn do Mac em cima dos macros 5 e 6, sem salvar a tecla.
- **2727 (GV10M-8K) e 2801 (GV8M-8K), v121:** não magnéticos; gravam e leem em n x 512, pedido comum. O macro 50 não confirma.
- **2745, 3457 e 4284:** hitbox, outro protocolo; o app não atende.
- **2268, 3431 e 3708:** não terminaram o teste no simulador; o defeito dos macros foi visto lendo o código.
- **4129 e 4335 (YM75 HE), v506 e v501:** o teste de perfis se misturou, parece efeito do simulador.
- **G84 HE (2959), v405:** firmware não publicado; não se sabe se tem o defeito.

## Tabela completa
Vazio em "Não tem" = tem tudo o que o app oferece; "?" = não visto.

| Modelo | Firmware | Macros | Não tem | Testado até o fim | Bytes | SHA-256 (começo) |
|---|---|---|---|---|---|---|
| 2116 | v304 | defeito | WASD, trava Win, Win/Mac automático | sim | 126988 | 9079511c69b75def |
| 2220 | v303 | defeito | WASD, trava Win, Win/Mac automático | sim | 124132 | 50ffa81dd6d1b8cc |
| 2227 | v303 | defeito | estabilidade, WASD, trava Win, Win/Mac automático | sim | 120792 | c84a78397cfbcff5 |
| 2234 | v304 | defeito | estabilidade, WASD, trava Win, Win/Mac automático | sim | 117532 | d46b0a3675171fb8 |
| 2246 | v303 | defeito | estabilidade, WASD, trava Win, Win/Mac automático | sim | 120784 | 9718eb09ebadf17b |
| 2268 | v309 | defeito | ? | nao | 117852 | 503940d85d865339 |
| 2281 | v310 | defeito | WASD, trava Win, Win/Mac automático | sim | 114240 | e6cc2a749ce43c6a |
| 2288 | v402 | defeito | trava Win, Win/Mac automático | sim | 140664 | 51dd1c7c2a503484 |
| 2299 | v302 | defeito | estabilidade, WASD, trava Win, Win/Mac automático | sim | 194820 | c6158b0a696b71c8 |
| 2304 | v309 | defeito | WASD, trava Win, Win/Mac automático | sim | 124668 | 237bbe74f2f718a0 |
| 2305 | v305 | defeito | WASD, trava Win, Win/Mac automático | sim | 133336 | ffc35f29786448c9 |
| 2306 | v306 | defeito | WASD, trava Win, Win/Mac automático | sim | 133352 | 8b27526e3b528c7d |
| 2307 | v306 | defeito | WASD, trava Win, Win/Mac automático | sim | 110268 | 9b5e50c59b6453c6 |
| 2352 | v305 | defeito | WASD, trava Win, Win/Mac automático | sim | 101744 | 56842a287a9b68b3 |
| 2381 | v302 | defeito | WASD, trava Win, Win/Mac automático | sim | 124664 | c3204d50a60afc7a |
| 2387 | v302 | defeito | WASD, trava Win, Win/Mac automático | sim | 133368 | 058a6a48a682eef9 |
| 2398 | v306 | defeito | trava Win, Win/Mac automático | sim | 113920 | 1a054de84141c269 |
| 2400 | v410 | defeito | trava Win, Win/Mac automático | sim | 146332 | 90649d3d01ad02b9 |
| 2425 | v305 | defeito | WASD, trava Win, Win/Mac automático | sim | 116112 | 64c668d3da0fb997 |
| 2446 | v410 | defeito | trava Win, Win/Mac automático | sim | 136868 | 3b63f18e7e782de9 |
| 2450 | v307 | defeito | trava Win, Win/Mac automático | sim | 131580 | df830a85ccb5ed8a |
| 2454 | v413 | defeito | trava Win, Win/Mac automático | sim | 156904 | 52a8fe9473779083 |
| 2485 | v409 | defeito | trava Win, Win/Mac automático | sim | 130212 | 5b60287bf6132067 |
| 2494 | v321 | defeito | trava Win | sim | 140024 | 32f7f752839c1d09 |
| 2576 | v421 | certo | trava Win, Win/Mac automático | sim | 130792 | 46dd91aa027d23ac |
| 2626 | v319 | defeito | trava Win | sim | 126808 | db034d6156318f60 |
| 2651 | v302 | defeito | WASD, trava Win, Win/Mac automático | sim | 114200 | 6a4cfb485b8b81d2 |
| 2704 | v509 | defeito | trava Win, Win/Mac automático | sim | 132380 | d0942ea4820b2900 |
| 2721 | v513 | defeito | trava Win, Win/Mac automático | sim | 140000 | 85fa353802a771d1 |
| 2727 | v121 | pedido comum | estabilidade, WASD, trava Win, Win/Mac automático | sim | 98140 | 332b295277fa37d7 |
| 2745 | v121 | fora | ? | fora | 156844 | a54d8ba7e9acf6e6 |
| 2752 | v409 | defeito | trava Win, Win/Mac automático | sim | 147960 | 97115134eca025fa |
| 2755 | v504 | defeito | trava Win, Win/Mac automático | sim | 129312 | d9044605e2b5b944 |
| 2762 | v502 | defeito | trava Win, Win/Mac automático | sim | 134424 | a4344f317a5d65ac |
| 2782 | v502 | defeito | trava Win, Win/Mac automático | sim | 133696 | 2e188151b6025aac |
| 2800 | v518 | certo | Win/Mac automático | sim | 153412 | 86edcf263864e6ca |
| 2801 | v121 | pedido comum | estabilidade, WASD, trava Win, Win/Mac automático | sim | 97192 | 7cc80ecb3b319765 |
| 2811 | v506 | defeito | trava Win, Win/Mac automático | sim | 140500 | 722798716e3dd7ae |
| 2816 | v508 | defeito | trava Win, Win/Mac automático | sim | 115904 | 06cf0ed3548fd385 |
| 2831 | v515 | defeito | trava Win, Win/Mac automático | sim | 138032 | 00b088e080b9287c |
| 2839 | v515 | defeito | trava Win, Win/Mac automático | sim | 158596 | be5bde45e988171d |
| 2853 | v513 | certo | Win/Mac automático | sim | 133424 | ad20852c7d64dee2 |
| 2856 | v508 | certo | Win/Mac automático | sim | 133408 | 23cc59d4d035f96f |
| 2857 | v510 | certo | Win/Mac automático | sim | 153424 | a729b8718b8406f5 |
| 2858 | v511 | certo | Win/Mac automático | sim | 153408 | 4a024873535ce82f |
| 2874 | v510 | defeito | trava Win, Win/Mac automático | sim | 122380 | 83c0c12743212cd3 |
| 2876 | v516 | defeito | Win/Mac automático | sim | 151916 | 43afdaeda16cba93 |
| 2912 | v505 | defeito | trava Win, Win/Mac automático | sim | 108312 | fad9769940a5c8d6 |
| 2917 | v511 | defeito | Win/Mac automático | sim | 131688 | a1f7ef2d4a077068 |
| 2918 | v511 | defeito | Win/Mac automático | sim | 131780 | a6e6ebdaf4d2ca41 |
| 2919 | v512 | defeito | Win/Mac automático | sim | 151916 | f700dc7b71907aa7 |
| 2920 | v515 | defeito | Win/Mac automático | sim | 151896 | be2f9653abef813c |
| 2949 | v411 | certo | trava Win, Win/Mac automático | sim | 155764 | 6de83e5e479e1691 |
| 3091 | v505 | defeito | trava Win, Win/Mac automático | sim | 131120 | 3e37a2c1d25881ad |
| 3098 | v321 | defeito | trava Win | sim | 140024 | 32f7f752839c1d09 |
| 3099 | v507 | defeito | trava Win, Win/Mac automático | sim | 129260 | bb26243d8e01a3cf |
| 3107 | v319 | defeito | trava Win | sim | 126808 | db034d6156318f60 |
| 3113 | v510 | defeito | trava Win, Win/Mac automático | sim | 145716 | 97934a52a825cb97 |
| 3144 | v414 | defeito | trava Win, Win/Mac automático | sim | 109884 | 011011372d061392 |
| 3335 | v505 | certo | trava Win, Win/Mac automático | sim | 112548 | dc1c732e3ab0b61c |
| 3336 | v504 | certo | trava Win, Win/Mac automático | sim | 115380 | 247d74207d954886 |
| 3431 | v508 | defeito | ? | nao | 122628 | c82689d838a4e93c |
| 3457 | v114 | fora | ? | fora | 159364 | f03ec67c66d6535f |
| 3468 | v503 | defeito | trava Win, Win/Mac automático | sim | 110168 | 5633f0e11c30452c |
| 3474 | v406 | defeito | trava Win, Win/Mac automático | sim | 109880 | 11ecc663773d2ac7 |
| 3496 | v517 | certo | trava Win, Win/Mac automático | sim | 144096 | 2a951cf5bf491f97 |
| 3513 | v504 | defeito | trava Win, Win/Mac automático | sim | 134900 | f9b8d4bfdf1cd804 |
| 3605 | v502 | defeito | Win/Mac automático | sim | 153432 | 09f387a3f352e8a7 |
| 3606 | v502 | defeito | Win/Mac automático | sim | 153432 | 5f2c2aa651b93446 |
| 3607 | v502 | defeito | Win/Mac automático | sim | 153400 | 3acd07cb0851c401 |
| 3627 | v501 | certo | Win/Mac automático | sim | 155156 | 0d9a2a6440feb8e2 |
| 3628 | v501 | certo | Win/Mac automático | sim | 155156 | ec7b277ea1b53c65 |
| 3629 | v501 | certo | Win/Mac automático | sim | 155156 | 73eafe965c8638f3 |
| 3701 | v401 | defeito | trava Win, Win/Mac automático | sim | 132788 | b0fcf511504793d3 |
| 3708 | v507 | defeito | ? | nao | 123504 | 78ad3546e6d5006c |
| 3795 | v503 | certo | trava Win, Win/Mac automático | sim | 135120 | cfaa0ad0d54758a4 |
| 3800 | v512 | certo | trava Win, Win/Mac automático | sim | 153700 | 5cc9d7257fee32da |
| 3813 | v507 | certo | trava Win, Win/Mac automático | sim | 151716 | 6245908b514dfb18 |
| 4129 | v506 | certo | trava Win, Win/Mac automático | sim | 155924 | 2cd6eab133dd340d |
| 4284 | v102 | fora | ? | fora | 161616 | 80c8797dbe26fd38 |
| 4335 | v501 | certo | trava Win, Win/Mac automático | sim | 155928 | fbdc79f6037c66d7 |
