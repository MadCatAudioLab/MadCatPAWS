// Capturar e Salvar: transforma as cores gravadas (gravaefeito.js) num padrão que o teclado toca sozinho, um por perfil. Firmware modificado v13 ou mais novo.
// Formato e comandos: skill/.../mk60-2.0.9.0/efeito.c. Pedido do Victor, 25/12/2026: gravar o que o EchoRGB mostra e não depender dele aberto.
import { store } from './store.js';
import { run } from './ui.js';
import { LINHAS, COLUNAS } from './gravaefeito.js';
import { temFuncao, INDICA } from './pawsluz.js';

const N = LINHAS * COLUNAS, TAM = 8192, CAB = 32, INDICE = 46;
// v15: dois padrões por perfil nos mesmos 8 KB. O da iluminação começa em 0; o da indicação, onde a etiqueta dos 8 últimos bytes disser ("PEF2", posição, FFFF)
const ETIQUETA = TAM - 8, METADE = 4088;
export const LIMITE_MS = 30000; // o ciclo mais longo que procuramos

// ---- onde o padrão recomeça ----
// quadros em passos iguais; entre um e outro, a cor do meio do caminho
export function regular(g, passo, ini = 0, fim = g.duracao) {
  const out = []; let i = 0;
  for (let t = ini; t < fim - 1e-6; t += passo) {
    while (i + 1 < g.t.length && g.t[i + 1] <= t) i++;
    const a = g.quadros[i], b = g.quadros[i + 1], q = new Float32Array(a.length), d = b ? g.t[i + 1] - g.t[i] : 1, f = b && d < 120 ? Math.max(0, Math.min(1, (t - g.t[i]) / d)) : 0;
    for (let k = 0; k < q.length; k++) q[k] = f ? a[k] + (b[k] - a[k]) * f : a[k];
    out.push(q);
  }
  return out;
}
const dif = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) { const d = a[k] - b[k]; s += d * d; } return s / a.length; };
// { ms, erro } do ciclo mais curto que se repete, ou null. erro = quanto a volta difere, comparado com quanto o padrão muda (0 = igual)
export function acharCiclo(g, passo = 25) {
  const s = regular(g, passo), n = s.length, sobra = Math.ceil(1000 / passo); if (n < sobra * 2) return null;
  const media = (L, salto = 1) => { let t = 0, c = 0; for (let i = 0; i + L < n; i += salto) { t += dif(s[i], s[i + L]); c++; } return t / c; };
  const max = n - Math.max(sobra, 1), d = new Float64Array(max + 1); let soma = 0, c = 0;
  for (let L = 1; L <= max; L++) { d[L] = media(L, 2); if (L * passo >= 300) { soma += d[L]; c++; } }
  const base = soma / c; if (!(base > 0.5)) return null; // parado
  let menor = Infinity; for (let L = Math.ceil(400 / passo); L < max; L++) if (d[L] <= d[L - 1] && d[L] <= d[L + 1]) menor = Math.min(menor, d[L]);
  const teto = Math.max(menor * 1.8, base * 0.02); if (menor > base * 0.12) return null;
  for (let L = Math.ceil(400 / passo); L < max; L++) {
    if (d[L] > teto || d[L] > d[L - 1] || d[L] > d[L + 1] || (n - L) < Math.min(L * 0.25, 4000 / passo)) continue; // a repetição tem de ser vista por um bom pedaço
    const a = d[L - 1], b = d[L], e = d[L + 1], v = a - 2 * b + e, x = v > 0 ? (a - e) / (2 * v) : 0; // o fundo do vale, entre dois passos
    return { ms: (L + x) * passo, erro: Math.sqrt(b / base) };
  }
  return null;
}

// ---- cores ----
function paleta(cores, k) { // k-médias, começando pelas mais distantes; cores: lista de [b, g, r]
  const unicas = [...new Map(cores.map((c) => [(c[0] << 16) | (c[1] << 8) | c[2], c])).values()];
  if (unicas.length <= k) return unicas.map((c) => [...c]);
  const am = cores.length > 6000 ? cores.filter((_, i) => i % Math.ceil(cores.length / 6000) === 0) : cores, d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const p = [[...am[0]]], perto = am.map((c) => d2(c, p[0]));
  while (p.length < k) { let m = 0; for (let i = 1; i < am.length; i++) if (perto[i] > perto[m]) m = i; if (!perto[m]) break; p.push([...am[m]]); am.forEach((c, i) => { perto[i] = Math.min(perto[i], d2(c, p.at(-1))); }); }
  for (let v = 0; v < (k > 32 ? 5 : 14); v++) {
    const s = p.map(() => [0, 0, 0, 0]);
    for (const c of am) { const x = s[maisPerto(p, c)]; x[0] += c[0]; x[1] += c[1]; x[2] += c[2]; x[3]++; }
    s.forEach((x, i) => { if (x[3]) p[i] = [x[0] / x[3], x[1] / x[3], x[2] / x[3]]; });
  }
  return p.map((c) => c.map((x) => Math.max(0, Math.min(255, Math.round(x)))));
}
function maisPerto(p, c) { let m = 0, d = Infinity; for (let i = 0; i < p.length; i++) { const x = (c[0] - p[i][0]) ** 2 + (c[1] - p[i][1]) ** 2 + (c[2] - p[i][2]) ** 2; if (x < d) { d = x; m = i; } } return m; }

// ---- montar o que vai para o teclado ----
// ciclo = null: não achou a repetição; junta o fim com o começo aos poucos. leds: posições (linha * 15 + coluna) que têm luz
export function montarPadrao(g, ciclo, leds, tam = TAM) {
  const fim = g.duracao, cruza = 600, ms = ciclo ? ciclo.ms : Math.min(12000, fim - cruza), ini = Math.max(0, ciclo ? fim - ms - Math.min(200, fim - ms) : fim - ms), pos = leds.filter((i) => g.quadros.some((q) => q[i * 3] || q[i * 3 + 1] || q[i * 3 + 2])).sort((a, b) => a - b);
  if (!pos.length) return null;
  const trecho = (passo, n) => {
    const s = regular(g, passo, ini, ini + passo * n - passo / 2);
    if (!ciclo) { const antes = regular(g, passo, ini - cruza, ini - passo / 2), c = Math.min(antes.length, n); for (let i = 0; i < c; i++) { const f = (i + 1) / (c + 1), a = antes[antes.length - c + i], q = s[n - c + i]; for (let k = 0; k < q.length; k++) q[k] += (a[k] - q[k]) * f; } }
    return s.map((q) => pos.map((i) => [q[i * 3], q[i * 3 + 1], q[i * 3 + 2]]));
  };
  const nf = Math.max(1, Math.round(ms / 40)), certo = trecho(ms / nf, nf); let melhor = null;
  for (const [bits, k] of [[4, 16], [8, 64], [8, 128], [8, 256]]) {
    const linha = bits === 8 ? pos.length : Math.ceil(pos.length / 2), cabe = Math.floor((tam - CAB - k * 4) / linha), n = Math.max(1, Math.min(cabe, 65535, Math.floor(ms / 33))), passo = Math.max(1, Math.round(ms / n)); if (cabe < 1) continue;
    const s = trecho(ms / n, n), pal = paleta(s.flat(), k), idx = s.map((q) => q.map((c) => maisPerto(pal, c)));
    let erro = 0; // como o teclado vai mostrar, comparado com o original
    for (let i = 0; i < nf; i++) { const x = i * n / nf, a = Math.floor(x), f = x - a, b = (a + 1) % n; certo[i].forEach((c, j) => { const p = pal[idx[a][j]], q = pal[idx[b][j]]; for (let w = 0; w < 3; w++) erro += (p[w] + (q[w] - p[w]) * f - c[w]) ** 2; }); }
    erro = Math.sqrt(erro / (nf * pos.length * 3));
    if (!melhor || erro < melhor.erro) melhor = { bits, pal, idx, passo, n, linha, erro };
  }
  const { bits, pal, idx, passo, n, linha } = melhor, b = new Uint8Array(Math.ceil((CAB + pal.length * 4 + n * linha) / 8) * 8).fill(0xff), v = new DataView(b.buffer);
  b.set([0x50, 0x45, 0x46, 0x31]); v.setUint16(4, n, true); b[6] = pos.length; b[7] = bits; v.setUint16(8, passo, true); v.setUint16(10, pal.length, true); b.fill(0, 12, CAB);
  for (const i of pos) b[12 + (i >> 3)] |= 1 << (i & 7);
  pal.forEach((c, i) => b.set([...c, 0], CAB + i * 4));
  idx.forEach((q, i) => { const o = CAB + pal.length * 4 + i * linha; if (bits === 8) b.set(q, o); else q.forEach((x, j) => { if (j & 1) b[o + (j >> 1)] |= x << 4; else b[o + (j >> 1)] = x; }); });
  return { bytes: b, quadros: n, porSegundo: 1000 / passo, segundos: n * passo / 1000, cores: pal.length, erro: melhor.erro };
}
// confere um padrão vindo de arquivo
export function padraoValido(b) {
  if (!(b instanceof Uint8Array) || b.length < CAB || b.length > TAM || b.length % 8 || String.fromCharCode(...b.slice(0, 4)) !== 'PEF1') return false;
  const v = new DataView(b.buffer, b.byteOffset), leds = b[6], bits = b[7], n = v.getUint16(4, true), cores = v.getUint16(10, true); let m = 0; for (let i = 0; i < N; i++) m += b[12 + (i >> 3)] >> (i & 7) & 1;
  return leds > 0 && leds === m && (bits === 4 || bits === 8) && n > 0 && v.getUint16(8, true) > 0 && cores > 0 && cores <= (bits === 4 ? 16 : 256) && CAB + cores * 4 + n * (bits === 8 ? leds : Math.ceil(leds / 2)) <= b.length;
}

// as cores de um padrão no instante ms: 90 posições, [r, g, b] ou null
export function quadroEm(b, ms) {
  const v = new DataView(b.buffer, b.byteOffset), n = v.getUint16(4, true), nl = b[6], oito = b[7] === 8, passo = v.getUint16(8, true), pal = CAB, dados = CAB + v.getUint16(10, true) * 4, linha = oito ? nl : Math.ceil(nl / 2), x = (ms % (n * passo)) / passo, i = Math.floor(x), f = x - i, q = (i + 1) % n, out = Array(N).fill(null);
  const cor = (l, j) => { const o = dados + l * linha, c = pal + 4 * (oito ? b[o + j] : b[o + (j >> 1)] >> (j & 1) * 4 & 15); return [b[c + 2], b[c + 1], b[c]]; };
  for (let k = 0, j = 0; k < N; k++) if (b[12 + (k >> 3)] >> (k & 7) & 1) { const a = cor(i, j), c = cor(q, j++); out[k] = a.map((w, z) => Math.round(w + (c[z] - w) * f)); }
  return out;
}
export const duracaoPadrao = (b) => { const v = new DataView(b.buffer, b.byteOffset); return v.getUint16(4, true) * v.getUint16(8, true); };
// refaz um padrão pronto em menos bytes
export function compactar(b, tam) {
  if (b.length <= tam) return b;
  const ms = duracaoPadrao(b), g = { t: [], quadros: [], duracao: ms }, leds = [], passo = Math.max(20, ms / 1500);
  for (let i = 0; i < N; i++) if (b[12 + (i >> 3)] >> (i & 7) & 1) leds.push(i);
  for (let i = 0; i * passo <= ms + 1e-6; i++) { const q = new Uint8Array(N * 3); quadroEm(b, i * passo).forEach((c, k) => { if (c) q.set([c[2], c[1], c[0]], k * 3); }); g.t.push(i * passo); g.quadros.push(q); }
  const p = montarPadrao(g, { ms }, leds, tam); if (!p || p.bytes.length > tam) throw new Error('o padrão não coube na memória do teclado');
  return p.bytes;
}

// ---- teclado ----
async function pede(op, n = 0, onde = 0, dados = null, modo = 0) {
  const p = new Uint8Array(64); p.set([5, 6, op, n, onde & 255, onde >> 8, INDICE, modo]); if (dados) p.set(dados, 8);
  if (!modo && op !== 4) store.gravouPadrao = performance.now();
  const r = await store.kb.deviceBase.sendData(p);
  return r && r[0] === 5 && r[1] === 6 && r[6] === INDICE && r[7] === 0x4d ? r : null;
}
const exige = (r, o) => { if (!r) throw new Error(`o teclado não confirmou: ${o}`); return r; };
// bits: 1 há padrão, 2 ligado, 4 tocando, 8 (v14) escolhido, mesmo com o RGB desligado; v15: 16 há padrão da indicação, 32 obedece a Brilho e Velocidade
let segue = true; // o que foi ligado na v14 não tem a marca e toca como foi capturado até alguém ligar de novo
export const estadoPadrao = () => run('padrão de luz: estado', async () => { const e = exige(await pede(0, 0, 0, null, 1), 'estado')[2]; if (e & 2) segue = !!(e & 32) || !temFuncao(INDICA); return { tem: !!(e & 1), ligado: !!(e & 2), tocando: !!(e & 12), temB: !!(e & 16), segue: !!(e & 32) }; });
export const ligarPadrao = (sim, obedece = segue) => run(`padrão de luz: ${sim ? 'ligar' : 'desligar'}`, async () => { exige(await pede(sim ? 2 : 3, sim && obedece ? 1 : 0), sim ? 'ligar' : 'desligar'); if (sim) segue = obedece; });
const apagarTudo = () => run('padrão de luz: apagar', async () => { exige(await pede(0), 'apagar'); });
// o começo do arquivo vai por último: se o cabo sair no meio, o teclado não vê padrão nenhum
const gravarBloco = (a, b, aviso) => run('padrão de luz: salvar', async () => {
  const perfil = store.currentConfig; exige(await pede(0), 'apagar'); const partes = [], poe = (x, base) => { for (let o = 56; o < x.length; o += 56) partes.push([base + o, x.slice(o, o + 56)]); partes.push([base, x.slice(0, 56)]); };
  if (a) poe(a, 0);
  if (b) { const base = ETIQUETA - b.length; poe(b, base); partes.push([ETIQUETA, new Uint8Array([0x50, 0x45, 0x46, 0x32, base & 255, base >> 8, 255, 255])]); }
  for (const [i, [o, d]] of partes.entries()) {
    if (store.currentConfig !== perfil) throw new Error('o perfil foi trocado no teclado durante a gravação'); // o resto iria para o outro perfil
    const r = exige(await pede(1, d.length, o, d), 'gravar');
    if (d.some((x, k) => r[8 + k] !== x)) throw new Error('a memória do teclado não guardou o padrão');
    aviso((i + 1) / partes.length);
  }
});
const lerEm = (base) => run('padrão de luz: ler', async () => {
  const r = exige(await pede(4, CAB, base), 'ler').slice(8, 8 + CAB); if (String.fromCharCode(...r.slice(0, 4)) !== 'PEF1') return null;
  const v = new DataView(r.buffer, r.byteOffset), t = Math.min(TAM - base, Math.ceil((CAB + v.getUint16(10, true) * 4 + v.getUint16(4, true) * (r[7] === 8 ? r[6] : Math.ceil(r[6] / 2))) / 8) * 8), b = new Uint8Array(t);
  for (let o = 0; o < t; o += 56) { const n = Math.min(56, t - o); b.set(exige(await pede(4, n, base + o), 'ler').slice(8, 8 + n), o); }
  return padraoValido(b) ? b : null;
});
export const lerPadrao = () => lerEm(0);
export async function lerIndicacao() {
  if (!temFuncao(INDICA)) return null;
  const e = await run('padrão de luz: ler', async () => exige(await pede(4, 8, ETIQUETA), 'ler').slice(8, 16)), base = e[4] | (e[5] << 8);
  return String.fromCharCode(...e.slice(0, 4)) === 'PEF2' && !(base & 7) && base <= TAM - 48 ? lerEm(base) : null;
}
// Os dois padrões do perfil moram no mesmo bloco, que só se apaga inteiro: gravar ou apagar um regrava o outro.
// faz(tam) devolve os bytes do padrão novo em até tam bytes; null = apagar. Volta { compactou }: o outro perdeu detalhe para os dois caberem
let ocupado = Promise.resolve();
export const padraoLivre = () => ocupado; // a troca de perfil espera a gravação acabar
function trocar(indicacao, faz, aviso = () => {}) {
  const vez = ocupado.then(async () => {
    const perfil = store.currentConfig, mesmo = () => store.currentConfig === perfil, dois = temFuncao(INDICA), outro = dois ? await (indicacao ? lerPadrao() : lerIndicacao()) : null, e = await estadoPadrao();
    const novo = faz ? await faz(outro ? Math.max(METADE, ETIQUETA - outro.length) : indicacao ? ETIQUETA : TAM) : null;
    const resto = outro && novo ? compactar(outro, ETIQUETA - novo.length) : outro, [a, b] = indicacao ? [resto, novo] : [novo, resto];
    const volta = segue; if (e.ligado) await ligarPadrao(false);
    try { if (a || b) await gravarBloco(a, b, aviso); else await apagarTudo(); }
    catch (x) { if (resto && mesmo()) await gravarBloco(indicacao ? resto : null, indicacao ? null : resto, () => {}).catch(() => {}); throw x; } // o que já existia não pode se perder por causa do novo
    finally { if (e.ligado && indicacao && a && mesmo()) await ligarPadrao(true, volta).catch(() => {}); }
    return { compactou: resto !== outro };
  });
  ocupado = vez.catch(() => {});
  return vez;
}
const pronto = (b) => (tam) => compactar(b, tam);
export const salvarPadrao = (b, aviso) => trocar(false, typeof b === 'function' ? b : pronto(b), aviso);
export const salvarIndicacao = (b, aviso) => trocar(true, typeof b === 'function' ? b : pronto(b), aviso);
export const apagarPadrao = () => trocar(false, null);
export const apagarIndicacao = () => trocar(true, null);
// arquivo para guardar e modificar: cores em "paleta" (trocar uma troca em todos os quadros); cada quadro tem 2 dígitos hexadecimais por LED, o número da cor,
// na ordem de "leds" (linha * 15 + coluna); "ms" = tempo de cada quadro
export function paraJson(b) {
  const v = new DataView(b.buffer, b.byteOffset), n = v.getUint16(4, true), bits = b[7], nc = v.getUint16(10, true), leds = [], linha = bits === 8 ? b[6] : Math.ceil(b[6] / 2), hx = (x) => x.toString(16).padStart(2, '0');
  for (let i = 0; i < N; i++) if (b[12 + (i >> 3)] >> (i & 7) & 1) leds.push(i);
  return { tipo: 'madcatpaws-padrao', versao: 1, ms: v.getUint16(8, true), leds,
    paleta: Array.from({ length: nc }, (_, i) => { const o = CAB + i * 4; return '#' + hx(b[o + 2]) + hx(b[o + 1]) + hx(b[o]); }),
    quadros: Array.from({ length: n }, (_, i) => { const o = CAB + nc * 4 + i * linha; return leds.map((_, j) => hx(bits === 8 ? b[o + j] : b[o + (j >> 1)] >> (j & 1) * 4 & 15)).join(''); }) };
}
export function deJson(j) {
  const erro = (m) => { throw new Error(m); };
  if (j?.tipo !== 'madcatpaws-padrao' || !Array.isArray(j.leds) || !Array.isArray(j.paleta) || !Array.isArray(j.quadros)) erro('Este arquivo não é um padrão do MadCatPAWS.');
  const { leds, paleta: pal, quadros: q, ms } = j, nl = leds.length, nc = pal.length, n = q.length;
  if (!nl || leds.some((x, i) => !Number.isInteger(x) || x < 0 || x >= N || (i && x <= leds[i - 1]))) erro('A lista de LEDs do arquivo não é válida.');
  if (!nc || nc > 256 || pal.some((c) => !/^#[0-9a-f]{6}$/i.test(c))) erro('A paleta do arquivo não é válida: de 1 a 256 cores, como #ff8000.');
  if (!Number.isInteger(ms) || ms < 10 || ms > 60000) erro('O tempo de cada quadro (ms) tem de ficar entre 10 e 60000.');
  if (!n || q.some((x) => typeof x !== 'string' || x.length !== nl * 2 || !/^[0-9a-f]+$/i.test(x))) erro('Os quadros do arquivo não são válidos: 2 dígitos por LED.');
  const bits = nc <= 16 ? 4 : 8, linha = bits === 8 ? nl : Math.ceil(nl / 2), total = CAB + nc * 4 + n * linha;
  if (total > TAM) erro(`O padrão não cabe no teclado: tem ${n} quadros e cabem ${Math.floor((TAM - CAB - nc * 4) / linha)}.`);
  const b = new Uint8Array(Math.ceil(total / 8) * 8).fill(0xff), v = new DataView(b.buffer);
  b.set([0x50, 0x45, 0x46, 0x31]); v.setUint16(4, n, true); b[6] = nl; b[7] = bits; v.setUint16(8, ms, true); v.setUint16(10, nc, true); b.fill(0, 12, CAB); for (const i of leds) b[12 + (i >> 3)] |= 1 << (i & 7);
  pal.forEach((c, i) => b.set([parseInt(c.slice(5, 7), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(1, 3), 16), 0], CAB + i * 4));
  q.forEach((x, i) => { const o = CAB + nc * 4 + i * linha; for (let k = 0; k < nl; k++) { const c = parseInt(x.slice(k * 2, k * 2 + 2), 16); if (c >= nc) erro('Um quadro usa uma cor que não está na paleta.'); if (bits === 8) b[o + k] = c; else if (k & 1) b[o + (k >> 1)] |= c << 4; else b[o + (k >> 1)] = c; } });
  return b;
}
export const paraTexto = (b) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
export const deTexto = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
