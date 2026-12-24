// Quarta família: teclados MADLIONS / FGG (hub.fgg.com.cn), VID 373B, interface FF60 uso 61.
// Lista, desenho e mapa de fábrica lidos em 24/12/2026 no próprio hub, com um teclado simulado ligado nele. Só fatos: nenhum código nem imagem do site.
// Fora: MAD Smart (107D e 107E, teclado de poucas teclas: o hub não informou o desenho) e os mouses. O MAD 60 Pro 10BC entra, mas o hub lê nele 15 colunas para um desenho de 14: quem decide é `acertaMatriz` (fgg.js).
export const VID_FGG = 0x373b;
const M = `60a|1053 MAD60 HE|1054 MAD60 HE RGB|1055 MAD60 HE Ultra|1056 MAD60 HE Limited|105d MAD60 HE Limited
60b|11c2 MAD60 RGB V2|10ad MAD60 Pro|1103 MAD60 Pro|1104 MAD60 Pro|1105 MAD60 Pro|110a MAD60 Pro|10bc MAD60 Pro|10ba MAD60 Light|10bb MAD60 Light|1120 MAD60 HE V2|1121 MAD60 HE V2 RGB|1122 MAD60 HE V2 Ultra|10f6 MAD Light 60 HE|112a Z60 Ultra|112b Z60 Ultra|112c Z60 Ultra
63|110b MAD63 HE
68|1057 MAD68 HE|1058 MAD68 HE RGB|1059 MAD68 HE Ultra|105a MAD68 HE Limited|105c MAD68 HE Limited|10d6 MAD68 Pro|10d7 MAD68 Pro|10ae MAD68 Pro|10bd MAD68 Pro|1108 MAD68 Pro|10b8 MAD68 Light|10b9 MAD68 Light|10a7 MAD68 R|1123 MAD68 HE V2|1124 MAD68 HE V2 RGB|1125 MAD68 HE V2 Ultra|1144 MAD Light 68 HE|1139 MAG68|1136 Z60 Ultra|1137 Z68 Ultra|1138 Z68 Ultra|10a9 FIRE68|10aa FIRE68 Pro|10ab FIRE68 Ultra|1077 FIRE68 Ultra Limited|10a3 NANO68|10c5 NANO68|10a4 NANO68 Pro|10a5 NANO68 Pro
mix|1132 FGG MIX68 HE|1133 FGG MIX68 HE|1134 FGG MIX68 HE|1153 FGG MIX68 HE|116c FGG MIX68 HE|116d FGG MIX68 HE|116e FGG MIX68 HE|116f FGG MIX68 HE|1180 FGG MIX68 HE|1181 FGG MIX68 HE`;
export const MODELOS = new Map(M.split('\n').flatMap((l) => { const [tipo, ...r] = l.split('|'); return r.map((x) => [parseInt(x, 16), { nome: x.slice(5), tipo, semLuz: /^105[37] /.test(x) }]); }));

const faixa = (l, de, ate) => Array.from({ length: ate - de + 1 }, (_, i) => [l, de + i, 1]);
const cima = (lado) => [
  [...faixa(0, 0, 12), [0, 13, 2], ...(lado ? [[0, 14, 1]] : [])],
  [[1, 0, 1.5], ...faixa(1, 1, 12), [1, 13, 1.5], ...(lado ? [[1, 14, 1]] : [])],
  [[2, 0, 1.75], ...faixa(2, 1, 11), [2, 13, 2.25], ...(lado ? [[2, 14, 1]] : [])]];
const mods = [[4, 0, 1.25], [4, 1, 1.25], [4, 2, 1.25]], setas = faixa(4, 9, 14);
// fileiras de [linha, coluna, largura], da esquerda para a direita; larguras do padrão ANSI
export const DESENHO = {
  '60a': [...cima(), [[3, 0, 2.25], ...faixa(3, 2, 11), [3, 13, 2.75]], [...mods, [4, 6, 6.25], [4, 10, 1.25], [4, 11, 1.25], [4, 12, 1.25], [4, 13, 1.25]]],
  '60b': [...cima(), [[3, 1, 2.25], ...faixa(3, 3, 12), [3, 13, 2.75]], [...mods, [4, 6, 6.25], [4, 9, 1.25], [4, 10, 1.25], [4, 11, 1.25], [4, 12, 1.25]]],
  63: [...cima(), [[3, 0, 2], ...faixa(3, 1, 13)], [...mods, [4, 6, 6.25], ...faixa(4, 9, 13)]],
  68: [...cima(true), [[3, 0, 2.25], ...faixa(3, 2, 11), [3, 12, 1.75], [3, 13, 1], [3, 14, 1]], [...mods, [4, 6, 6.25], ...setas]],
  mix: [...cima(true).slice(0, 2), [[2, 0, 1.75], ...faixa(2, 1, 10), [2, 12, 1], [2, 13, 2.25], [2, 14, 1]], [[3, 0, 2.25], ...faixa(3, 1, 10), [3, 11, 1.75], [3, 13, 1], [3, 14, 1]], [...mods, [4, 5, 6.25], ...setas]],
};
export const colunasDe = (tipo) => (/^6[03]/.test(tipo) ? 14 : 15);

// mapa de fábrica na ordem do desenho: Windows, Windows Fn, Mac, Mac Fn. O que o hub não define nas camadas Fn fica transparente (1)
const hex = (s) => s.split(' ').map((x) => (x === '_' ? 1 : parseInt(x, 16)));
const n = (k) => Array(k).fill('_').join(' ');
const letras = (l1, l2, l3) => `29 1e 1f 20 21 22 23 24 25 26 27 2d 2e 2a ${l1}2b 14 1a 8 15 17 1c 18 c 12 13 2f 30 31 ${l2}39 4 16 7 9 a b d e f 33 34 28 ${l3}e1 1d 1b 6 19 5 11 10 36 37 38 e5 `;
const fn = (l, mac, resto) => `35 3a 3b 3c 3d 3e 3f 40 41 42 43 44 45 _ ${l ? '_ ' : ''}7820 7827 7821 7823 ${mac ? 'c2 be bd ac ae ab a8 aa a9' : n(9)} _ ${l ? '_ ' : ''}_ 7828 7822 7824 ${n(9)} ${l ? '_ ' : ''}${n(6)} 7e04 7e02 ${n(3)} 7e01 ${resto}`;
const F68 = [letras('49 ', '4c ', '4b ') + '52 4e e0 e3 e2 2c e6 5221 e4 50 51 4f', fn(1, 0, `_ _ _ 7e03 ${n(8)}`), letras('49 ', '4c ', '4b ') + '52 4e e0 e2 e3 2c e7 5223 e4 50 51 4f', fn(1, 1, n(12))];
const F60 = [letras('', '', '') + 'e0 e3 e2 2c e6 65 e4 5221', fn(0, 0, `_ 7e03 ${n(6)}`), letras('', '', '') + 'e0 e2 e3 2c e7 65 e4 5223', fn(0, 1, n(8))];
const F63 = [letras('', '', '') + '52 4c e0 e3 e2 2c e6 5221 50 51 4f', fn(0, 0, `_ _ _ 7e03 ${n(7)}`), letras('', '', '') + '52 4c e0 e2 e3 2c e7 5223 50 51 4f', fn(0, 1, n(11))];
export const fabricaDe = (tipo) => (/^60/.test(tipo) ? F60 : tipo === '63' ? F63 : F68).map(hex);
