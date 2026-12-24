// Quinta família: teclados AULA magnéticos (hub.aulacn.com). Modelos, desenhos e número de cada tecla, lidos em 24/12/2026 no próprio hub com teclados simulados ligados nele.
// Só fatos: nenhum código nem imagem do site. Fora: mouses, receptores sem fio, fones e os mecânicos (pedido do Victor).
// Desenho em texto, uma fileira por linha: "número", "número*largura", "número|altura", "_vão" e "a-b" (sequência).
export const LINHAS_AULA = 6, COLUNAS_AULA = 24;
export function desenhar(txt) {
  const pos = {}, desenho = txt.trim().split('\n').map((l, y) => {
    let c = 0;
    return l.trim().split(/\s+/).flatMap((x) => {
      if (x[0] === '_') return [[-1, 0, +x.slice(1)]];
      const faixa = x.match(/^(\d+)-(\d+)$/), ns = faixa ? Array.from({ length: faixa[2] - faixa[1] + 1 }, (_, i) => +faixa[1] + i) : [parseInt(x)];
      const w = +(x.match(/\*([\d.]+)/)?.[1] ?? 1), alt = +(x.match(/\|(\d)/)?.[1] ?? 1);
      return ns.map((n) => { pos[y * COLUNAS_AULA + c] = n; return [y, c++, w, alt]; });
    });
  });
  return { desenho, pos };
}
const mod = '67*1.25 68*1.25 69*1.25 70*6.25', L2 = '28*1.5 29-40 41*1.5', L3 = '42*1.75 43-53 54*2.25', SHIFT = '55*2.25 56-65';
const F75 = (ralt, rctrl) => `0 _1 1-4 _.67 5-8 _.67 9-12\n16-28 92*2 _.15 106\n32*1.5 33-44 60*1.5 _.15 105\n48*1.75 49-59 76*2.25 _.15 108\n64*2.25 65-75*1 90 107\n80*1.25 81*1.25 82*1.25 83*6.25 ${ralt}*1.25 ${rctrl}*1.25 _.4 88 89 91`.replace('65-75*1 90', '65-74 75*1.75 _.15 90');
export const DESENHOS = {
  h68: `1 15-26 27*2 98\n${L2} 99\n${L3} 102\n${SHIFT} 66*1.75 74 103\n${mod} 71 72 73 76 75 77`,
  h84: `1-13 95 98 99\n14-26 27*2 100\n${L2} 101\n${L3} 102\n${SHIFT} 66*1.75 74 103\n${mod} 71 72 73 76 75 77`,
  h87: `1 _1 2-5 _.5 6-9 _.5 10-13 _.25 95 96 97\n14-26 27*2 _.25 98 100 102\n${L2} _.25 99 101 103\n${L3}\n${SHIFT} 66*2.75 _1.25 74\n${mod} 71*1.25 72*1.25 104*1.25 73*1.25 _.25 76 75 77`,
  h99: `1 _1 2-5 _.5 6-9 _.5 10-13 99 95 96 100 101\n14-26 27*2 98 78-81\n${L2} 102 92-94 82|2\n${L3} 103 89-91\n${SHIFT} 66*1.75 74 _1 86-88 83|2\n${mod} 72*1.5 73*1.5 76 75 77 85*2 84`,
  h108: `1 _1 2-5 _.5 6-9 _.5 10-13 _.25 95 96 97 _.25 3584 2304 2816 2560\n14-26 27*2 _.25 98 100 102 _.25 78-81\n${L2} _.25 99 101 103 _.25 92-94 82|2\n${L3} _3.5 89-91\n${SHIFT} 66*2.75 _1.25 74 _1.25 86-88 83|2\n${mod} 71*1.25 72*1.25 104*1.25 73*1.25 _.25 76 75 77 _.25 85*2 84`,
  m60: '0 17-28 92*2\n32*1.5 33-44 60*1.5\n48*1.75 49-59 76*2.25\n64*2.25 65-74 75*2.75\n80*1.25 81*1.25 82*1.25 83*6.25 84*1.25 86*1.25 87*1.25 85*1.25',
  m68: '0 17-28 92*2 103\n32*1.5 33-44 60*1.5 106\n48*1.75 49-59 76*2.25 105\n64*2.25 65-74 75*1.75 90 108\n80*1.25 81*1.25 82*1.25 83*6.25 84 85 87 88 89 91',
  w60: '22-34 36*2\n44*1.5 45-56 58*1.5\n66*1.75 68-78 80*2.25\n88*2.25 90-99 100*2.75\n110*1.25 111*1.25 112*1.25 116*6.25 119*1.25 120*1.25 121*1.25 122*1.25',
  w68: '22-34 36*2 38\n44*1.5 45-56 58*1.5 60\n66*1.75 68-78 80*2.25 82\n88*2.25 90-99 101*1.75 103 104\n110*1.25 111*1.25 112*1.25 116*6.25 119 121 122 124 125 126',
  se60: '0-12 13*2\n14*1.5 15-26 27*1.5\n28*1.75 29-39 41*2.25\n42*2.25 44-53 55*2.75\n56*1.25 57*1.25 58*1.25 62*6.25 66*1.25 67*1.25 68*1.25 69*1.25',
  f75: F75(85, 87), f75b: F75(87, 85),
};
// HERO: o teclado diz qual é por um número de 48 bits; o nome no USB é o segundo recurso. Todos usam 372E:103E (10B0 = o HERO 68 sem fio, no cabo)
const H = { 0x03: ['HERO 68 HE', 'h68'], 0x1a: ['HERO 68 HE NEO', 'h68'], 0x28: ['HERO 68 HE JIS', 'h68'], 0x14: ['HERO 68 Air', 'h68'], 0x0f: ['HERO 68 MINI', 'h68'], 0x15: ['WIN68HE Ultra', 'h68'], 0x05: ['HERO 84 HE', 'h84'], 0x35: ['HERO 84 HE JIS', 'h84'], 0x16: ['HERO 87 HE', 'h87'], 0x12: ['HERO 99', 'h99'], 0x3f: ['HERO 99 HE', 'h99'] };
const PELO_NOME = { 'HERO 68 HE': 'h68', 'HERO 68 MINI': 'h68', 'WIN68HE Ultra': 'h68', 'HERO 84 HE': 'h84', 'HERO 99 HE': 'h99', 'HERO 99': 'h99', 'HERO 68 Air': 'h68', 'HERO 68 XS': 'h68', 'AULA HERO 75 HE': 'h84', 'HERO68 MINI Air': 'h68', 'HERO 87 HE': 'h87', 'HERO 108': 'h108', 'AULA HERO108 HE': 'h108', 'AULA HERO75 AIR': 'h84', 'HERO 84 HE JIS': 'h84', 'HERO 68 HE JIS': 'h68' };
export const VID_HERO = 0x372e, PIDS_HERO = [0x103e, 0x10b0];
export function modeloHero(id, usb) {
  const nome = (usb ?? '').trim(), b = Math.floor(id / 2 ** 32) === 0x1100 ? H[id % 2 ** 32] : [0x120000000001, 0x140000000003].includes(id) ? ['HERO 68 HE sem fio', 'h68'] : null;
  return b ? { nome: PELO_NOME[nome] === b[1] ? nome : b[0], tipo: b[1] } : PELO_NOME[nome] ? { nome, tipo: PELO_NOME[nome] } : null;
}
// switches que o HERO conhece, com o nome do hub; o curso total é o de cada um, em mm (3,4 quando não está aqui)
const S = '0 Magnetic White|1 Magnetic Jade Pro|2 Magnetic Amber Pro|3 Tianwang E-sports|4 Wing Chun|5 Magnet King|6 KTEK|7 Lightning|8 Black King|9 Tianwang Standard|10 PG Pink|11 Nine Purple|12 Blue Jade|13 Meteor|14 Jade King|15 Dragon King|16 Magnetic Jade|17 Vector|18 Blue Ice|19 Magnet King Gaming|20 Ice Rhino|21 Starlight|22 Pink Emperor|23 Kaihua|24 Jade Emperor|25 Magnet King MINI|26 Ice Mint|27 Ice Emperor|28 Pink King MINI|29 Arctic|32 Ice Emperor MINI|34 Purple Star|37 Graywood|40 Imperial Tea MINI|58 PureGlaze|59 Spiritcloud|60 Snow God|61 Nick|62 Ice Jade|63 Lychee|64 Snowglow|65 Silver';
export const SWITCHES_HERO = new Map(S.split('|').map((x) => { const i = x.indexOf(' '); return [+x.slice(0, i), x.slice(i + 1)]; }));
export const CURSO_HERO = { 0: 4, 2: 3.7, 6: 3.7, 7: 3.5, 10: 3.5, 18: 3.5, 25: 2.8, 27: 3.3, 28: 3, 32: 3, 34: 3.5, 40: 3, 60: 3.3, 63: 3.3 };
