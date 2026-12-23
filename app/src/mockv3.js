// Teclado simulado da terceira família (?demo&v3 = yc500 · ?demo&v3=gen2). Valores inventados.
// ?v3=eco (devolve o próprio pedido) · mudo (não responde) · duvida (as duas perguntas parecem mapa) · fora (modelo fora da lista) · embaralhado (lugares sem fileiras) · v2 (também oferece FFB0)
import { criarHidSimulado } from './mockgravacao.js';
import { montarV3 } from './v3.js';
const F = [[41, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 0, 76], [53, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42, 74], [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49, 75], [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 0, 40, 78], [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229, 82, 77], [224, 227, 226, 0, 0, 0, 44, 0, 0, 230, -1, 0, 80, 81, 79]];
export function criarHidV3(jeito = new URLSearchParams(location.search).get('v3')) {
  const gen2 = jeito === 'gen2', hid = new EventTarget(); hid.enviados = [];
  const base = Array.from({ length: 128 }, (_, i) => { const u = F[i % 6][Math.floor(i / 6)] ?? 0; return u === -1 ? [10, 1, 0, 0] : [0, 0, u, 0]; });
  if (jeito === 'embaralhado') base.splice(0, 128, ...base.map((_, i) => base[(i * 37) % 128]));
  const fn = Array.from({ length: 128 }, () => [0, 0, 0, 0]); fn[1 * 6] = [3, 0, 0xe2, 0]; fn[2 * 6] = [3, 0, 0xea, 0]; fn[3 * 6] = [3, 0, 0xe9, 0]; fn[4 * 6] = [3, 0, 0x92, 1]; fn[1 * 6 + 2] = [9, 0, 0, 0];
  const pagina = (m, i) => m.slice(i * 16, i * 16 + 16).flat();
  let ultima = new Uint8Array(64);
  class Dev extends EventTarget {
    vendorId = 0x3151; productId = gen2 ? 0x5030 : 0x4015; productName = 'Gaming Keyboard'; opened = false;
    constructor(pg, usage) { super(); this.collections = [{ usagePage: pg, usage, featureReports: [{ reportId: 0 }] }]; }
    async open() { this.opened = true; }
    async close() { this.opened = false; }
    async sendFeatureReport(n, p) {
      if (!this.opened || n !== 0 || p.length !== 64) throw new Error('Failed to write the feature report.');
      hid.enviados.push([...p]);
      if (p[7] !== montarV3(p[0], [...p.slice(1, 7)])[7] || jeito === 'mudo') return;
      if (jeito === 'eco') { ultima = p.slice(); ultima[3] = 0xff; return; }
      let r = null; const [c, a, b, x, y] = p;
      if (c === 0x8f) { const id = jeito === 'fora' ? 5999 : gen2 ? 3336 : 2408; r = [0x8f, id & 255, id >> 8, 0, 0, 0, 0, ...(gen2 ? [0x14, 8] : [0, 0])]; }
      if (c === 0x80) r = gen2 ? [0x80] : [0x80, 2, 1];
      if (c === (gen2 ? 0x84 : 0x85)) r = [c, 1];
      if (c === 0x87) r = [0x87, 4, gen2 ? 1 : 2, 3, 7, 255, 80, 0];
      if (c === 0x89) r = gen2 ? [0x89, 1, 0, 3] : pagina(base, b);
      if (c === 0x8a) r = gen2 || jeito === 'duvida' ? pagina(base, x) : Array(64).fill(255);
      if (c === 0x90) r = pagina(fn, gen2 ? y : b);
      if (r) { ultima = new Uint8Array(64); ultima.set(r); } // comando desconhecido: fica a resposta anterior, como no teclado de verdade
    }
    async receiveFeatureReport() { return new DataView(ultima.slice().buffer); }
  }
  const sim = criarHidSimulado(), devs = [new Dev(1, 6), new Dev(0xffff, 2), ...(jeito === 'v2' ? [new Dev(0xffb0, 1)] : [])];
  hid.getDevices = async () => devs; hid.requestDevice = async () => devs; hid.est = sim.est;
  return hid;
}
