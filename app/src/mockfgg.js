// Teclado MADLIONS/FGG simulado, com memória (?demo&fgg). Formatos da documentação pública (madlions-control, MIT); os valores são inventados.
// ?fgg=60 (MAD60 HE, 5 x 14) · mudo · surdo (não grava) · versao (protocolo desconhecido) · coluna (modelo de 14 colunas que responde como 15) · mix (MIX68, em milésimos) · avisos (manda avisos soltos no meio) · cego (não informa parte das funções)
const L65 = [[41, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42, 73], [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49, 76], [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 0, 40, 75], [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229, 82, 78], [224, 227, 226, 0, 0, 0, 44, 0, 0, 230, 0x5221, 228, 80, 81, 79]];
const L60 = [...L65.slice(0, 3).map((l) => l.slice(0, 14)), [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 0, 229], [224, 227, 226, 0, 0, 0, 44, 0, 0, 0, 230, 0x5221, 101, 228]];
const L60B = [...L60.slice(0, 3), [0, 225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229], [224, 227, 226, 0, 0, 0, 44, 0, 0, 230, 101, 228, 0x5221, 0]].map((l) => [...l, 0]);
const MIX = [...L65.slice(0, 2), [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 0, 52, 40, 75], [225, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229, 0, 82, 78], [224, 227, 226, 0, 0, 44, 0, 0, 0, 230, 0x5221, 228, 80, 81, 79]];
export function criarHidFgg(jeito = new URLSearchParams(globalThis.location?.search).get('fgg'), pid) {
  const hid = new EventTarget(), sessenta = jeito === '60', cols = sessenta ? 14 : 15, mix = jeito === 'mix', base = sessenta ? L60 : mix ? MIX : jeito === 'coluna' ? L60B : L65, k = mix ? 10 : 1, n = 5 * cols;
  hid.enviados = []; hid.desconhecidos = [];
  const par = (v) => [(v >> 8) & 255, v & 255];
  const m = {
    mapa: Array.from({ length: 4 }, (_, c) => base.flatMap((l, r) => l.flatMap((x, i) => par(c % 2 === 0 ? (c === 2 && x === 0x5221 ? 0x5223 : x) : r === 0 && i > 0 && i < 13 ? 57 + i : x ? 1 : 0)))).flat(),
    curso: Array.from({ length: n }, () => 150 * k), rt: Array.from({ length: n }, () => [0, ...par(50 * k), ...par(50 * k)]),
    luz: [2, 0, 128, 0, 90, 255, 180], cores: Array.from({ length: n }, () => [0, 0, 0]), opcoes: [0, 0, 0, 0, 1], morta: [...par(10 * k), ...par(10 * k)], jogo: [0], fundo: [0],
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
      const de = p[5] << 8 | p[6], q = p[7], lote = { 0x0d: [m.curso, 2], 0x0e: [m.rt, 5], 0x17: [Array.from({ length: n }, (_, i) => hid.apertar?.(i) ?? 0), 2], 0x16: [Array(n).fill(2100), 2], 0x1f: [Array(n).fill(0), 1] }[b];
      if (lote) {
        const [l, t] = lote;
        if (c === 2) return por(8, ...l.slice(de, de + q).flatMap((v) => (t === 2 ? par(v) : v)));
        if (grava) for (let i = 0; i < q; i++) { const x = p.slice(9 + i * t, 9 + i * t + t); l[de + i] = t === 2 ? x[0] << 8 | x[1] : x; }
        if (p[8] === 2) m.salvo++;
        return r;
      }
      if (b === 0x24 && c === 2) return mix ? por(3, ...[3400, 100, 5, 2500, 5, 5].flatMap(par)) : r;
      const uma = { 0x11: ['opcoes', 5], 0x0b: ['morta', 4], 0x1e: ['jogo', 1], 0x1d: ['fundo', 1] }[b];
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
    vendorId = 0x373b; productId = pid ?? (sessenta ? 0x1053 : jeito === 'mix' ? 0x1132 : jeito === 'coluna' ? 0x10bc : 0x1058); productName = sessenta ? 'MAD 60 HE' : 'MAD 68 RGB'; opened = false; oninputreport = null;
    collections = [{ usagePage: 0xff60, usage: 0x61, type: 1, children: [], inputReports: [{ reportId: 0, items: [{ reportCount: 32, reportSize: 8 }] }], outputReports: [{ reportId: 0, items: [{ reportCount: 32, reportSize: 8 }] }], featureReports: [] }];
    async open() { this.opened = true; }
    async close() { this.opened = false; }
    async forget() {}
    async sendReport(id, dados) {
      if (!this.opened) throw new Error('Failed to write the report.');
      const p = Array(32).fill(0); [...new Uint8Array(dados.buffer ?? dados)].slice(0, 32).forEach((v, i) => { p[i] = v; });
      hid.enviados.push(p);
      if (jeito === 'mudo') return;
      const manda = (b) => queueMicrotask(() => { const e = new Event('inputreport'); e.reportId = 0; e.device = this; e.data = new DataView(Uint8Array.from(b).buffer); this.dispatchEvent(e); this.oninputreport?.(e); });
      if (jeito === 'avisos') manda([2, 0x96, 0x14, 1, 2, 3, ...Array(26).fill(0)]);
      const r = responder(p); if (r) manda(r.slice(0, 32));
    }
  }
  const devs = [new Dev()];
  hid.getDevices = async () => devs; hid.requestDevice = async () => devs;
  return hid;
}
