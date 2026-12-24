// Quarta família: teclados MADLIONS / FGG (hub.fgg.com.cn), VID 373B, interface FF60 uso 61.
// Lista, desenho e mapa de fábrica lidos em 24/12/2026 no próprio hub, com um teclado simulado ligado nele. Só fatos: nenhum código nem imagem do site.
// O hub não tem o desenho do MAD Smart (107D e 107E, 5 x 6): o app mostra em grade os lugares que ele informar. Os mouses ficam de fora. O MAD 60 Pro 10BC entra, mas o hub lê nele 15 colunas para um desenho de 14: quem decide é `acertaMatriz` (fgg.js).
export const VID_FGG = 0x373b;
const M = `60a|1053 MAD60 HE|1054 MAD60 HE RGB|1055 MAD60 HE Ultra|1056 MAD60 HE Limited|105d MAD60 HE Limited
60iso|1202 MAD60 HE RGB ISO
60b|11c2 MAD60 RGB V2|10ad MAD60 Pro|1103 MAD60 Pro|1104 MAD60 Pro|1105 MAD60 Pro|110a MAD60 Pro|10bc MAD60 Pro|10ba MAD60 Light|10bb MAD60 Light|1120 MAD60 HE V2|1121 MAD60 HE V2 RGB|1122 MAD60 HE V2 Ultra|10f6 MAD Light 60 HE|112a Z60 Ultra|112b Z60 Ultra|112c Z60 Ultra
63|110b MAD63 HE
68|1057 MAD68 HE|1058 MAD68 HE RGB|1059 MAD68 HE Ultra|105a MAD68 HE Limited|105c MAD68 HE Limited|10d6 MAD68 Pro|10d7 MAD68 Pro|10ae MAD68 Pro|10bd MAD68 Pro|1108 MAD68 Pro|10b8 MAD68 Light|10b9 MAD68 Light|10a7 MAD68 R|1123 MAD68 HE V2|1124 MAD68 HE V2 RGB|1125 MAD68 HE V2 Ultra|1144 MAD Light 68 HE|1139 MAG68|1136 Z60 Ultra|1137 Z68 Ultra|1138 Z68 Ultra|10a9 FIRE68|10aa FIRE68 Pro|10ab FIRE68 Ultra|1077 FIRE68 Ultra Limited|10a3 NANO68|10c5 NANO68|10a4 NANO68 Pro|10a5 NANO68 Pro
smart|107d MAD Smart|107e MAD Smart
mix|1132 FGG MIX68 HE|1133 FGG MIX68 HE|1134 FGG MIX68 HE|1153 FGG MIX68 HE|116c FGG MIX68 HE|116d FGG MIX68 HE|116e FGG MIX68 HE|116f FGG MIX68 HE|1180 FGG MIX68 HE|1181 FGG MIX68 HE`;
// número do modo de gravação de cada um e o nome da pasta do firmware no servidor do fabricante (sem nome: ele não publica)
const B = '1202:2195:Mad60 1053:201f:Mad60 1054:2020:Mad60 11c2:2179:Mad60 1055:2021:Mad60 1056:2022:Mad60 105d:2028:Mad60 1057:2023:Mad68 1058:2024:Mad68 1059:2025:Mad68 105a:2026:Mad68 105c:2027:Mad68 10ad:2053 1103:208e 1104:208f 1105:2090 110a:2101 10bc:2063 10ba:205e 10bb:2060 10d6:2075:mad68pro 10d7:2076:mad68pro 10ae:2054:mad68pro 10bd:2064:mad68pro 1108:2091:mad68pro 10b8:2061 10b9:2062 10a7:204e:mad68r 107d:2035 107e:2036 110b:2102 1120:210b 1121:210b 1122:210b:mad60 1123:210e 1124:210f 1125:2110:mad68 10f6:2085:mad60-light 1144:212d 1139:2124 112a:2115 112b:2116 112c:2117 1136:2121 1137:2122 1138:2123 10a9:2050 10aa:2051 10ab:2052 1077:2031 10a3:204a:nano68 10c5:206a:nano68 10a4:204b 10a5:204c';
export const BOOT = new Map(B.split(' ').map((x) => { const [p, b, pasta] = x.split(':'); return [parseInt(p, 16), { pid: parseInt(b, 16), pasta }]; }));
// família do NANO68 (arbiter.js): 1047 é o único sem luz; a luz lateral só existe nos NANO68
const A = 'FIRE68:1047 1038 104e 1050 1052|FIRE68 Pro:103b 1051|FIRE68 Ultra:1061|FIRE68 Ultra V2:10c1 10eb|FIRE68 Ultra Limited:10d5|FIRE68 V2:10f2 10f3|FIRE68 Pro V2:10f4 10f5|MAD68 R:106e 10a8|MAD68 Pro R:10d3 10d4 1102 1109 1131|NANO68:1064|NANO68 Pro:106b 106d 10ff 1100 113a 110c 1143|NANO68 Plus:1101|NANO68 Ultra:11a1';
export const ARB = new Map(A.split('|').flatMap((x) => { const [nome, l] = x.split(':'); return l.split(' ').map((p) => [parseInt(p, 16), { nome, semLuz: p === '1047', lateral: nome.startsWith('NANO68') }]); }));
export const MODELOS = new Map(M.split('\n').flatMap((l) => { const [tipo, ...r] = l.split('|'); return r.map((x) => [parseInt(x, 16), { nome: x.slice(5), tipo, semLuz: /^105[37] /.test(x) }]); }));

const faixa = (l, de, ate) => Array.from({ length: ate - de + 1 }, (_, i) => [l, de + i, 1]);
const cima = (lado) => [
  [...faixa(0, 0, 12), [0, 13, 2], ...(lado ? [[0, 14, 1]] : [])],
  [[1, 0, 1.5], ...faixa(1, 1, 12), [1, 13, 1.5], ...(lado ? [[1, 14, 1]] : [])],
  [[2, 0, 1.75], ...faixa(2, 1, 11), [2, 13, 2.25], ...(lado ? [[2, 14, 1]] : [])]];
const mods = [[4, 0, 1.25], [4, 1, 1.25], [4, 2, 1.25]], setas = faixa(4, 9, 14);
// fileiras de [linha, coluna, largura, altura (1)]; linha -1 = vão. Da esquerda para a direita; larguras do padrão ANSI
export const DESENHO = {
  '60a': [...cima(), [[3, 0, 2.25], ...faixa(3, 2, 11), [3, 13, 2.75]], [...mods, [4, 6, 6.25], [4, 10, 1.25], [4, 11, 1.25], [4, 12, 1.25], [4, 13, 1.25]]],
  '60b': [...cima(), [[3, 1, 2.25], ...faixa(3, 3, 12), [3, 13, 2.75]], [...mods, [4, 6, 6.25], [4, 9, 1.25], [4, 10, 1.25], [4, 11, 1.25], [4, 12, 1.25]]],
  63: [...cima(), [[3, 0, 2], ...faixa(3, 1, 13)], [...mods, [4, 6, 6.25], ...faixa(4, 9, 13)]],
  68: [...cima(true), [[3, 0, 2.25], ...faixa(3, 2, 11), [3, 12, 1.75], [3, 13, 1], [3, 14, 1]], [...mods, [4, 6, 6.25], ...setas]],
  mix: [...cima(true).slice(0, 2), [[2, 0, 1.75], ...faixa(2, 1, 10), [2, 12, 1], [2, 13, 2.25], [2, 14, 1]], [[3, 0, 2.25], ...faixa(3, 1, 10), [3, 11, 1.75], [3, 13, 1], [3, 14, 1]], [...mods, [4, 5, 6.25], ...setas]],
};
// MAD60 HE RGB ISO (1202): não está no hub; o modelo e as duas teclas a mais (2-12, ao lado do Enter, e 3-1, ao lado do L-Shift) vêm do OpenMAD, onde um dono testou.
// Enter com as medidas do keyboard-layout-editor.com: 1,5 em cima, 1,25 embaixo, 2 de altura (o canto sai no CSS, .enter-iso).
// Não se sabe em que linha fica o Enter: quem diz é o mapa do teclado (`mapa`, em fgg.js)
export const desenhoIso = (linhaEnter = 2) => [cima()[0], [...cima()[1].slice(0, 13), [linhaEnter, 13, 1.5, 2]], [...cima()[2].slice(0, 12), [2, 12, 1]], [[3, 0, 1.25], [3, 1, 1], ...DESENHO['60a'][3].slice(1)], DESENHO['60a'][4]];
DESENHO['60iso'] = desenhoIso();
export const fabricaIso = (linhaEnter = 2) => { const lugar = new Map(DESENHO['60a'].flat().map(([l, c], k) => [`${l}-${c}`, k])); return fabricaDe('60a').map((m, k) => desenhoIso(linhaEnter).flat().filter(([l]) => l >= 0).map(([l, c]) => (l === linhaEnter && c === 13 ? m[lugar.get('2-13')] : l === 2 && c === 12 ? (k % 2 ? 1 : 0x32) : l === 3 && c === 1 ? (k % 2 ? 1 : 0x64) : m[lugar.get(`${l}-${c}`)]))); };
export const colunasDe = (tipo) => (tipo === 'smart' ? 6 : /^6[03]/.test(tipo) ? 14 : 15);

// mapa de fábrica na ordem do desenho: Windows, Windows Fn, Mac, Mac Fn. O que o hub não define nas camadas Fn fica transparente (1)
const hex = (s) => s.split(' ').map((x) => (x === '_' ? 1 : parseInt(x, 16)));
const n = (k) => Array(k).fill('_').join(' ');
const letras = (l1, l2, l3) => `29 1e 1f 20 21 22 23 24 25 26 27 2d 2e 2a ${l1}2b 14 1a 8 15 17 1c 18 c 12 13 2f 30 31 ${l2}39 4 16 7 9 a b d e f 33 34 28 ${l3}e1 1d 1b 6 19 5 11 10 36 37 38 e5 `;
const fn = (l, mac, resto) => `35 3a 3b 3c 3d 3e 3f 40 41 42 43 44 45 _ ${l ? '_ ' : ''}7820 7827 7821 7823 ${mac ? 'c2 be bd ac ae ab a8 aa a9' : n(9)} _ ${l ? '_ ' : ''}_ 7828 7822 7824 ${n(9)} ${l ? '_ ' : ''}${n(6)} 7e04 7e02 ${n(3)} 7e01 ${resto}`;
const F68 = [letras('49 ', '4c ', '4b ') + '52 4e e0 e3 e2 2c e6 5221 e4 50 51 4f', fn(1, 0, `_ _ _ 7e03 ${n(8)}`), letras('49 ', '4c ', '4b ') + '52 4e e0 e2 e3 2c e7 5223 e4 50 51 4f', fn(1, 1, n(12))];
const F60 = [letras('', '', '') + 'e0 e3 e2 2c e6 65 e4 5221', fn(0, 0, `_ 7e03 ${n(6)}`), letras('', '', '') + 'e0 e2 e3 2c e7 65 e4 5223', fn(0, 1, n(8))];
const F63 = [letras('', '', '') + '52 4c e0 e3 e2 2c e6 5221 50 51 4f', fn(0, 0, `_ _ _ 7e03 ${n(7)}`), letras('', '', '') + '52 4c e0 e2 e3 2c e7 5223 50 51 4f', fn(0, 1, n(11))];
export const fabricaDe = (tipo) => (/^60/.test(tipo) ? F60 : tipo === '63' ? F63 : F68).map(hex);
