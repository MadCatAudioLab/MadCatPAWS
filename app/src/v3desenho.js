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

// Teclados com botão giratório: os dados do site vêm com sobras de até 1/4 de tecla (coluna da direita torta, botão mais alto que a fileira). Acerta sem mudar a ordem nem o tamanho das teclas de 1.
// l = [lugar, x, y, largura, altura] em 1/20 de tecla. Se o acerto fizer teclas se cruzarem, fica o desenho original
export function alinhar(l) {
  const ks = []; for (let i = 0; i < l.length; i += 5) ks.push({ k: l[i], x: l[i + 1], y: l[i + 2], w: l[i + 3], h: l[i + 4] });
  const fatias = ks.filter((k) => k.h < 10).sort((a, b) => a.x - b.x || a.y - b.y), grupos = [];
  for (const f of fatias) { const g = grupos.at(-1), u = g?.at(-1); if (u && u.x === f.x && f.y - u.y - u.h < 8 && g.length < 3) g.push(f); else grupos.push([f]); }
  const knobs = grupos.filter((g) => g.length > 1).map((g) => ({ g, dy: g.map((f) => f.y - g[0].y), x: g[0].x, y: g[0].y, w: g[0].w, h: g.at(-1).y + g.at(-1).h - g[0].y, knob: true }));
  if (!knobs.length) return l;
  const presas = new Set(knobs.flatMap((n) => n.g)), pecas = [...ks.filter((k) => !presas.has(k)), ...knobs];
  const cruzam = () => { let n = 0; pecas.forEach((a, i) => pecas.slice(i + 1).forEach((b) => { if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) n++; })); return n; };
  const antes = cruzam();
  // fileiras: quem está quase na mesma altura fica na mesma altura; o botão desce ou sobe até a fileira mais perto
  const teclas = pecas.filter((k) => !k.knob), conta = new Map(); teclas.forEach((k) => conta.set(k.y, (conta.get(k.y) ?? 0) + 1));
  const alturas = []; for (const [y] of [...conta].sort((a, b) => b[1] - a[1])) if (!alturas.some((a) => Math.abs(a - y) <= 4)) alturas.push(y);
  const perto = (y, folga) => alturas.filter((a) => Math.abs(a - y) <= folga).sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0] ?? y;
  teclas.forEach((k) => { k.y = perto(k.y, 4); }); knobs.forEach((k) => { k.y = perto(k.y, 7); });
  const fileiras = [...new Set(pecas.map((k) => k.y))].sort((a, b) => a - b).map((y) => pecas.filter((k) => k.y === y).sort((a, b) => a.x - b.x));
  const uma = (k) => k.w >= 18 && k.w <= 22, x0 = new Map(pecas.map((k) => [k, k.x]));
  // colunas: teclas de 1 uma embaixo da outra, com até 1/5 de diferença, ficam no mesmo x. Da direita para a esquerda: quem encosta numa coluna já acertada segue ela
  const seguinte = new Map(); fileiras.forEach((f) => f.forEach((k, i) => seguinte.set(k, f[i + 1])));
  const anterior = new Map(); seguinte.forEach((v, k) => v && anterior.set(v, k));
  const encosta = (k) => { const v = seguinte.get(k); return v && Math.abs(x0.get(k) + k.w - x0.get(v)) <= 2 ? v : null; };
  const col = new Map(), cols = [], letras = fileiras.filter((f) => f.length > 9).map((f) => f.filter((k) => !uma(k) && k.w < 60 && k.x > 200).map((k) => k.x + k.w)[0]).filter(Boolean).sort((a, b) => a - b), beira = letras[letras.length >> 1] ?? 0;
  const fecha = (k) => beira && uma(k) && !k.knob && Math.abs(k.x + k.w - beira) <= 5 && seguinte.get(k) && !encosta(k); // o F12: acompanha o fim do bloco das letras, com o vão dele
  const solta = new Set(pecas.filter((k) => uma(k) && k.x + k.w > beira - 17 && !fecha(k))); // da última tecla do bloco das letras em diante: dentro dele, cada fileira tem o seu degrau
  fileiras.forEach((f, i) => { for (const k of f) { if (!solta.has(k)) continue; const c = fileiras.slice(0, i).reverse().map((g) => g.find((a) => solta.has(a) && Math.abs(a.x - k.x) <= (a.knob || k.knob ? 6 : 4) && k.y - a.y <= 130)).find(Boolean); if (c) { col.get(c).push(k); col.set(k, col.get(c)); } else { const m = [k]; cols.push(m); col.set(k, m); } } });
  const meio = (m) => m.reduce((a, k) => a + x0.get(k), 0) / m.length, alvo = new Map();
  for (const m of cols.sort((a, b) => meio(b) - meio(a))) {
    const dir = m.map(encosta).find((v) => v && alvo.has(v)), xs = m.map((k) => x0.get(k)), a = Math.min(...xs), b = Math.max(...xs);
    const piso = Math.max(...m.map((k) => { const p = anterior.get(k), e = p ? x0.get(p) + p.w : -99; return x0.get(k) - e > 2 ? e + 2 : -99; })); // onde havia vão, continua havendo
    let x = null;
    if (dir && !dir.knob) x = alvo.get(dir) - 20;
    else if (m.length > 1 && (a !== b || a % 5)) { for (let q = Math.ceil(a / 5) * 5; q <= b + 2; q += 5) if (q >= piso && (x == null || q % 20 === 0)) x = q; x ??= Math.max(piso, Math.round(meio(m) / 5) * 5); }
    else if (m.length > 1) x = a;
    if (x == null || xs.some((v) => Math.abs(v - x) > 8)) continue;
    m.forEach((k) => alvo.set(k, x));
  }
  alvo.forEach((x, k) => { k.x = x; });
  for (const f of fileiras) {
    for (let i = f.length - 2; i >= 0; i--) if (uma(f[i]) && uma(f[i + 1]) && !alvo.has(f[i]) && encosta(f[i]) && !f[i + 1].knob) f[i].x += f[i + 1].x - x0.get(f[i + 1]); // setas ao lado de uma coluna andam junto
    f.forEach((k, i) => { const v = f[i - 1]; if (k.knob && v && v.x + v.w > k.x) k.x = v.x + v.w; });
  }
  // a tecla larga que encosta numa coluna acertada só muda a ponta direita
  for (const k of pecas) { const v = encosta(k); if (v && !uma(k)) k.w += v.x - k.x - k.w; }
  // fim do bloco das letras (Backspace, \\, Enter): a mesma linha em todas as fileiras
  const pontas = fileiras.map((f) => { let i = 0; while (i < f.length - 1 && encosta(f[i])) i++; return f[i]; }).filter((k) => k && !uma(k) && !k.knob), fins = pontas.map((k) => k.x + k.w);
  for (const k of pontas) { const e = k.x + k.w, ali = fins.filter((q) => Math.abs(q - e) <= 5); if (ali.length < 2) continue; const t = ali.filter((q) => q % 5 === 0).sort((a, b) => (a % 20 ? 1 : 0) - (b % 20 ? 1 : 0))[0] ?? Math.round(e / 5) * 5, v = seguinte.get(k); k.w += Math.min(t, v ? Math.max(e, v.x) : t) - e; }
  const fimLetras = pontas.map((k) => k.x + k.w).filter((e) => Math.abs(e - beira) <= 5).sort((a, b) => a - b), linha = fimLetras[fimLetras.length >> 1];
  if (linha) for (const f of fileiras) { let i = f.findIndex(fecha); if (i < 0) continue; const k = f[i], v = f[i + 1], dx = Math.min(linha, v.x - Math.min(5, x0.get(v) - x0.get(k) - k.w)) - k.x - k.w; do f[i].x += dx; while (--i >= 0 && uma(f[i]) && encosta(f[i])); }
  // bloco da esquerda: a sequência de letras começa no quarto de tecla mais perto (ex.: o L-Shift de 2,15 volta a 2,25)
  for (const f of fileiras) {
    if (f.length < 8 || uma(f[0]) || f[0].x !== 0 || Math.abs(f[0].w - f[1].x) > 1) continue;
    let fim = 1; while (fim < f.length && uma(f[fim]) && !alvo.has(f[fim]) && (fim === 1 || Math.abs(f[fim].x - f[fim - 1].x - f[fim - 1].w) <= 1)) fim++;
    const dx = Math.round(f[1].x / 5) * 5 - f[1].x, dep = f[fim];
    if (!dx || fim < 6 || !dep || uma(dep)) continue;
    const andar = (q) => { f[0].w += q; for (let i = 1; i < fim; i++) f[i].x += q; dep.x += q; dep.w -= q; }, c = cruzam();
    andar(dx); if (cruzam() > c) andar(-dx);
  }
  // vão mínimo entre vizinhas (1/20 a 1/10) é sobra de conta
  for (const f of fileiras) f.forEach((k, i) => { const v = f[i + 1]; if (v && !k.knob && !uma(k)) { const d = v.x - k.x - k.w; if (d && Math.abs(d) <= 2) k.w += d; } });
  for (const k of pecas) { const v = seguinte.get(k); if (v && !uma(k) && k.x + k.w > v.x) k.w = v.x - k.x; }
  if (cruzam() > antes || pecas.some((k) => k.w < 14)) return l;
  const topo = Math.min(...pecas.map((k) => k.y));
  return [...teclas, ...knobs.flatMap((b) => b.g.map((f, i) => ({ k: f.k, x: b.x, y: b.y + b.dy[i], w: f.w, h: f.h })))].flatMap((k) => [k.k, k.x, k.y - topo, k.w, k.h]);
}

// desenho do próprio modelo (v3layouts.json, feito por tools/layouts-qmk.py): lista [lugar, x, y, largura, altura] em 1/20 de tecla.
// `extras` = lugares em uso que o desenho não tem: vão para uma fileira embaixo
export function desenharModelo(l, extras) {
  l = alinhar(l);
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
