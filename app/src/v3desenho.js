// Desenho dos teclados do qmk.top. O teclado não informa a posição das teclas, mas o lugar delas no mapa segue a mesma regra em quase todos os modelos:
// lugar = coluna × 6 + fileira, com colunas fixas (letras em 1 a 12, Enter e Backspace em 13, navegação e números daí em diante). Conta nossa, conferida com os modelos conhecidos.
import { COLS, ROWS, RATIO } from './store.js';

const larg = (w) => { const r = 100 + Math.round(w * 100); RATIO[r] ??= { w, h: 1 }; return r; }; // larguras que a Sparklink não tem
export const vazio = (s) => !s || s.every((x) => !x);

// só vale se os números, ou as letras, estiverem em colunas vizinhas da mesma fileira
export function emFileiras(mapa) {
  const lugar = new Map(); mapa.forEach((s, i) => { if (s[0] === 0 && !s[1] && !s[3] && s[2] && !lugar.has(s[2])) lugar.set(s[2], i); });
  const boas = (f) => f.slice(1).filter((x, i) => lugar.get(x) - lugar.get(f[i]) === 6).length;
  return boas([30, 31, 32, 33, 34, 35, 36, 37, 38, 39]) >= 6 || boas([20, 26, 8, 21, 23, 28, 24]) + boas([4, 22, 7, 9, 10, 11]) + boas([29, 27, 6, 25, 5, 17]) >= 11;
}

// desenho do próprio modelo (v3layouts.json, feito por tools/layouts-qmk.py): lista [lugar, x, y, largura, altura] em 1/20 de tecla.
// `extras` = lugares em uso que o desenho não tem: vão para uma fileira embaixo
export function desenharModelo(l, extras) {
  const estilos = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({ row: 0, col: 0, ratio: 0 }))), lugares = [];
  let fim = 0;
  const por = (k, x, y, w, h) => { const r = `v3-${w}-${h}`; RATIO[r] ??= { w: w / 20, h: h / 20 }; estilos[k % ROWS][Math.floor(k / ROWS)] = { row: y / 20, col: x / 20, ratio: r }; lugares.push(k); fim = Math.max(fim, y + h); };
  for (let i = 0; i < l.length; i += 5) por(l[i], l[i + 1], l[i + 2], l[i + 3], l[i + 4]);
  const base = fim + 10; extras.forEach((k, n) => por(k, (n % 16) * 20, base + Math.floor(n / 16) * 20, 20, 20));
  return { estilos, lugares };
}

const sobe0 = (tem) => tem(13, 4);
export function desenhar(usados, fileiras) {
  const estilos = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({ row: 0, col: 0, ratio: 0 })));
  const tem = (c, l) => usados.has(c * ROWS + l), por = (c, l, x, w) => { estilos[l][c] = { row: l, col: x, ratio: larg(w) }; };
  if (!fileiras) { [...usados].sort((a, b) => a - b).forEach((i, n) => { estilos[i % ROWS][Math.floor(i / ROWS)] = { row: Math.floor(n / 16), col: n % 16, ratio: 1 }; }); return estilos; }
  const cols = Array.from({ length: COLS }, (_, c) => c), largo = cols.some((c) => c > 14 && [1, 2, 3, 4].some((l) => tem(c, l))), completo = tem(20, 1) || tem(20, 2);
  const lado = (c) => 15 + (largo ? 0.25 : 0) + (c - 14) + (completo && c > 16 ? 0.25 : 0), nav = tem(14, 1) && tem(15, 1) && tem(16, 1) && !sobe0(tem), sobe = sobe0(tem), iso = tem(12, 3), iso2 = tem(1, 4);
  const FILEIRA = [
    (c) => [nav && c ? c + 1 + 0.5 * Math.floor((c - 1) / 4) : c, 1], // tamanho grande: Esc separado e F1 a F12 em três grupos
    (c) => (c === 13 ? [13, 2] : [c, 1]),
    (c) => (c === 0 ? [0, 1.5] : c === 13 ? [13.5, 1.5] : [0.5 + c, 1]),
    (c) => (c === 0 ? [0, 1.75] : c === 13 ? (iso ? [13.75, 1.25] : [12.75, 2.25]) : [0.75 + c, 1]),
    (c) => (c === 0 ? [0, iso2 ? 1.25 : 2.25] : c === 1 ? [1.25, 1] : c === 12 ? [12.25, sobe ? 1.75 : 2.75] : c === 13 ? [14, 1] : [0.25 + c, 1]),
  ];
  FILEIRA.forEach((f, l) => { let fim = -1; for (const c of cols) if (tem(c, l)) { let [x, w] = c > 13 ? [lado(c), 1] : f(c); x = Math.max(x, fim); por(c, l, x, w); fim = x + w; } });
  // última fileira: modificadores, espaço e o que vier depois
  const l = 5, setas = !sobe && largo && [12, 13, 14].every((c) => tem(c, 5)), corte = sobe || setas ? 12 : 14; // setas = as três em 12 a 14, num teclado grande
  const esq = cols.filter((c) => c < 6 && tem(c, l)), dir = cols.filter((c) => c > 6 && c < corte && tem(c, l)), wd = sobe ? 1 : 1.25;
  esq.forEach((c, i) => por(c, l, i * 1.25, 1.25));
  const xe = esq.length * 1.25, xd = Math.max(xe + 2, (sobe ? 13 : 15) - dir.length * wd);
  if (tem(6, l)) por(6, l, xe, xd - xe);
  dir.forEach((c, i) => por(c, l, xd + i * wd, wd));
  let fim = xd + dir.length * wd;
  for (const c of cols) if (c >= corte && tem(c, l)) { const x = Math.max(fim, setas && c < 15 ? c + 3.25 : c < 14 ? c + 1 : lado(c)); por(c, l, x, 1); fim = x + 1; }
  return estilos;
}
// as teclas de letras e números existem em todo teclado: continuam no desenho mesmo sem função
export const ESSENCIAIS = [1, 2, 3].flatMap((l) => Array.from({ length: 10 }, (_, i) => (i + 1) * ROWS + l));
