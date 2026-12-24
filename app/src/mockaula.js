// Teclados AULA simulados, com memória: ?demo&aula=hero (e =hero84, =hero87, =hero99, =hero108, =surdo, =fora), =mini60, =mini60v (sem luz), =mini68, =f75, =win60, =win68, =win60se, =win60se2 (firmware desconhecido), =win60v2 (recusado).
import { memoriaHero } from './mockhero.js';
import { memoriaHfd } from './mockhfd.js';
import { memoriaPhoton } from './mockphoton.js';
import { memoriaRlw } from './mockrlw.js';

const HFD = { mini60: [0x0c45, 0x80b2, 'MINI 60 HE PRO'], mini60v: [0x0c45, 0x8032, 'MINI 60 HE'], mini68: [0x38a6, 0x2722, 'MINI 68 HE'], f75: [0x38a6, 0x2729, 'AULA F75 HE'], f75b: [0x38a6, 0x2742, 'AULA F75 HE'] };

const HERO = { hero: [0x110000000003, 'HERO 68 HE'], hero84: [0x110000000005, 'HERO 84 HE'], hero87: [0x110000000016, 'HERO 87 HE'], hero99: [0x11000000003f, 'HERO 99 HE'], hero108: [0x1100000000ff, 'HERO 108'], fora: [0x110000000099, 'HERO 200'], surdo: [0x110000000003, 'HERO 68 HE'] };
export function criarHidAula() {
  const jeito = new URLSearchParams(location.search).get('aula') || 'hero', hid = new EventTarget(); hid.enviados = []; hid.desconhecidos = [];
  let info, responder;
  if (HERO[jeito]) { const m = hid.mem = memoriaHero({ uuid: HERO[jeito][0] }); info = { vendorId: 0x372e, productId: 0x103e, productName: HERO[jeito][1], pagina: 0xff60, uso: 0x61, rid: 9 }; responder = (p) => (jeito === 'surdo' && [0x99, 0x85, 0x92].includes(p[0]) ? null : m.responder(p)); }
  if (HFD[jeito]) { const [vid, pid, nome] = HFD[jeito], m = hid.mem = memoriaHfd({ vid, pid }); info = { vendorId: vid, productId: pid, productName: nome, pagina: 0xff68, uso: 0x61, rid: 0 }; responder = m.responder; }
  if (['win60', 'win68'].includes(jeito)) { const m = hid.mem = memoriaRlw({ win68: jeito === 'win68' }); info = { vendorId: 0x2e3c, productId: 0xc365, productName: jeito === 'win68' ? 'WIN 68 HE' : 'WIN 60 HE', pagina: 0xff1b, uso: 0x91, rid: 1 }; responder = m.responder; }
  if (/^win60(se2?|v2)$/.test(jeito)) { const v2 = jeito === 'win60v2', m = hid.mem = memoriaPhoton({ v2, versao: jeito === 'win60se2' ? [0, 1, 0, 9] : [0, 1, 0, 1] }); info = { vendorId: 0x38a6, productId: v2 ? 0x291b : 0x291a, productName: v2 ? 'WIN60 V2' : 'WIN 60 SE', pagina: 0xff00, uso: 1, rid: 0 }; responder = m.responder; }
  class Dev extends EventTarget {
    vendorId = info.vendorId; productId = info.productId; productName = info.productName; opened = false;
    collections = [{ usagePage: info.pagina, usage: info.uso, children: [], inputReports: [{ reportId: info.rid }], outputReports: [{ reportId: info.rid }] }];
    async open() { this.opened = true; } async close() { this.opened = false; } async forget() {}
    manda(b) { queueMicrotask(() => { const e = new Event('inputreport'); e.reportId = info.rid; e.device = this; e.data = new DataView(Uint8Array.from(b).buffer); this.dispatchEvent(e); }); }
    async sendReport(id, d) { if (!this.opened || id !== info.rid) throw new Error('Failed to write the report.'); const p = new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d); hid.enviados.push([...p]); const r = responder(p); if (!r) hid.desconhecidos.push([...p]); else for (const x of Array.isArray(r) && (!r.length || Array.isArray(r[0])) ? r : [r]) this.manda(x); }
  }
  const d = hid.dev = new Dev(); hid.getDevices = async () => [d]; hid.requestDevice = async () => [d];
  return hid;
}
