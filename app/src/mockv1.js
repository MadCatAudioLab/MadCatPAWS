// Teclado simulado da família antiga (?demo&v1). Mapa de fábrica lido no firmware 1.1.1 do WIN 60 HE MAX; os outros valores são inventados.
// ?v1=dupla (também oferece FFB0) · mudo (FFA0 que não responde) · soma (resposta corrompida) · nova (FFA0 muda + FFB0 da v2) · recusa (recusa as leituras em lote)
import { criarHidSimulado } from './mockgravacao.js';
import { soma } from './v1.js';
const MAPA = [[], [41, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42], [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49], [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 0, 40], [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229], [224, 227, 226, 0, 0, 0, 44, 0, 0, 230, 101, 228, 1]];
export function criarHidV1(jeito = new URLSearchParams(location.search).get('v1')) {
  const hid = new EventTarget(); hid.enviados = [];
  class Dev extends EventTarget {
    vendorId = 0x1ca2; productId = 0x1902; productName = 'WIN 60 HE MAX'; opened = false;
    constructor(pagina) { super(); this.collections = [{ usagePage: pagina, usage: 1 }]; }
    async open() { this.opened = true; }
    async close() { this.opened = false; }
    async sendReport(_, p) {
      if (!this.opened) throw new Error('Failed to write the report.');
      p = new Uint8Array(p); hid.enviados.push([this.collections[0].usagePage, ...p]);
      if (this.collections[0].usagePage !== 0xffa0 || jeito === 'mudo' || jeito === 'nova') return;
      const cmd = p[2], q = p.slice(4, 4 + p[1]); let d = null, r = cmd | 0x80;
      if (cmd === 1) { d = new Uint8Array(55); d.set([0, 0x02, 0x19, 0x02, 0x0a, 0, 2, 0]); d.set(new TextEncoder().encode('SIMULADO00000001'), 9); d.set(new TextEncoder().encode('App V1.1.1'), 26); d.set(new TextEncoder().encode('Jan 20 2025'), 43); }
      if (cmd === 0) d = { 1: [0, 1, 0x09, 1], 33: [0, 33, 1], 37: [0, 37, 10, 100, 0, 0xac, 0x0d], 38: [0, 38, ...new TextEncoder().encode('WIN 60 HE MAX')], 80: [0, 80, 0], 112: [0, 112, 1] }[q[0]];
      if (cmd === 41) d = [0, 0, 0, 0x08, 0x07, 0, 0, 0, 0, 0];
      if (cmd === 24) { d = Array(44).fill(0); d.splice(37, 4, 1, 80, 3, 2); }
      if (cmd === 43) d = [0, q[1], ...Array.from({ length: 21 }, (_, c) => MAPA[q[1]][c] ?? 0), q[2], ...Array.from({ length: 21 }, (_, c) => MAPA[q[2]][c] ?? 0)];
      if (cmd === 35 && !(jeito === 'recusa' && q.length > 5)) { d = [0]; for (let i = 1; i + 3 < q.length; i += 4) { const [t, f] = [q[i], q[i + 1]], v = f === 0 ? (t === 1 ? 61441 : t) : f < 4 ? (f === 1 && t >= 30 && t < 34 ? [61704, 61705, 61706, 61708][t - 30] : 1) : { 8: t === 4 ? 0x20 : t === 26 ? 0x10 : 0, 4: 1200, 20: 300, 21: 250, 22: 0, 23: 0 }[f]; d.push(t, f, v & 255, v >> 8); } }
      if (!d) { d = [1, cmd]; r = 255; }
      const b = new Uint8Array(64); b.set([0x5c, d.length, r, soma(d.length, r, d.at(-1)) ^ (jeito === 'soma' ? 1 : 0), ...d]);
      queueMicrotask(() => { const e = new Event('inputreport'); e.reportId = 0; e.data = new DataView(b.buffer); this.dispatchEvent(e); });
    }
  }
  const devs = [...(jeito === 'dupla' || jeito === 'nova' ? [new Dev(0xffb0)] : []), new Dev(0xffa0)];
  hid.getDevices = async () => devs; hid.requestDevice = async () => devs; hid.est = criarHidSimulado().est;
  return hid;
}
