// Teclado simulado da família antiga (?demo&v1). Mapa de fábrica lido no firmware 1.1.1 do WIN 60 HE MAX; os outros valores são inventados.
// ?v1=dupla (também oferece FFB0) · mudo (FFA0 que não responde) · soma (resposta corrompida) · nova (FFA0 muda + FFB0 da v2) · recusa (recusa as leituras em lote) · surdo (aceita gravar, mas não muda) · paws (firmware modificado v18, sobre a 1.1.4, reconhecido sozinho; &fw=8 = a v8) · win68 (WIN 68 HE MAX de fábrica) · paws68 (WIN 68 HE MAX com o firmware modificado v9)
// No Console, __teclaPerfil(0 a 3) = trocar de perfil pela tecla.
import { criarHidSimulado } from './mockgravacao.js';
import { soma } from './v1.js';
import { MODELOS_V1 } from './v1modelos.js';
import { gravacaoV1 } from './mockv1gravacao.js';
const MAPA = [[], [41, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42], [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49], [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 0, 40], [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229], [224, 227, 226, 0, 0, 0, 44, 0, 0, 230, 101, 228, 1]];
const MAPA68 = [[], [...MAPA[1], 73], [...MAPA[2], 76], [...MAPA[3], 75], [...MAPA[4], 82, 78], [224, 227, 226, 0, 0, 0, 44, 0, 0, 230, 1, 228, 80, 81, 79]];
export function criarHidV1(jeito = new URLSearchParams(location.search).get('v1')) {
  const w68 = jeito === 'win68' || jeito === 'paws68', paws = jeito === 'paws' || jeito === 'paws68', v8 = new URLSearchParams(location.search).get('fw') === '8', modelo = MODELOS_V1[w68 ? 100800769 : 167909634], mapa = w68 ? MAPA68 : MAPA, nomeUsb = modelo.nome;
  const ordemLed = [1, 2, 3, 4, 5].flatMap((l) => { const k = mapa[l].map((t, c) => (t ? l * 21 + c : 0)).filter(Boolean); return (l & 1) === modelo.ledInverso ? k.reverse() : k; });
  let fase = 0, ultima = 0; // onda da luz simulada
  let trocou = -1e9; // hora da última troca de perfil, para a indicação
  const hid = new EventTarget(); hid.enviados = [];
  const AVANCADOS = { 38: 1, 39: 2, 36: 3, 37: 4, 40: 5, 44: 8, 45: 9 }, avancadas = new Map(), cores = new Map(), macros = new Map(), ajustes = new Map(), mem = new Map(), luz = Array(45).fill(0); let perfil = 1, win = 1, trava = 0, geral = [0, 0, 0, 0x08, 0x07, 0, 0, 0, 0, 0];
  luz.splice(5, 28, ...Array(28).fill(0).map((_, i) => (i * 9) & 255)); luz.splice(37, 7, 0x11, 80, 3, 2, 10, 4, 6);
  const v18 = paws && !v8, quanto = [100, 100, 100], nomes = ['', '', '', '']; luz[43] = 0; luz[44] = 255; // paws = a v18, sobre a 1.1.4; &fw=8 = a v8, sobre a 1.1.1
  hid.mem = mem; hid.luz = luz;
  const lugar = (t) => { for (let l = 1; l < 6; l++) { const c = mapa[l].indexOf(t); if (c >= 0) return [l - 1, c]; } return [0, 0]; }, fab = (t, f) => { const [l, c] = lugar(t), v = modelo.fabrica[f]?.[l]?.[c] ?? 1; return paws && (v === 0xf101 || v === 0xf102) ? 0 : v; };
  const valor = (t, f) => mem.get(`${perfil}-${t}-${f}`) ?? (w68 && f < 4 ? fab(t, f) : f === 0 ? (t === 1 ? 61441 : t) : f < 4 ? (f === 1 && t >= 30 && t < 34 ? [61704, 61705, 61706, 61708][t - 30] : 1) : { 8: t === 4 ? 0x20 : t === 26 ? 0x13 : 0, 4: 1200, 20: 300, 21: 250, 22: 0, 23: 0, 25: 0 }[f]);
  // indicação de perfil, simplificada: 2 s piscando nas teclas escolhidas, ou na tecla 1 a 4 do perfil, se "Mostrar com luz" estiver ligado
  const aj = (i) => ajustes.get(`aj-${perfil}-${i}`) ?? [0, 0, 0, 0];
  function indica(led) {
    const c = aj(3), dt = performance.now() - trocou, k = ordemLed[led]; if (!(c[3] & 1) || (dt > 2000 && !(c[3] & 2))) return null;
    const m = [5, 6, 7, 8].map(aj), nela = m.flat().some(Boolean) ? m[k >> 5][(k & 31) >> 3] >> (k & 7) & 1 : k === 22 + perfil;
    return !nela ? null : dt % 400 < 200 || dt > 2000 ? [c[2] >> 2, c[1] >> 2, c[0] >> 2] : [0, 0, 0];
  }
  hid.teclaPerfil = (n) => { if (perfil !== n) trocou = performance.now(); perfil = n; };
  if (typeof window !== 'undefined') window.__teclaPerfil = hid.teclaPerfil;
  class Dev extends EventTarget {
    vendorId = 0x1ca2; productId = w68 ? 0x1901 : 0x1902; opened = false; vivo = true;
    constructor(pagina) { super(); this.collections = [{ usagePage: pagina, usage: 1 }]; }
    async open() { if (!this.vivo) throw new Error('Failed to open the device.'); this.opened = true; }
    async close() { this.opened = false; }
    get productName() { return grava?.est.boot ? 'Spark IAP Device' : nomeUsb; }
    async sendReport(_, p) {
      if (!this.opened) throw new Error('Failed to write the report.');
      p = new Uint8Array(p); hid.enviados.push([this.collections[0].usagePage, ...p]);
      if (this.collections[0].usagePage !== 0xffa0 || jeito === 'mudo' || jeito === 'nova') return;
      const g = grava?.responder(p); if (g === null) return;
      const cmd = g ? g[0] : p[2], q = p.slice(4, 4 + p[1]); let d = g?.[1] ?? null, r = cmd | 0x80;
      if (cmd === 1) { d = new Uint8Array(55); d.set(w68 ? [0, 0x01, 0x19, 0x02, 0x06, 0, 2, 0] : [0, 0x02, 0x19, 0x02, 0x0a, 0, 2, 0]); d.set(new TextEncoder().encode('SIMULADO00000001'), 9); d.set(new TextEncoder().encode(v18 ? 'App V1.1.4' : 'App V1.1.1'), 26); d.set(new TextEncoder().encode('Jan 20 2025'), 43); if (grava?.est.boot) { d[7] = 255; d.set(new TextEncoder().encode('Boot V1.0.0'), 26); } if (grava?.outra()) d[1] = 9; }
      if (cmd === 0 && q[0] === 112 && q[1] < 4) { if (perfil !== q[1]) trocou = performance.now(); perfil = q[1]; }
      if (cmd === 0 && !paws && (q[0] === 48 || q[0] === 49)) win = q[0] === 48 ? 1 : 0; // o firmware modificado responde e fica sempre em Windows
      if (cmd === 0 && q[0] === 32 && q[1] !== 255) trava ^= 1;
      if (cmd === 0 && q[0] === 17) { mem.clear(); macros.clear(); ajustes.clear(); perfil = 0; }
      if (cmd === 0) d = { 1: [0, 1, v18 ? 0x09 : w68 ? 0x06 : 0x04, 1], 12: [0, 12, 1], 13: [0, 13, 1], 17: [0, 17, 1], 48: [0, 48, 1], 49: [0, 49, 1], 32: [0, 32, trava], 33: [0, 33, win], 118: [0, 118, 0, 11, 0, 1, 0, 14, 0, 3, 0], 37: [0, 37, 10, 100, 0, 0xac, 0x0d], 38: [0, 38, ...new TextEncoder().encode(nomeUsb)], 80: [0, 80, 0], 112: [0, 112, perfil] }[q[0]];
      if (cmd === 0 && v18 && q[0] === 68) { if (q[1] <= 100) quanto.splice(0, 3, ...q.slice(1, 4)); d = [0, 68, ...quanto]; }
      if (cmd === 0 && v18 && q[0] === 70) { if (q[1] === 1) nomes[q[2]] = new TextDecoder().decode(q.slice(4, 4 + q[3])); const b = new Uint8Array(50); b.set(new TextEncoder().encode(nomes[q[2]]).slice(0, 49)); d = [0, 70, q[1], q[2], 50, ...b]; }
      if (cmd === 41) { if (q[0] === 1 && jeito !== 'surdo') geral = [0, 0, 0, ...q.slice(3, 9), 0]; d = geral; }
      if (cmd === 24) { if (q[0] === 1 && jeito !== 'surdo') for (let i = 1; i < q.length; i++) luz[i] = q[i]; d = luz.slice(0, v18 ? 45 : 44); }
      if (cmd === 43) d = [0, q[1], ...Array.from({ length: 21 }, (_, c) => mapa[q[1]][c] ?? 0), q[2], ...Array.from({ length: 21 }, (_, c) => mapa[q[2]][c] ?? 0)];
      if (cmd === 35 && !(jeito === 'recusa' && q.length > 5)) { d = [0]; for (let i = 1; i + 3 < q.length; i += 4) { const [t, f] = [q[i], q[i + 1]]; if (q[0] === 1 && jeito !== 'surdo') mem.set(`${perfil}-${t}-${f}`, q[i + 2] | (q[i + 3] << 8)); const v = valor(t, f); d.push(t, f, v & 255, v >> 8); } }
      if (AVANCADOS[cmd]) { // funções avançadas: guarda o que foi gravado e liga o modo na tecla (nas duas, quando é par)
        const par = cmd === 44 || cmd === 45, alvo = par ? [q[1], q[2]] : [q[1]];
        if (q[0] === 1 && jeito !== 'surdo') for (const t of alvo) { avancadas.set(`${cmd}-${t}`, [...q.slice(1)]); mem.set(`${perfil}-${t}-8`, (valor(t, 8) & 0xf0) | AVANCADOS[cmd]); }
        d = [0, ...(avancadas.get(`${cmd}-${q[1]}`) ?? [q[1]]), ...Array(20).fill(0)].slice(0, 21);
      }
      if (cmd === 32) { const o = q[1] | (q[2] << 8); if (q[0] === 1) macros.set(o, [...q.slice(4)]); d = [0, q[1], q[2], q[3], ...(macros.get(o) ?? [])]; }
      if (cmd === 33) { const k = `${perfil}-${q[1]}`; if (q[0] === 1 && jeito !== 'surdo') macros.set(k, [...q.slice(1)]); d = [0, ...(macros.get(k) ?? [q[1], 0, 0, 0, 0, 0, 0, 0, 0, 0])]; }
      if (cmd === 60 && paws) { const k = `${q[0] > 1 ? 'mt' : 'aj'}-${q[0] < 2 && q[1] >= 16 && q[1] < 32 ? 'geral' : perfil}-${q[1] > 0x7f && q[1] < 0x90 && q[0] < 2 ? q[1] & 63 : q[1]}`; if (q[0] & 1) ajustes.set(k, [...q.slice(2, 6)]); d = [q[0], q[1], ...(q[0] === 0 && q[1] === 0x40 ? [v8 ? 8 : 18, 0xff, v8 ? 0x7f : 0xff, 0] : ajustes.get(k) ?? [0, 0, 0, 0]), 0x4d]; }
      if (cmd === 62 && paws) { // uma onda colorida que anda, só para ver a tela
        const agora = Math.floor(performance.now() / 20) * 20, ritmo = [900, 600, 400, 260, 170, 110][Math.min(5, luz[40])]; fase += (agora - (ultima || agora)) / ritmo; ultima = agora; // obedece à Velocidade; a fase acumulada evita salto ao mudar
        const x = (n, f) => (hid.dormindo ? 0 : 1) * Math.round(31 * (1 + Math.sin((luz[37] & 2 ? -fase : fase) + n / 5 + f)) * (luz[37] & 1));
const cor = (i) => (i < modelo.leds ? indica(i) ?? [0, 2.1, 4.2].map((f) => x(i, f)) : [0, 0, 0]);
        if (!v8) { // o quadro inteiro, em 4 pacotes, com número, hora e idade
          const n = modelo.leds * 3 + 7, b = new Uint8Array(256); b.set([0x5c, n, r, soma(n, r, 0x4d), agora / 20, luz[37], 4, agora, agora >> 8, performance.now() - agora, ...Array.from({ length: modelo.leds }, (_, i) => cor(i)).flat(), 0x4d]);
          for (let o = 0; o < 256; o += 64) { const p4 = b.slice(o, o + 64); queueMicrotask(() => { const e = new Event('inputreport'); e.reportId = 0; e.data = new DataView(p4.buffer); this.dispatchEvent(e); }); }
          return;
        }
        d = [q[0], luz[37], 4, ...Array.from({ length: 18 }, (_, i) => cor(q[0] + i)).flat(), 0x4d];
      }
      if (cmd === 42) { d = [0]; for (let i = 1; i + 3 < q.length; i += 4) { if (q[0] === 1 && jeito !== 'surdo') cores.set(q[i], q.slice(i + 1, i + 4)); d.push(q[i], ...(cores.get(q[i]) ?? [0, 0, 0])); } }
      if (cmd === 18) { const b = new Uint8Array(132); b.set([0x5c, 128, r, soma(128, r, 0), 0, q[1]]); hid.aoVivo?.(q[0], q[1], b); for (let o = 0; o < 192; o += 64) { const x = new Uint8Array(64); x.set(b.slice(o, o + 64)); queueMicrotask(() => { const e = new Event('inputreport'); e.reportId = 0; e.data = new DataView(x.buffer); this.dispatchEvent(e); }); } return; }
      if (!d || (grava?.est.boot && !g && cmd !== 1)) { d = [1, cmd]; r = 255; }
      const b = new Uint8Array(64); b.set([0x5c, d.length, r, soma(d.length, r, d.at(-1)) ^ (jeito === 'soma' ? 1 : 0), ...d]);
      for (let vez = 0; vez < (g?.[2] ?? 1); vez++) queueMicrotask(() => { const e = new Event('inputreport'); e.reportId = 0; e.data = new DataView(b.buffer); this.dispatchEvent(e); });
    }
  }
  const grava = new URLSearchParams(location.search).has('gravador') ? gravacaoV1(hid, () => new Dev(0xffa0), (tipo, dev) => hid.dispatchEvent(Object.assign(new Event(tipo), { device: dev }))) : null;
  const devs = [...(jeito === 'dupla' || jeito === 'nova' ? [new Dev(0xffb0)] : []), new Dev(0xffa0)];
  if (grava) { hid.dev = devs[0]; hid.getDevices = async () => (hid.dev && grava.est.permitido ? [hid.dev] : []); hid.requestDevice = async () => { grava.est.permitido = true; return hid.dev ? [hid.dev] : []; }; hid.grava = grava.est; }
  else { hid.getDevices = async () => devs; hid.requestDevice = async () => devs; }
  hid.est = criarHidSimulado().est;
  return hid;
}
