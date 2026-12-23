// Teclado simulado para a gravação (?demo). Segue a captura do hub de 23/12/2026.
// ?falha= bloco (recusa um), mudo (para de responder), cabo (desconecta no meio), validar, sumiu (não volta), permissao, perdida (perde uma resposta)
// ?recuperar: começa já no modo de gravação, como depois de uma gravação interrompida
export function criarHidSimulado(falha = new URLSearchParams(location.search).get('falha')) {
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const hid = new EventTarget(), est = { gravando: new URLSearchParams(location.search).has('recuperar'), memoria: new Uint8Array(0x28000).fill(0xff), blocos: 0, falhou: false, liberado: true, comandos: [] };
  let dev = null;
  class Dev extends EventTarget {
    vendorId = 0x1ca6; productId = new URLSearchParams(location.search).has('ae64') ? 0x300a : 0x1504; opened = false; vivo = true;
    collections = [{ usagePage: 0xffb0, usage: 1 }];
    get productName() { return est.gravando ? 'keyboard' : 'MorkBlade mk60'; }
    async open() { if (!this.vivo) throw new Error('Failed to open the device.'); this.opened = true; }
    async close() { this.opened = false; }
    async sendReport(_, p) {
      if (!this.vivo || !this.opened) throw new Error('Failed to write the report.');
      p = new Uint8Array(p); const r = new Uint8Array(p);
      est.comandos.push(p[0] * 256 + p[1]);
      const uma = (n) => falha === n && !est.falhou && est.blocos === 1000 && (est.falhou = true);
      if (p[0] === 1) r.set([1, 0, 0, this.productId === 0x300a ? 0x30 : 0x15, 0, this.productId === 0x300a ? 0x0a : 4, ...(est.gravando ? [1, 0, 2, 0] : [2, 0, 5, 0]), 1, 0, 0, 0, est.gravando ? 255 : 0], 2);
      if (p[0] === 8 && p[1] === 2) {
        if (!est.gravando) return;
        const o = p[2] | (p[3] << 8) | (p[4] << 16), n = p[6];
        est.blocos++;
        if (uma('cabo')) { trocar(true, 0); throw new Error('Failed to write the report.'); }
        if (falha === 'mudo' && est.blocos > 1000 && est.blocos < 1005) return;
        est.memoria.set(p.subarray(8, 8 + n), o);
        if (uma('perdida')) return;
        if (uma('bloco')) r[20] ^= 1;
      }
      if (p[0] === 8 && p[1] === 3) { r[2] = falha === 'validar' && !est.falhou ? 0 : 1; est.falhou = true; }
      if (p[0] === 8 && p[1] === 1) trocar(true, 1600);
      if (p[0] === 8 && p[1] === 4) trocar(false, 30, falha === 'sumiu');
      queueMicrotask(() => { if (this.opened) { const e = new Event('inputreport'); e.reportId = 0; e.data = new DataView(r.buffer); this.dispatchEvent(e); } });
    }
  }
  const avisa = (tipo) => { const e = new Event(tipo); e.device = dev; hid.dispatchEvent(e); };
  async function trocar(gravando, ms, some = false) {
    if (ms) await espera(ms);
    if (!dev) return; dev.vivo = false; dev.opened = false; avisa('disconnect'); dev = null;
    if (falha === 'permissao') est.liberado = false;
    await espera(1100); est.gravando = gravando; est.blocos = est.blocos >= 1000 ? est.blocos : 0;
    if (!some) { dev = new Dev(); avisa('connect'); }
  }
  dev = new Dev();
  hid.getDevices = async () => (dev && est.liberado ? [dev] : []);
  hid.requestDevice = async () => { est.liberado = true; return dev ? [dev] : []; };
  hid.est = est;
  return hid;
}
