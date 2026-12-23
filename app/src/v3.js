// Terceira família: teclados do qmk.top (GearHub, fabricante RongYuan). Relatórios de recurso (feature) de 64 bytes, número 0, na interface FFFF.
// Pacote: comando, argumentos, soma no byte 7 = FF - (soma dos bytes 0 a 6). Fatos do protocolo: documentação pública do projeto sharkfin (dniminenn); código nosso.
// SÓ LÊ. `podeEnviar` é a lista fechada. Nunca ampliar por faixa: nesta família AC, 2C, 7F e 30 apagam memória ou entram no modo de gravação, e AC parece uma leitura.
// Duas subfamílias usam os mesmos números para coisas diferentes (89 é o mapa de teclas na yc500 e opções na gen2): descobrir qual é antes de qualquer outra leitura.
const IDENTIDADE = 0x8f, VERSAO = 0x80, PERFIL = { yc500: 0x85, gen2: 0x84 }, LUZ = 0x87, MAPA = { yc500: 0x89, gen2: 0x8a }, FN = 0x90;
const PAGINAS = 8, SISTEMA = 0; // gen2 guarda um mapa por sistema: 0 = Windows

export function montarV3(cmd, args = []) {
  const p = new Uint8Array(64);
  p.set([cmd, ...args]);
  p[7] = 0xff - (p.slice(0, 7).reduce((a, b) => a + b, 0) & 0xff);
  return p;
}
export function podeEnviar(p, sub) {
  const [cmd, a, b, c, d] = p, resto = (n) => p.slice(n, 7).every((x) => !x) && p.slice(8).every((x) => !x);
  if (cmd === IDENTIDADE) return resto(1);
  if (cmd === MAPA.yc500 && !sub) return resto(1); // só a primeira página, para descobrir a subfamília
  if (cmd === MAPA.gen2 && !sub) return a === 0 && b === 0xff && resto(3);
  if (sub === 'yc500') return ([VERSAO, LUZ, PERFIL.yc500].includes(cmd) && resto(1)) || ([MAPA.yc500, FN].includes(cmd) && a < 8 && b < PAGINAS && resto(3));
  if (sub === 'gen2') return ([LUZ, PERFIL.gen2].includes(cmd) && resto(1)) || (cmd === MAPA.gen2 && a < 8 && b === 0xff && c < PAGINAS && d === SISTEMA && resto(5)) || (cmd === FN && a === SISTEMA && b < 8 && c === 0xff && d < PAGINAS && resto(5));
  return false;
}

// uma página do mapa tem 16 lugares de 4 bytes: [tipo, x, y, z]. Tipo 0 com o código em y = tecla comum
export function pareceMapa(r) {
  let teclas = 0;
  for (let i = 0; i < 64; i += 4) {
    if (r[i] > 0x20) return false;
    if (r[i] === 0 && r[i + 1] === 0 && r[i + 3] === 0 && r[i + 2] >= 4 && r[i + 2] <= 231) teclas++;
  }
  return teclas >= 6;
}
export const subfamilia = (r89, r8a) => { const a = pareceMapa(r89), b = pareceMapa(r8a); return a === b ? null : a ? 'yc500' : 'gen2'; };

const dorme = (ms) => new Promise((ok) => setTimeout(ok, ms));
const igual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const versao = (lo, hi) => ((hi << 8) | lo ? ((hi << 8) | lo).toString(16) : null);
export const hexa = (b) => [...b].map((n) => n.toString(16).padStart(2, '0')).join('');

export class TecladoV3 {
  constructor(dev) { this.dev = dev; this.trafego = []; this.fila = Promise.resolve(); this.sub = null; }
  async abrir() { if (!this.dev.opened) await this.dev.open(); }
  async fechar() { try { await this.dev.close(); } catch {} }

  // comando não suportado não dá erro: o teclado repete a resposta ANTERIOR. Com eco, confere o comando no byte 0;
  // nas páginas (sem eco), pergunta antes a identidade: se vier ela de volta, não houve resposta
  pedir(cmd, args = [], { eco = true } = {}) {
    const faz = async () => {
      const antes = eco ? null : await this.#trocar(IDENTIDADE, [], (r) => r[0] === IDENTIDADE);
      return this.#trocar(cmd, args, eco ? (r) => r[0] === cmd : (r) => !igual(r, antes));
    };
    const p = this.fila.then(faz);
    this.fila = p.catch(() => {});
    return p;
  }
  async #trocar(cmd, args, serve) {
    const p = montarV3(cmd, args);
    if (!podeEnviar(p, this.sub)) throw new Error(`comando ${cmd.toString(16)} fora da lista de leitura`);
    await this.dev.sendFeatureReport(0, p);
    let r;
    for (let vez = 0; vez < 8; vez++) {
      await dorme(vez ? 25 : 12);
      const v = await this.dev.receiveFeatureReport(0);
      r = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
      if (r.length === 65 && r[0] === 0) r = r.slice(1); // alguns sistemas devolvem o número do relatório na frente
      if (r.length >= 64 && serve(r)) { r = r.slice(0, 64); this.trafego.push([p.slice(0, 8), r]); return r; }
    }
    this.trafego.push([p.slice(0, 8), r]);
    throw new Error(`o teclado não respondeu ao comando ${cmd.toString(16)}`);
  }

  // número do modelo e subfamília. Sem número válido, não é desta família; sem subfamília, `sub` fica null e nada mais é lido
  async identificar() {
    const r = await this.pedir(IDENTIDADE), id = (r[1] | (r[2] << 8) | (r[3] << 16) | (r[4] << 24)) >>> 0;
    if (!id || (id > 0xffff && id < 0x0ffffff0) || id > 0x0fffffff) throw new Error('o teclado não informou o modelo');
    const pagina = async (cmd, args) => { try { return await this.pedir(cmd, args, { eco: false }); } catch { return new Uint8Array(64).fill(0xff); } };
    const r89 = await pagina(MAPA.yc500, [0, 0]), r8a = await pagina(MAPA.gen2, [0, 0xff, 0, SISTEMA]);
    this.sub = subfamilia(r89, r8a);
    this.info = { id, sub: this.sub, versao: this.sub === 'gen2' ? versao(r[7], r[8]) : null };
    if (this.sub === 'yc500') try { const v = await this.pedir(VERSAO); this.info.versao = versao(v[1], v[2]); } catch {}
    return this.info;
  }
  async perfil() { return (await this.pedir(PERFIL[this.sub]))[1]; }
  async luz() {
    const [, modo, v, brilho, o, R, G, B] = await this.pedir(LUZ);
    return { modo, velocidade: Math.max(0, (this.sub === 'yc500' ? 5 : 4) - v), brilho, opcao: o >> 4, cor: o & 15, rgb: { R, G, B } }; // o teclado conta a velocidade ao contrário
  }
  // 128 lugares; cada um [tipo, x, y, z]
  async mapa(perfil, fn = false) {
    const l = [];
    for (let i = 0; i < PAGINAS; i++) {
      const args = this.sub === 'yc500' ? [perfil, i] : fn ? [SISTEMA, perfil, 0xff, i] : [perfil, 0xff, i, SISTEMA];
      const r = await this.pedir(fn ? FN : MAPA[this.sub], args, { eco: false });
      for (let k = 0; k < 64; k += 4) l.push([...r.slice(k, k + 4)]);
    }
    return l;
  }
}
