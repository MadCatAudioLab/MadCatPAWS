// Teclado MADLIONS/FGG simulado, com memória (?demo&fgg). Formatos da documentação pública (madlions-control, MIT); os valores são inventados.
// ?fgg=60 (MAD60 HE, 5 x 14) · mudo · surdo (não grava) · versao (protocolo desconhecido) · coluna (modelo de 14 colunas que responde como 15) · mix (MIX68, em milésimos) · avisos (manda avisos soltos no meio) · cego (não informa parte das funções) · lateral (NANO68 desta família, com luz lateral) · smart (MAD Smart, 5 x 6) · nano e fire (outro protocolo, arbiter.js) · vgn (FLASH68, quatro perfis, vgn.js) · iso e iso1 (MAD60 ISO, com o Enter na linha 2 ou na 1) · boot (já no modo de gravação)
// O modo de gravação simulado confere a soma, a ordem e os endereços de cada pacote e junta o que recebeu em hid.gravado.
import { PADRAO } from './vgn.js';
const L65 = [[41, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42, 73], [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49, 76], [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 0, 40, 75], [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229, 82, 78], [224, 227, 226, 0, 0, 0, 44, 0, 0, 230, 0x5221, 228, 80, 81, 79]];
const L60 = [...L65.slice(0, 3).map((l) => l.slice(0, 14)), [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 0, 229], [224, 227, 226, 0, 0, 0, 44, 0, 0, 0, 230, 0x5221, 101, 228]];
const L60B = [...L60.slice(0, 3), [0, 225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229], [224, 227, 226, 0, 0, 0, 44, 0, 0, 230, 101, 228, 0x5221, 0]].map((l) => [...l, 0]);
const MIX = [...L65.slice(0, 2), [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 0, 52, 40, 75], [225, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229, 0, 82, 78], [224, 227, 226, 0, 0, 44, 0, 0, 0, 230, 0x5221, 228, 80, 81, 79]];
export function criarHidFgg(jeito = new URLSearchParams(globalThis.location?.search).get('fgg'), pid) {
  if (['nano', 'fire'].includes(jeito)) return criarHidArb(jeito);
  if (jeito === 'vgn') return criarHidVgn();
  const iso = /^iso/.test(jeito ?? ''), hid = new EventTarget(), sessenta = jeito === '60' || iso, smart = jeito === 'smart', cols = smart ? 6 : sessenta ? 14 : 15, mix = jeito === 'mix', base = iso ? L60.map((l, r) => l.map((v, c) => (r === 2 && c === 12 ? 50 : r === 3 && c === 1 ? 100 : c === 13 && (r === 1 || r === 2) ? (r === (jeito === 'iso1' ? 1 : 2) ? 40 : 0) : v))) : smart ? [[41, 58, 59, 0, 0, 127], [0, 4, 5, 6, 0, 0], [0, 0, 7, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0x5221, 0, 0, 0, 0]] : sessenta ? L60 : mix ? MIX : jeito === 'coluna' ? L60B : L65, k = mix ? 10 : 1, n = 5 * cols;
  hid.enviados = []; hid.desconhecidos = []; hid.calibradas = new Set(Array.from({ length: n }, (_, i) => i));
  const par = (v) => [(v >> 8) & 255, v & 255];
  const m = {
    mapa: Array.from({ length: 4 }, (_, c) => base.flatMap((l, r) => l.flatMap((x, i) => par(c % 2 === 0 ? (c === 2 && x === 0x5221 ? 0x5223 : x) : r === 0 && i > 0 && i < 13 ? 57 + i : x ? 1 : 0)))).flat(),
    curso: Array.from({ length: n }, () => 150 * k), rt: Array.from({ length: n }, () => [0, ...par(50 * k), ...par(50 * k)]),
    luz: [2, 0, 128, 0, 90, 255, 180], cores: Array.from({ length: n }, () => [0, 0, 0]), opcoes: [0, 0, 0, 0, 1], morta: [...par(10 * k), ...par(10 * k)], jogo: [0], fundo: [0], lateral: jeito === 'lateral' ? [1, 1, 80, 20, 0, 90, 255] : Array(7).fill(0),
    macros: Array(1024).fill(0), av: Array.from({ length: 32 }, () => Array(11).fill(0)), dks: Array.from({ length: 32 }, () => Array(16).fill(0)), td: Array.from({ length: 32 }, () => [0, 0, 0, 0, 0, 200]), salvo: 0,
  };
  hid.mem = m; hid.cols = cols;
  function responder(p) {
    const [c, a, b] = p, r = [...p], grava = jeito !== 'surdo';
    const por = (i, ...v) => { v.forEach((x, k) => { if (i + k < 32) r[i + k] = x; }); return r; };
    if (c === 1) return por(1, 0, jeito === 'versao' ? 12 : 9);
    if (c === 0x11) return por(1, 4);
    if (c === 0x0c) return por(1, 16);
    if (c === 0x0d) return por(1, ...par(m.macros.length));
    if (c === 4) return por(4, ...m.mapa.slice(((a * 5 + b) * cols + p[3]) * 2, ((a * 5 + b) * cols + p[3]) * 2 + 2));
    if (c === 5) { if (grava) m.mapa.splice(((a * 5 + b) * cols + p[3]) * 2, 2, p[4], p[5]); return r; }
    if (c === 0x12 || c === 0x0e) return por(4, ...(c === 0x12 ? m.mapa : m.macros).slice(a << 8 | b, (a << 8 | b) + p[3]));
    if (c === 0x13 || c === 0x0f) { if (grava) (c === 0x13 ? m.mapa : m.macros).splice(a << 8 | b, p[3], ...p.slice(4, 4 + p[3])); return r; }
    if (c === 8 && a === 0x41) return por(2, ...m.luz);
    if (c === 8 && a === 0x45) return por(5, ...m.cores.slice(b * cols + p[3], b * cols + p[3] + p[4]).flat());
    if (c === 7 && a === 0x41) { if (grava && p[8] <= 210) m.luz = p.slice(2, 9); return r; }
    if (c === 7 && a === 0x42) { if (grava) for (let i = 0; i < p[4]; i++) m.cores[b * cols + p[3] + i] = p.slice(5 + i * 3, 8 + i * 3); return r; }
    if (c === 0xfe && a === 0x0d) { if (b === 2 && grava) m.td[p[3]] = p.slice(4, 10); return b === 1 ? por(4, ...m.td[p[3]]) : r; }
    if ((c === 2 || c === 3) && a === 0x96) {
      if (b === 0 && c === 2) return por(5, 1, 6);
      const de = p[5] << 8 | p[6], q = p[7], lote = { 0x0d: [m.curso, 2], 0x0e: [m.rt, 5], 0x17: [Array.from({ length: n }, (_, i) => hid.apertar?.(i) ?? 0), 2], 0x16: [Array(n).fill(2100), 2], 0x1f: [Array(n).fill(0), 1], 0x1c: [Array.from({ length: n }, (_, i) => [...par(2100), ...par(hid.apertar?.(i) ?? 0), hid.calibradas.has(i) ? 1 : 0]), 5] }[b];
      if (lote) {
        const [l, t] = lote;
        if (c === 2) return por(8, ...l.slice(de, de + q).flatMap((v) => (t === 2 ? par(v) : v)));
        if (grava) for (let i = 0; i < q; i++) { const x = p.slice(9 + i * t, 9 + i * t + t); l[de + i] = t === 2 ? x[0] << 8 | x[1] : x; }
        if (p[8] === 2) m.salvo++;
        return r;
      }
      if (b === 0x24 && c === 2) return mix ? por(3, ...[3400, 100, 5, 2500, 5, 5].flatMap(par)) : r;
      const uma = { 0x11: ['opcoes', 5], 0x0b: ['morta', 4], 0x1e: ['jogo', 1], 0x1d: ['fundo', 1], 0x21: ['lateral', 7] }[b];
      if (c === 3 && (b === 0x18 || b === 0x19)) { hid.calibrando = b === 0x18; if (hid.calibrando) hid.calibradas.clear(); return r; }
      if (uma && !(jeito === 'cego' && b !== 0x11)) { if (c === 2) return por(3, ...m[uma[0]]); if (grava) m[uma[0]] = p.slice(3, 3 + uma[1]); return r; }
      if (b === 0x12) { m.salvo++; return r; }
      if (b === 0x20 && p[5] === 1) return por(7, ...m.av[p[6]]);
      if (b === 0x20 && p[5] === 3) { if (grava) m.av[p[6]] = p.slice(7, 18); return r; }
      if (b === 0x0f && p[5] === 1) return por(7, ...m.dks[p[6]]);
      if (b === 0x0f && p[5] === 3) { if (grava) m.dks[p[6]] = p.slice(7, 23); return r; }
    }
    hid.desconhecidos.push([...p]); return [255, ...p.slice(1)];
  }
  class Dev extends EventTarget {
    vendorId = 0x373b; productId = pid ?? (iso ? 0x1202 : sessenta ? 0x1053 : smart ? 0x107d : jeito === 'lateral' ? 0x10a3 : jeito === 'mix' ? 0x1132 : jeito === 'coluna' ? 0x10bc : 0x1058); productName = sessenta ? 'MAD 60 HE' : 'MAD 68 RGB'; opened = false; oninputreport = null;
    collections = [{ usagePage: 0xff60, usage: 0x61, type: 1, children: [], inputReports: [{ reportId: 0, items: [{ reportCount: 32, reportSize: 8 }] }], outputReports: [{ reportId: 0, items: [{ reportCount: 32, reportSize: 8 }] }], featureReports: [] }];
    async open() { this.opened = true; }
    async close() { this.opened = false; }
    async forget() {}
    async sendReport(id, dados) {
      if (!this.opened) throw new Error('Failed to write the report.');
      const p = Array(32).fill(0); [...new Uint8Array(dados.buffer ?? dados)].slice(0, 32).forEach((v, i) => { p[i] = v; });
      hid.enviados.push(p);
      if (jeito === 'mudo') return;
      if (p.slice(0, 4).join() === '150,150,150,152') { this.opened = false; hid.devs = []; setTimeout(() => { hid.devs = [new Boot()]; }, 400); return; }
      const manda = (b) => queueMicrotask(() => { const e = new Event('inputreport'); e.reportId = 0; e.device = this; e.data = new DataView(Uint8Array.from(b).buffer); this.dispatchEvent(e); this.oninputreport?.(e); });
      if (jeito === 'avisos') manda([2, 0x96, 0x14, 1, 2, 3, ...Array(26).fill(0)]);
      const r = responder(p); if (r) manda(r.slice(0, 32));
    }
  }
  // modo de gravação: confere cada pacote como o teclado deveria; depois do 96 volta a ser o teclado
  class Boot extends EventTarget {
    vendorId = 0x373b; productId = 0x2024; productName = 'BOOT'; opened = false; collections = [{ usagePage: 0xff, usage: 1, children: [] }];
    async open() { this.opened = true; hid.gravado = []; hid.erros = []; hid.pag = 0; }
    async close() { this.opened = false; }
    async sendReport(id, dados) {
      const p = [...new Uint8Array(dados.buffer ?? dados)], e32 = (i) => (p[i] << 24 | p[i + 1] << 16 | p[i + 2] << 8 | p[i + 3]) >>> 0;
      if (p.length !== 64 || p[0] !== 0xaa || p.slice(0, 63).reduce((a, b) => a | b, 0) !== p[63]) hid.erros.push('soma');
      if (hid.parar && hid.gravado.length > hid.parar) return;
      if (p[1] === 1) hid.pag = e32(2);
      if (p[1] === 3) { const o = e32(2) - 0x08020000; if (o !== hid.gravado.length || p[6] !== (o % 2048) / 54 || p[7] > 54) hid.erros.push(`bloco ${o}`); hid.gravado.push(...p.slice(9, 9 + p[7])); if (p[8] !== +(hid.gravado.length % 2048 === 0 || p[7] < 50)) hid.erros.push(`fim de página ${o}`); }
      if (p[1] === 0x96) setTimeout(() => { hid.devs = [new Dev()]; }, 200);
      queueMicrotask(() => { const e = new Event('inputreport'); e.reportId = 0; e.device = this; e.data = new DataView(Uint8Array.from(p).buffer); this.dispatchEvent(e); });
    }
  }
  hid.devs = [jeito === 'boot' ? new Boot() : new Dev()];
  hid.getDevices = async () => hid.devs; hid.requestDevice = async () => hid.devs;
  return hid;
}

// família do NANO68: blocos de memória, com o mapa em colunas de 7, como no teclado de verdade (A fica no lugar 9)
function criarHidArb(jeito) {
  const hid = new EventTarget(), z = (n) => Array(n).fill(0), nano = jeito === 'nano'; hid.enviados = []; hid.desconhecidos = [];
  const f = { func: z(64), keys: z(0x800), light: z(0x200), macro: z(0x800), travel: z(0x400), dsk: z(0x300), mt: z(0x100), tgl: z(0x80) }; hid.mem = f;
  [0x50, 0, 0xaa, 0xbb, 1, 0, 0, 0, 3, 60, 2, 0, 0, 0, 0, 90, 255].forEach((v, i) => { f.func[i] = v; }); [2, 40, 2, 0, 0, 60, 126, 255].forEach((v, i) => { f.func[24 + i] = v; });
  for (let k = 0; k < 11; k++) f.macro[k * 2] = 0x40;
  const base = L65.map((l) => [...l]); if (nano) [76, 74, 75, 78].forEach((v, l) => { base[l][14] = v; });
  for (let c = 0; c < 4; c++) for (let i = 0; i < 128; i++) f.keys[c * 512 + i * 3] = 0xff;
  base.forEach((l, r) => l.forEach((v, c) => { if (!v) return; const o = (c * 7 + r) * 3, e = v === 0x5221 ? [0xf0, 0xff, 1] : v >= 224 ? [0x10, 1 << (v - 224), 0] : [0x10, 0, v]; for (const k of [0, 2]) e.forEach((x, j) => { f.keys[k * 512 + o + j] = x; }); if (!r && c && c < 13) [0x10, 0, 57 + c].forEach((x, j) => { f.keys[512 + o + j] = x; }); }));
  for (let i = 0; i < 128; i++) [0xa4, 2, 0x95, 0, 0x1d, 0x3c, 0x1d, 0x3c].forEach((v, k) => { f.travel[i * 8 + k] = v; }); f.def = [...f.keys];
  const G = { 5: 'func', 7: 'def', 8: 'keys', 0x0a: 'light', 0x0c: 'macro', 0xa0: 'travel', 0xa2: 'dsk', 0xa4: 'mt', 0xa6: 'tgl' }, S = { 6: 'func', 9: 'keys', 0x0b: 'light', 0x0d: 'macro', 0xa1: 'travel', 0xa3: 'dsk', 0xa5: 'mt', 0xa7: 'tgl' };
  class Dev extends EventTarget {
    vendorId = 0x373b; productId = nano ? 0x1064 : 0x1047; productName = 'MADLIONS'; opened = false; collections = [{ usagePage: 1, usage: 0, children: [] }];
    async open() { this.opened = true; } async close() { this.opened = false; } async forget() {}
    manda(b) { queueMicrotask(() => { const e = new Event('inputreport'); e.reportId = 0; e.device = this; e.data = new DataView(Uint8Array.from(b).buffer); this.dispatchEvent(e); }); }
    async sendReport(id, dados) {
      if (!this.opened) throw new Error('Failed to write the report.');
      const p = [...new Uint8Array(dados.buffer ?? dados)], c = p[1], n = p[4], a = p[5] | p[6] << 8, r = z(64); hid.enviados.push(p);
      if (p.length !== 64 || p[0] !== 0x55 || (p.slice(4).reduce((x, y) => x + y, 0) & 255) !== p[3]) return void hid.desconhecidos.push(p);
      r[0] = 0xaa; for (let i = 1; i < 8; i++) r[i] = p[i];
      if (c === 3) { const d = [0x10, 1, ...[...'Apr  7 2025,18:22:58'].map((x) => x.charCodeAt(0))]; r[4] = d.length; d.forEach((v, i) => { r[8 + i] = v; }); }
      else if (G[c]) for (let i = 0; i < n; i++) r[8 + i] = f[G[c]][a + i] ?? 0;
      else if (S[c]) for (let i = 0; i < n; i++) { f[S[c]][a + i] = p[8 + i]; r[8 + i] = p[8 + i]; }
      else if (c === 0xa8) { hid.calibrando = true; return; } else if (c === 0xa9) hid.calibrando = false;
      else if (c > 2) hid.desconhecidos.push(p);
      r[3] = r.slice(4).reduce((x, y) => x + y, 0); this.manda(r);
    }
  }
  const d = new Dev(); hid.getDevices = async () => [d]; hid.requestDevice = async () => [d];
  hid.mover = (lugar, mm, ok) => f.func[7] & 8 && d.manda([0xa0, ...f.keys.slice(lugar * 3, lugar * 3 + 3), 8, 52, mm >> 8, mm & 255, 0, 0, ok ? 255 : 1, ...z(53)]); // só no modo de leitura
  return hid;
}

// VGN FLASH68: os mesmos quadros, com quatro perfis em endereços seguidos. Foi com esta memória que o programa oficial da VGN foi conferido (24/12/2026)
function criarHidVgn() {
  const hid = new EventTarget(), z = (n) => Array(n).fill(0); hid.enviados = []; hid.desconhecidos = []; hid.perfil = 0;
  const T = { func: 0x40, keys: 0x800, light: 0x200, macro: 0x800, travel: 0x400, dsk: 0x300, mt: 0x100, tgl: 0x80 }, f = Object.fromEntries(Object.entries(T).map(([k, n]) => [k, z(n * 4)])); hid.mem = f; hid.tamanhos = T;
  for (let p = 0; p < 4; p++) {
    [0x50, 0, 0xaa, 0xbb, 1, 0, 0, 0, 2 + p, 75, 2, 0, 0, 0, 0, 90, 255].forEach((v, i) => { f.func[p * 64 + i] = v; }); [3, 50, 2, 0, 0, 60, 126, 255].forEach((v, i) => { f.func[p * 64 + 24 + i] = v; });
    PADRAO.forEach((m, c) => m.forEach((v, i) => { f.keys[p * 0x800 + c * 0x200 + i] = v; }));
    for (let i = 0; i < 128; i++) [0xa4, 0, 0x95 + p * 10, 0, 0x1d, 0x3c, 0x1d, 0x3c].forEach((v, k) => { f.travel[p * 0x400 + i * 8 + k] = v; });
  }
  const G = { 5: 'func', 8: 'keys', 0x0a: 'light', 0x0c: 'macro', 0xa0: 'travel', 0xa2: 'dsk', 0xa4: 'mt', 0xa6: 'tgl' }, S = { 6: 'func', 9: 'keys', 0x0b: 'light', 0x0d: 'macro', 0xa1: 'travel', 0xa3: 'dsk', 0xa5: 'mt', 0xa7: 'tgl' };
  class Dev extends EventTarget {
    vendorId = 0x391d; productId = 0x2007; productName = 'FLASH68'; opened = false; collections = [{ usagePage: 1, usage: 0, children: [], inputReports: [{ reportId: 0 }], outputReports: [{ reportId: 0 }] }];
    async open() { this.opened = true; } async close() { this.opened = false; } async forget() {}
    manda(b) { queueMicrotask(() => { const e = new Event('inputreport'); e.reportId = 0; e.device = this; e.data = new DataView(Uint8Array.from(b).buffer); this.dispatchEvent(e); this.oninputreport?.(e); }); }
    async sendReport(id, dados) {
      if (!this.opened) throw new Error('Failed to write the report.');
      const p = [...new Uint8Array(dados.buffer ?? dados)], c = p[1], n = p[4], a = p[5] | p[6] << 8, r = z(64); hid.enviados.push(p);
      if (p.length !== 64 || p[0] !== 0x55 || (p.slice(4).reduce((x, y) => x + y, 0) & 255) !== p[3]) return void hid.desconhecidos.push(p);
      r[0] = 0xaa; for (let i = 1; i < 8; i++) r[i] = p[i];
      if (c === 3) [0x10, 1].forEach((v, i) => { r[8 + i] = v; });
      else if (c === 4) r[8] = hid.perfil; else if (c === 0x0e) { hid.perfil = r[8] = p[8]; }
      else if (G[c]) for (let i = 0; i < n; i++) r[8 + i] = f[G[c]][a + i] ?? 0;
      else if (S[c]) for (let i = 0; i < n; i++) { f[S[c]][a + i] = p[8 + i]; r[8 + i] = p[8 + i]; }
      else if (c === 0xa8) { hid.calibrando = true; return; } else if (c === 0xa9) hid.calibrando = false; else hid.desconhecidos.push(p);
      r[3] = r.slice(4).reduce((x, y) => x + y, 0); this.manda(r);
    }
  }
  const d = hid.dev = new Dev(); hid.getDevices = async () => [d]; hid.requestDevice = async () => [d];
  hid.mover = (lugar, mm, ok) => f.func[hid.perfil * 64 + 7] & 8 && d.manda([0xa0, ...f.keys.slice(hid.perfil * 0x800 + lugar * 3, hid.perfil * 0x800 + lugar * 3 + 3), 8, 52, mm >> 8, mm & 255, 0, 0, ok ? 255 : 1, ...z(53)]);
  return hid;
}
