// QWERTY e Colemak-DH crus, para teclado com o firmware de fábrica (Victor, 29/12/2026): só as letras (e o ;) mudam de lugar.
// Vale em qualquer família: os códigos são os HID das teclas.
const QWERTY = [[20, 26, 8, 21, 23, 28, 24, 12, 18, 19], [4, 22, 7, 9, 10, 11, 13, 14, 15, 51], [29, 27, 6, 25, 5, 17, 16]];
const COLEMAK_DH = [[20, 26, 9, 19, 5, 13, 15, 24, 28, 51], [4, 21, 22, 23, 10, 16, 17, 8, 12, 18], [27, 6, 7, 25, 29, 14, 11]];
const CRU = 'O resto fica como de fábrica: Esc, Caps Lock e as camadas Fn do teclado.';
export const LAYOUTS = { qwerty: { nome: 'QWERTY', letras: QWERTY, desc: `Letras em QWERTY. ${CRU}` }, 'colemak-dh': { nome: 'Colemak-DH', letras: COLEMAK_DH, desc: `Letras em Colemak-DH. ${CRU}` } };
// letra impressa na tecla (QWERTY) -> letra do layout
export const trocaDe = (id) => new Map(QWERTY.flatMap((f, l) => f.map((q, i) => [q, LAYOUTS[id].letras[l][i]])));

// Teclado que não informa o mapa de fábrica: acha as letras pela sequência de cada fileira, em QWERTY ou já em Colemak-DH.
// fileiras = [[{ i, code }]], na ordem do desenho. Aceita umas poucas teclas trocadas. Devolve Map(i -> letra impressa), ou null
export function acharLetras(fileiras) {
  let melhor = null;
  for (const { letras } of Object.values(LAYOUTS)) {
    const m = new Map(); let pontos = 0, certo = true;
    letras.forEach((seq, l) => {
      let x = { n: 0 };
      for (const f of fileiras) for (let o = 0; o + seq.length <= f.length; o++) { const n = seq.filter((c, k) => f[o + k].code === c).length; if (n > x.n) x = { n, f, o }; }
      if (x.n < seq.length * 0.7) { certo = false; return; }
      pontos += x.n; seq.forEach((_, k) => m.set(x.f[x.o + k].i, QWERTY[l][k]));
    });
    if (certo && m.size === 27 && pontos > (melhor?.pontos ?? 0)) melhor = { m, pontos };
  }
  return melhor?.m ?? null;
}
export const SEM_LETRAS = 'O app não reconheceu onde ficam as letras neste perfil, porque muitas foram trocadas. Volte as letras para o lugar, ou restaure o teclado, e carregue de novo.';
