// Teclado simulado da terceira família, com memória: cumpre os comandos como a documentação descreve. Valores inventados.
// ?demo&v3 = yc500 comum · gen2 = gen2 magnético · gen2comum · ycmag = yc500 magnético · lote = yc500 que só aceita a camada inteira
// gen2zero = como o Epomaker G84 HE: resposta montada por cima do pedido (tudo zero = igual ao pedido) e curso em 0,39 mm
// gen2fun = como o firmware oficial do FUN60 Ultra (2307 v306): lê o macro n em n x 512, não tem sistema automático, WASD nem trava Win
// fun60 = MonsGeek FUN60 Ultra (2307 v306): mapas, luz, repouso e cursos de fábrica lidos do firmware oficial rodando no simulador; as Fn são 2 do Windows e 2 do Mac, iguais nos 4 perfis
// he65v2 = HE65 V2 (3417): desenho do próprio modelo; mapa de fábrica deduzido e camada Fn inventada, falta o Log de um de verdade.
// Modelo, gen2 e firmware 408 vêm do print de um teclado real (0.3.82, "não informou as teclas"); responde por cima do pedido, como o G84 HE
// gen2&modelo=2853 = o mesmo gen2, dizendo ser outro modelo: para conferir telas e desenhos
// eco (devolve o próprio pedido) · mudo · duvida (as duas perguntas parecem mapa) · fora (modelo fora da lista) · embaralhado (sem fileiras) · v2 (também oferece FFB0) · surdo (não grava)
// fun60paws = o mesmo com o firmware MadCatPAWS v5 (comando D7: Fn1, Fn2 e Fn3 por perfil, SOCD, tap/hold, sticky keys, luz por perfil, avisos de troca, cor do Caps e mouse)
// fun60pro e fun60propaws = MonsGeek FUN60 Pro só com cabo (2304 v309), oficial e com o firmware MadCatPAWS v9 (sem conjunto Mac, dois switches da lista, Rapid Trigger normal); valores lidos do mesmo jeito. fun60pro também simula a gravação (?falha=soma, cabo, sumiu, permissao; ?recuperar)
// tac75he = Akko TAC75 HE (2782): número, USB, perfis, Fn, luz, switches e mapa de fábrica como no hub oficial (02/01/2027); versão 5.02. O conteúdo das camadas Fn é inventado: o hub não o traz
import { criarHidSimulado } from './mockgravacao.js';
import { FABRICAS, camadasPatch } from './v3fun60.js';
const F = [[41, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 76, 74], [53, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42, 75], [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49, 78], [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 0, 40, 77], [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229, 82], [224, 227, 226, 0, 0, 0, 44, 0, 0, 230, -1, 0, 80, 81, 79]];
// mapa de fábrica do Epomaker G84 HE
const G84 = [[41, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 76, 70, 72], [53, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42, 74, 75], [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49, 77, 78], [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 0, 40], [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 0, 229, 82], [224, 227, 226, 0, 0, 0, 44, 0, 0, 0, 230, -1, 228, 80, 81, 79]];
// HE65 V2: 66 teclas e botão giratório (90 = aumentar, 91 = diminuir, 92 = apertar). A fileira 0 fica vazia
const HE65 = [[], [41, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42], [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49, 76], [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 0, 40, 75], [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229, 82, 78], [224, 227, 226, 0, 0, 0, 44, 0, 0, 0, 230, -1, 80, 81, 79]];
const TAC75 = [[41, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 76, 73], [53, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42, 74], [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49, 75], [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 50, 40, 78], [225, 100, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229, 82, 77], [224, 0, 227, 226, 0, 0, 44, 0, 0, 230, -1, 228, 80, 81, 79]];
export function criarHidV3(jeito = new URLSearchParams(location.search).get('v3')) {
  const he65 = jeito === 'he65v2', tac = jeito === 'tac75he', pro = /^fun60pro/.test(jeito), comPatch = /^fun60(pro)?paws/.test(jeito), fun60 = /^fun60/.test(jeito), [FABRICA, FABRICA_FN] = FABRICAS[pro ? 2304 : 2307], gen2 = he65 || tac || fun60 || /^gen2/.test(jeito), zero = jeito === 'gen2zero', fun = fun60 || jeito === 'gen2fun', mag = jeito === 'gen2' || zero || fun || he65 || tac || jeito === 'ycmag', quatro = jeito === 'ycmag', hid = new EventTarget(); hid.enviados = [];
  let base = F[0].length && Array.from({ length: 128 }, (_, i) => { const u = (he65 ? HE65 : tac ? TAC75 : zero ? G84 : F)[i % 6][Math.floor(i / 6)] ?? 0; return u === -1 ? [10, 1, 0, 0] : [0, 0, u, 0]; });
  if (fun60) base = FABRICA.map((x) => [...x]);
  if (he65) [0xe9, 0xea, 0xe2].forEach((c, i) => { base[90 + i] = [3, 0, c, 0]; });
  if (jeito === 'embaralhado') base = base.map((_, i) => base[(i * 37) % 128]);
  const fn = Array.from({ length: 128 }, () => [0, 0, 0, 0]); fn[6] = [3, 0, 0xe2, 0]; fn[12] = [3, 0, 0xea, 0]; fn[18] = [3, 0, 0xe9, 0]; fn[24] = [3, 0, 0x92, 1]; fn[8] = [9, 0, 0, 0]; fn[0] = [10, 2, 0, 0]; fn[14] = [14, 0, 1, 0]; fn[79] = [13, 1, 0, 0];
  if (he65) { fn.forEach((_, i) => { fn[i] = [0, 0, 0, 0]; }); for (let i = 1; i <= 12; i++) fn[i * 6 + 1] = [0, 0, 57 + i, 0]; fn[1] = [0, 0, 53, 0]; } // Fn + números = F1 a F12, Fn + Esc = crase: inventado
  // a Fn do G84 HE, como no print do Victor (24/12/2026)
  if (zero) { fn.forEach((_, i) => { fn[i] = [0, 0, 0, 0]; }); const p = (l, c, ...v) => { fn[c * 6 + l] = v; }; [0x70, 0x6f].forEach((c, i) => p(0, i + 1, 3, 0, c, 0)); p(0, 3, 0, 227, 43, 0); p(0, 4, 3, 0, 0x94, 1); p(0, 5, 3, 0, 0x21, 2); p(0, 6, 0, 227, 225, 22); [0xb6, 0xcd, 0xb5, 0xe2, 0xea, 0xe9].forEach((c, i) => p(0, i + 7, 3, 0, c, 0)); p(0, 0, 10, 2, 0, 0); p(0, 13, 13, 8, 0, 0); p(1, 13, 13, 1, 0, 0); p(1, 14, 10, 12, 0, 0); [0, 1, 2, 5].forEach((n, i) => p(2, i + 1, 14, 0, n, 0)); p(2, 13, 13, 5, 1, 0); p(3, 13, 10, 8, 0, 0); [0, 1, 2, 3].forEach((n) => p(4, n + 2, 8, 0, 4, n)); p(4, 14, 13, 2, 1, 0); p(5, 1, 10, 3, 0, 0); p(5, 13, 13, 3, 1, 0); p(5, 14, 13, 2, 2, 0); p(5, 15, 13, 3, 2, 0); }
  const fn2 = fn.map(() => [0, 0, 0, 0]);
  if (tac) { fn.forEach((_, i) => { fn[i] = [0, 0, 0, 0]; }); [0x6f, 0x70, 0xb6, 0xcd, 0xb5, 0xe2, 0xea, 0xe9].forEach((c, i) => { fn[(i + 1) * 6] = [3, 0, c, 0]; }); } // inventado
  const fns = fun60 ? FABRICA_FN : tac ? [fn, fn2, fn, fn2] : Array(4).fill(fn);
  const lisa = (m) => Uint8Array.from(m.flat()), zeros = (n) => new Uint8Array(n);
  let m, patch = comPatch;
  const fabrica = () => {
    m = { camadas: fun60 ? Array.from({ length: 4 }, () => camadasPatch(pro ? 2304 : 2307, pro).map((x) => lisa(x))) : null, vagas: zeros(12), mudadas: 0, caps: zeros(16), mouse: [800 & 255, 800 >> 8, 15], ops: Array.from({ length: 4 }, () => zeros(1016)), blocos: [null, null, null, null], comum: null, avisos: Array.from({ length: 9 }, () => zeros(32)), imagens: Array.from({ length: 5 }, () => zeros(384)), perfil: 0, mapas: Array.from({ length: 16 }, (_, i) => (i % 4 && mag ? zeros(512) : lisa(base))), fn: fns.map((x) => lisa(x)), luz: [4, gen2 ? 1 : 2, 3, 7, 255, 80, 0], lado: [1, 2, 3, 7, 0, 80, 255], macros: Array.from({ length: 50 }, () => zeros(256)),
      debounce: 5, repouso: [120, 0, 120, 0, 0x58, 2, 0x58, 2], opcoes: [0x40, 0, 0], auto: 0, polling: 3, op2: [0, 0, 0, 1, 0, 0, 0, 0], cores: zeros(384), ajustes: Array.from({ length: 4 }, () => ({})) };
    for (const a of m.ajustes) { const d = gen2 ? { 0: 200, 1: 280, 2: 50, 3: 50, 4: 50, 5: 0, 6: 30, 7: 0, 9: 255, 251: 0, 252: 1 } : { 0: 18, 1: 28, 2: 2, 3: 2, 4: 2, 5: 30, 6: 33, 7: 0, 9: 255 }; for (const k in d) a[k] = Array(128).fill(d[k]); a[8] = Array.from({ length: 128 }, () => [0, 0, 0, 0]); }
  };
  fabrica();
  if (zero) { m.debounce = 0; m.polling = 0; m.op2.fill(0); m.repouso.fill(0); for (const a of m.ajustes) for (const k of [0, 1]) a[k].fill(39); }
  if (tac) { for (const a of m.ajustes) { for (const k of [0, 1, 2, 3, 4, 6]) a[k] = a[k].map((v) => v * 2); a[9].fill(24); } m.luz = [1, 1, 4, 8, 255, 80, 0]; m.polling = 0; }
  const proprio = () => { if (fun60) Object.assign(m, { luz: [1, 2, 4, 7, 180, 180, 180], lado: [1, 2, 4, 7, 180, 180, 180], debounce: 0, polling: 1, op2: Array(8).fill(0), repouso: [0x2c, 1, 0x2c, 1, 0x90, 6, 0x90, 6] }); };
  proprio();
  hid.mem = () => m; hid.chave = (n) => { m.op2[0] = n; }; // a chave Windows/Mac do FUN60
  if (new URLSearchParams(location.search).has('mac')) m.op2[0] = 1; // ?demo&v3=fun60propaws&mac
  let ultima = zeros(64), vivo = null; const larga = (c) => gen2 && [0, 1, 2, 3, 4, 6].includes(c);
  class Dev extends EventTarget {
    vendorId = 0x3151; productId = pro || tac ? 0x502d : gen2 ? 0x5030 : 0x4015; productName = he65 ? 'HE65 V2' : fun60 ? 'MonsGeek Keyboard' : 'Gaming Keyboard'; opened = false;
    constructor(pg, usage, relatorio = true) { super(); this.collections = [{ usagePage: pg, usage, featureReports: relatorio ? [{ reportId: 0 }] : [] }]; }
    async open() { this.opened = true; }
    async close() { this.opened = false; }
    async sendFeatureReport(n, p) {
      if (!this.opened || n !== 0 || p.length !== 64) throw new Error('Failed to write the feature report.');
      const agora = performance.now(); if (agora - (hid.antes ?? 0) < 11) hid.rapido = (hid.rapido || 0) + 1; hid.antes = agora; hid.enviados.push([...p]);
      const oito = p[0] === 7 || p[0] === 8, n8 = oito ? 8 : 7; let s = 0; for (let i = 0; i < n8; i++) s += p[i];
      if (p[n8] !== 0xff - (s & 0xff) || jeito === 'mudo') return;
      if (jeito === 'eco') { ultima = p.slice(); ultima[3] = 0xff; return; }
      const [c, a, b, x, y, z, w] = p, dados = p.slice(8), aj = m.ajustes[m.perfil]; let r = null;
      const bruto = quatro ? m.perfil * 4 : m.perfil, id = jeito === 'fora' ? 5999 : gen2 ? (he65 ? 3417 : tac ? 2782 : zero ? 2959 : fun ? (pro ? 2304 : 2307) : +new URLSearchParams(location.search).get('modelo') || (mag ? 2270 : 2656)) : quatro ? 2343 : 2408;
      // leituras
      if (c === 0x8f) r = [0x8f, id & 255, id >> 8, 0, 0, 0, 0, ...(gen2 ? fun ? [pro ? 9 : 6, 3] : tac ? [2, 5] : [he65 ? 8 : zero ? 5 : 2, 4] : [0, 0])];
      else if (c === 0x87 || c === 0x88) r = [c, ...(c === 0x87 ? m.luz : m.lado)];
      else if (c === 0x8b) { const o = a * (fun ? 512 : 256) + b * 64, l = m.macros[o >> 8]; r = l ? l.slice(o & 255, (o & 255) + 64) : Array(64).fill(255); } // a página conta a partir do macro 0
      else if (c === 0x97) r = fun ? p.slice() : [c, m.auto];
      else if (c === 0xd7 && fun60) { // O oficial devolve o pedido
        r = p.slice(); const mexe = () => { m.mudadas |= (x > 3 ? 16 : 1) << b; return m.camadas[b][x]; };
        if (patch && a === 0) { r.set([0xd7, 0, 77, 80, pro ? 9 : 5, 0xff, m.mudadas]); r.fill(0, 8, 13); r[13] = m.perfil; r.set([pro ? 0xb7 : 63, m.blocos.reduce((s, v, i) => s | (v ? 1 << i : 0), 0), 0, m.blocos[m.perfil] ? m.perfil + 1 : 0, pro ? 0x3f : 0], 15); }
        else if (patch && a === 1) mexe().set(dados.slice(0, 56), y * 56);
        else if (patch && a === 2) mexe().set(dados.slice(0, 4), y * 4);
        else if (patch && a === 3) { const f = camadasPatch(pro ? 2304 : 2307, pro); for (const i of x ? [4, 5] : [0, 1, 2, 3]) m.camadas[b][i] = lisa(f[i]); m.mudadas &= ~((x ? 16 : 1) << b); }
        else if (patch && a === 4) r.set(m.camadas[b][x].slice(y * 56, y * 56 + 56), 8);
        else if (patch && a === 5) { r.fill(0, 8); r.set(m.ops[b].slice(y * 56, y * 56 + 56), 8); }
        else if (patch && a === 6) m.ops[b].set(dados.slice(0, 8), x * 8);
        else if (patch && a === 7) { const tempo = performance.now() / 1000; for (let i = 0; i < 18; i++) { const l = b * 18 + i, [ef, , br, cor, R, G, B] = m.luz, f = br / 6, on = ef === 1 ? 1 : 0.5 + 0.5 * Math.sin(tempo * 3 + l / 5); if (l < 61) r.set(((cor & 15) === 7 ? [Math.max(0, Math.sin(tempo + l / 8)), Math.max(0, Math.sin(tempo + l / 8 + 2.1)), Math.max(0, Math.sin(tempo + l / 8 + 4.2))].map((v) => v * 255) : [R, G, B]).map((v) => Math.round(v * f * on)), 8 + i * 3); } }
        else if (patch && a === 8) { if (x) m.blocos[b] ??= [...m.luz]; else { if (b === m.perfil && m.blocos[b]) m.luz = m.comum ?? m.luz; m.blocos[b] = null; } if (b === m.perfil && x) m.comum ??= [...m.luz]; }
        else if (patch && a === 9) r.set(m.avisos[b], 8);
        else if (patch && a === 10) m.avisos[b].set(dados.slice(0, 32));
        else if (patch && a === 11) hid.tocou = b;
        else if (patch && a === 12) r.set(m.caps.slice(b * 4, b * 4 + 4), 8);
        else if (patch && a === 13) m.caps.set(dados.slice(0, 4), b * 4);
        else if (patch && a === 14) r.set(m.mouse, 8);
        else if (patch && a === 15) m.mouse = [...dados.slice(0, 3)];
        else if (patch && pro && a === 17) r.set(m.vagas, 8);
        else if (patch && pro && a === 18) m.vagas.set(dados.slice(0, 6), b * 6);
      } else if (c === 0x90) r = (patch ? m.camadas[m.perfil][a * 2 + b] : m.fn[fun60 ? a * 2 + b : gen2 ? b : a]).slice((gen2 ? y ?? 0 : b) * 64).slice(0, 64);
      else if (c === (gen2 ? 0x84 : 0x85)) r = [c, bruto];
      else if (c === (gen2 ? 0x86 : 0x91)) r = gen2 ? [c, m.debounce] : [c, 0, m.debounce];
      else if (c === (gen2 ? 0x91 : 0x92)) r = gen2 ? [c, 0, 0, 0, 0, 0, 0, 0, ...m.repouso] : [c, ...m.repouso];
      else if (gen2 && c === 0xe6) r = zero || fun60 ? [c, 0, 0, 0, 0, 0, 0] : [c, 0xaa, 0, 0, 1, 1, 1];
      else if (gen2 && c === 0x83) r = [c, 0, m.polling];
      else if (c === 0x89) r = fun ? [...p.slice(0, 1), ...m.op2.slice(0, 4), ...p.slice(5)] : gen2 ? [c, ...m.op2] : m.mapas[quatro ? a : a * 4].slice(b * 64, b * 64 + 64);
      else if (c === 0x8a) r = gen2 ? m.mapas[a * 4 + (mag ? y : 0)].slice(x * 64, x * 64 + 64) : jeito === 'duvida' ? lisa(base).slice(0, 64) : Array(64).fill(255);
      else if (!gen2 && c === 0x80) r = [c, 2, quatro ? 2 : 1];
      else if (!gen2 && c === 0x86) r = [c, 0, ...m.opcoes];
      else if (quatro && c === 0x9d) r = [c, 3];
      else if (mag && c === 0xe5) {
        if (a === 8) r = b === 0 ? aj[8][x] : null;
        else if (a === 254) { m.cal ||= Array(128).fill(0); if (hid.apertar && m.calibrando) for (let i = 0; i < 126; i++) if (base[i][2] || base[i][0]) m.cal[i] = hid.apertar(i) ? 330 : m.cal[i]; r = m.cal.slice(x * 32, x * 32 + 32).flatMap((v) => [v & 255, v >> 8]); }
        else r = larga(a) ? aj[a].slice(x * 32, x * 32 + 32).flatMap((v) => [v & 255, v >> 8]) : aj[a].slice(x * 64, x * 64 + 64);
      }
      if (r) { ultima = (zero || he65 || fun60) && r[0] === c && ![0x8f, 0x8a, 0x90, 0xe5, 0x8b].includes(c) ? p.slice() : zeros(64); ultima.set(r); return; }
      if (c & 0x80 || jeito === 'surdo') return; // comando desconhecido: fica a resposta anterior, como no teclado de verdade
      // gravações
      if (pro && c === 0xc5) return;
      if (pro && c === 0x7f && a === 0x55 && b === 0xaa && x === 0x55 && y === 0xaa) return paraBoot();
      if (c === 7) { m.luz = [...p.slice(1, 8)]; if (m.blocos[m.perfil]) m.blocos[m.perfil] = [...m.luz]; else m.comum = [...m.luz]; }
      else if (c === 8) m.lado = [...p.slice(1, 8)];
      else if (c === 0x17) { if (!fun) m.auto = a; }
      else if (c === 0x0c) (fun60 ? m.imagens[a] : m.cores).set(dados.slice(0, gen2 ? y : 56).slice(0, 384 - (gen2 ? x : y) * 56), (gen2 ? x : y) * 56);
      else if (c === (gen2 ? 4 : 5)) { m.perfil = quatro ? a >> 2 : a; if (patch) { m.comum ??= [...m.luz]; m.luz = [...(m.blocos[m.perfil] ?? m.comum)]; } }
      else if (c === (gen2 ? 6 : 0x11)) m.debounce = gen2 ? a : b;
      else if (c === (gen2 ? 0x11 : 0x12)) m.repouso = [...dados.slice(0, 8)];
      else if (c === (gen2 ? 0x0b : 0x16)) { if (b === 0 && y) m.macros[a].fill(0); m.macros[a].set(dados.slice(0, Math.min(56, 256 - b * 56)), b * 56); }
      else if (c === (gen2 ? 1 : 2)) { fabrica(); proprio(); }
      else if (gen2 && c === 3) m.polling = b;
      else if (gen2 && c === 9) m.op2 = fun60 ? [m.op2[0], b, x, y, 0, 0, 0, 0] : fun ? [a, b, x, y, 0, 0, 0, 0] : [a, b, x, y, z, w, dados[0], dados[1]];
      else if (mag && gen2 && c === 0x1c) (hid.cal ||= []).push('min' + a);
      else if (mag && gen2 && c === 0x1e) { hid.cal.push('max' + a); m.calibrando = !!a; if (a) m.cal = Array(128).fill(0); }
      else if (!gen2 && c === 6) m.opcoes = [b, x, y];
      else if (gen2 && c === 0x0a) m.mapas[a * 4 + (mag ? w : 0)].set(dados.slice(0, 4), b * 4);
      else if (gen2 && c === 0x10) (patch ? m.camadas[m.perfil][a * 2 + b] : m.fn[fun60 ? a * 2 + b : b]).set(dados.slice(0, 4), x * 4);
      else if (!gen2 && c === 0x13 && jeito !== 'lote') m.mapas[quatro ? a : a * 4].set(dados.slice(0, 4), b * 4);
      else if (!gen2 && c === 0x15 && jeito !== 'lote') m.fn[a].set(dados.slice(0, 4), b * 4);
      else if (!gen2 && (c === 9 || c === 0x10) && b === 0xf8) (c === 9 ? m.mapas[quatro ? a : a * 4] : m.fn[a]).set(dados, y * 56);
      else if (mag && c === 0x65 && b === 0) { if (a === 8) aj[8][x] = [...dados.slice(0, 4)]; else aj[a][x] = larga(a) ? dados[0] | (dados[1] << 8) : dados[0]; }
      else if (mag && gen2 && c === 0x1b) { clearInterval(vivo); vivo = null; if (a) { let t = 0; vivo = setInterval(() => { t++; const v = Math.max(0, Math.round(340 * Math.sin(t / 12))); const e = new Event('inputreport'); e.reportId = 5; e.data = new DataView(Uint8Array.from([0x1b, v & 255, v >> 8, 9]).buffer); devs.find((d) => d.collections[0].usage === 1 && d.collections[0].usagePage === 0xffff)?.dispatchEvent(e); }, 30); } }
      hid.vivo = !!vivo;
    }
    async receiveFeatureReport() { return new DataView(ultima.slice().buffer); }
  }
  // gravação do FUN60 Pro: some e volta como 3151:502A; o que chega é conferido como o bootloader confere
  const url = new URLSearchParams(location.search), falha = url.get('falha'), g = { blocos: [], falhou: false };
  class Boot extends EventTarget {
    vendorId = 0x3151; productId = 0x502a; productName = 'USB Keyboard'; opened = false; collections = [{ usagePage: 0xff01, usage: 1, featureReports: [{ reportId: 0 }] }]; r = zeros(64);
    async open() { this.opened = true; } async close() { this.opened = false; }
    async sendFeatureReport(n, p) {
      if (!this.opened || g.fora) throw new Error('Failed to write the feature report.');
      p = new Uint8Array(p);
      if (g.falta) { g.blocos.push(p); g.falta--; if (falha === 'cabo' && !g.falhou && g.blocos.length === 900) { g.falhou = g.fora = true; setTimeout(() => { g.fora = false; g.falta = 0; }, 1000); } return; }
      if (p[0] === 0xba && p[1] === 0xc0) { g.falta = p[2] | p[3] << 8; g.tam = p[4] | p[5] << 8 | p[6] << 16; g.blocos = []; this.r = zeros(64); this.r.set([0xab, 0xc0, p[2], p[3]]); return; }
      if (p[0] !== 0xba || p[1] !== 0xc2) return;
      const s = g.blocos.reduce((v, b) => v + b.reduce((y, x) => y + x, 0), 0) & 0xffffff, certo = s === (p[4] | p[5] << 8 | p[6] << 16) && !(falha === 'soma' && !g.falhou);
      if (!certo) g.falhou = true;
      this.r = zeros(64); this.r.set([0xab, 0xc2, p[2], p[3], certo ? 0x55 : 0xaa]);
      if (certo) { hid.gravado = g; setTimeout(() => { if (falha === 'sumiu') { devs.length = 0; return; } patch = s !== 8962758; fabrica(); proprio(); devs.splice(0, 9, ...normais); }, 400); }
    }
    async receiveFeatureReport() { return new DataView(this.r.slice().buffer); }
  }
  const boot = new Boot(), paraBoot = () => { for (const d of devs) d.opened = false; devs.length = 0; setTimeout(() => { devs.push(boot); g.pedir = falha === 'permissao'; }, 700); };
  const sim = criarHidSimulado(), devs = [new Dev(1, 6), ...(gen2 ? [new Dev(0xffff, 1, false)] : []), new Dev(0xffff, 2), ...(jeito === 'v2' ? [new Dev(0xffb0, 1)] : [])];
  hid.teclaPerfil = (n, avisa = true) => { m.perfil = n; if (avisa && gen2) { const e = new Event('inputreport'); e.reportId = 5; e.data = new DataView(Uint8Array.from([1, n, 0, 0]).buffer); devs[1].dispatchEvent(e); } }; // trocar de perfil pela tecla; o formato do aviso é inventado
  const normais = [...devs]; if (pro && url.has('recuperar')) devs.splice(0, 9, boot);
  hid.getDevices = async () => (g.pedir ? [] : [...devs]); hid.requestDevice = async () => { g.pedir = false; return [...devs]; }; hid.est = sim.est;
  return hid;
}
