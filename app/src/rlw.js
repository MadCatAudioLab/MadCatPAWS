// AULA WIN 60 HE e WIN 68 HE (Standard, 2E3C:C365, interface FF1B uso 91, relatório 1, 63 bytes): protocolo, com os MESMOS métodos de fgg.js, para usar as telas de telafgg.js.
// Quadro: comando, parte, página (2, maior primeiro), tamanho, dados. As tabelas têm 6 linhas x 22 colunas e vão inteiras: ler, mudar o que foi pedido, gravar, reler.
// Funções das teclas, Combine, MT e TGL conferidos também no programa próprio dele (hed.aulacn.com), com o mesmo simulado (24/12/2026): 07 mídia, 12 mouse, 13 combinação (até dois modificadores), 11 travas e 02 a 06 luz.
// Fontes: Aether-HE (captura e teste em WIN 60 HE de verdade), AulaControl, reaula e Opentility (só os fatos) e o hub oficial com um teclado simulado ligado nele (24/12/2026):
// conexão, luz (efeitos, brilho antes da velocidade, desligar) e mapa conferidos nele. Os passos do DKS vêm só da leitura do programa oficial feita pelo Aether-HE. Nenhum código copiado.
// FALTA PROVAR NUM TECLADO DE VERDADE com este app. Nunca passam: 14 com o byte 5 em 1 (padrão de fábrica; as travas usam o mesmo comando, com tudo em zero até o byte 11) e 21 06 (apaga o curso de todas). Calibração (21 08) só por `calibrar`.
import { desenhar, DESENHOS, LINHAS_AULA, COLUNAS_AULA } from './aulamodelos.js';
import { lerMacro, escreverMacro } from './fgg.js';
import { COD_AV, VAGAS_AV, FN1, CRU, vagaAv } from './hero.js';

const COLS = 22, TOT = 132, VAGAS = 40, TRAVA_WIN = 0xf002;
export function podeRlw(p, { grava, calibra } = {}) {
  const [c, s, , , n, x, y] = p, em = (...l) => l.includes(s);
  if ([0x01, 0x0a, 0x0d].includes(c)) return !s;
  const le = { 0x07: em(1), 0x09: em(0x80), 0x18: em(0x80, 0x82), 0x19: s >= 0x80 && s < 0x8a, 0x21: !s && ((n === 0x18 && [2, 3, 4, 5].includes(x)) || (n === 1 && x === 9 && !y)), 0x22: em(0x80), 0x24: em(1, 2), 0x25: em(0, 2), 0x26: em(0) }[c]; if (le) return true;
  return !!grava && !!{ 0x07: em(0), 0x09: em(0), 0x17: em(0) && !x, 0x18: em(0, 2), 0x19: s < 10, 0x21: !s && ((n === 0x18 && [0, 12, 13].includes(x)) || (!n && x === 9 && y === 1 && [1, 2, 4, 8].includes(p[7])) || (!!calibra && n === 0x18 && x === 8)), 0x22: s < VAGAS, 0x24: em(0, 3), 0x25: em(1), 0x26: em(1), 0x14: em(0) && !p[2] && !p[3] && n === 1 && p.slice(5, 12).every((v) => !v) && p.slice(12, 16).every((v) => v < 2) && p.slice(16).every((v) => !v) }[c];
}
const HID = {}, poe = (de, l) => l.forEach((v, i) => { HID[de + i] = v; });
poe(22, [41, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46]); poe(44, [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48]); poe(68, [4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52]); poe(90, [29, 27, 6, 25, 5, 17, 16, 54, 55, 56]); poe(110, [224, 227, 226]);
Object.assign(HID, { 36: 42, 58: 49, 66: 57, 80: 40, 88: 225, 116: 44, 119: 230 });
const SO = { w60: { 100: 229, 120: 101, 121: 228, 122: FN1 }, w68: { 38: 73, 60: 76, 82: 75, 101: 229, 103: 82, 104: 78, 121: FN1, 122: 228, 124: 80, 125: 81, 126: 79 } };
// função das telas -> 4 bytes do teclado. O mouse vai com o botão no terceiro byte e a roda no segundo e terceiro
const FUNCOES = Object.entries({ 0xae: '07 13', 0xad: '07 16', 0xac: '07 15', 0xab: '07 14', 0xa8: '07 12', 0xa9: '07 10', 0xaa: '07 11', 0xaf: '07 30', 0xb3: '07 34', 0xb2: '07 32', 0xb1: '07 20', 0xb5: '07 23', 0xb4: '07 21', 0xb6: '07 24', 0xb7: '07 25', 0xba: '07 22', 0xb9: '07 27', 0xb8: '07 26',
  0xd1: '12 00 01', 0xd2: '12 00 02', 0xd3: '12 00 04', 0xd4: '12 00 08', 0xd5: '12 00 10', 0xd9: '12 01 01', 0xda: '12 01 ff', [TRAVA_WIN]: '11 02', 0x7c16: '11', 0x7c15: '11 04',
  0xf030: '02 02', 0xf032: '03', 0xf033: '03 01', 0xf036: '04', 0xf037: '04 01', 0x7c10: '05 02', 0x7c12: '06', 0x7c13: '06 01', 0x7c14: '06 02' }).map(([v, t]) => [+v, [...t.split(' ').map((x) => parseInt(x, 16)), 0, 0, 0].slice(0, 4)]);
const NOMES_SW = { 1: 'Graywood Magnetic', 2: 'Black King Magnetic', 3: 'Magnetic Jade', 5: 'Magnet King' };
const EFEITOS = [[0, 'Desligada'], [2, 'Cor fixa', 1], [1, 'Cor por tecla'], [3, 'Respiração', 1, 1], [4, 'Onda', 1, 1], [5, 'Ciclo de cores', 0, 1], [6, 'Radar', 1, 1], [8, 'Acende ao apertar', 1, 1], [9, 'Aurora', 1, 1], [10, 'Ondas ao apertar', 1, 1], [11, 'Estrelas', 1, 1], [13, 'Cruz ao apertar', 1, 1], [14, 'Resposta à velocidade', 1, 1], [16, 'Ondas automáticas', 1, 1], [17, 'Faixa', 1, 1], [18, 'Fogos', 1, 1]]; // nas telas: efeito do teclado + 2; 10 no teclado = cor por tecla
const paraModo = (e) => (e === 1 ? 10 : e - 2), deModo = (m) => (m === 10 ? 1 : m + 2);
export const VID_RLW = 0x2e3c, PID_RLW = 0xc365;
const dorme = (ms) => new Promise((ok) => setTimeout(ok, ms)), iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]), VAZIO = { modo: 0, ponto: 0, gap: 0, rt: 0, a: 0, b: 0, camada: 0 };
// passos do DKS: 1 = toque neste ponto, 2 = segurada daqui até o próximo. Nas telas, fases vizinhas marcadas = segurada entre elas
export const passosPara = (m) => [0, 1, 2, 3].map((f) => { const on = (k) => k >= 0 && k < 4 && m >> (k * 3) & 1; return !on(f) ? 0 : on(f + 1) ? 2 : on(f - 1) ? 0 : 1; });
export const passosDe = (b) => b.reduce((m, x, f) => m | (x ? 1 << (f * 3) : 0) | (x > 1 && f < 3 ? 1 << ((f + 1) * 3) : 0), 0);

export class TecladoRlw {
  familia = 'rlw'; cod = COD_AV; vagas = VAGAS_AV; fns = [FN1]; nomesCamadas = ['Principal', 'Fn']; grupo = 2; maxCod = 2 ** 33; tipos = ['SOCD', 'MT', 'TGL', 'DKS']; cols = COLUNAS_AULA; mortaPorTecla = true; mortaMax = 1; soTeclas = true; semTempoTgl = true; tempoMin = 150; paresNoMapa = false;
  maxMods = 2; fnLista = [1, FN1, TRAVA_WIN, 0x7c16]; midiaLista = [0xae, 0xad, 0xac, 0xab, 0xa8, 0xa9, 0xaa, 0xaf, 0xb3, 0xb2, 0xb1, 0xb5, 0xb4, 0xb6, 0xb7, 0xba, 0xb9, 0xb8]; mouseLista = [0xd1, 0xd2, 0xd3, 0xd4, 0xd5, 0xd9, 0xda]; luzLista = [0xf030, 0xf032, 0xf033, 0xf036, 0xf037, 0x7c10, 0x7c12, 0x7c13, 0x7c14, 0x7c15];
  sentidos = ['→', '←', '↑', '↓', 'Abrir', 'Fechar']; notaTravas = 'As travas abaixo valem enquanto a Trava Win estiver ligada (Teclas > Fn e sistema). O teclado não informa o que está salvo: aqui aparece a última escolha feita neste navegador.'; taxas = [[8, '8K'], [4, '4K'], [2, '2K'], [1, '1K']];
  constructor(dev) {
    this.dev = dev; this.fila = Promise.resolve(); this.liberado = false; this.trafego = []; this.vivos = new Map(); this.calib = new Set(); this.nome = dev.productName;
    this.ouvir = (e) => { const b = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength).slice(); if (!this.solto(b)) this.chegou?.(b); };
  }
  async abrir() { if (!this.dev.opened) await this.dev.open(); this.dev.addEventListener('inputreport', this.ouvir); }
  async fechar() { try { if (this.medindo) await this.desligarVivo(); } catch {} this.dev.removeEventListener('inputreport', this.ouvir); try { await this.dev.close(); } catch {} }
  travar(motivo) { this.liberado = false; this.motivo ??= motivo; }
  solto(b) { // curso ao vivo (21 … 01 linha coluna curso) e calibração (21 … 08 1 máscara das prontas)
    if (b[0] !== 0x21) return false;
    if (b[5] === 1 && b[4] > 1) { this.vivos.set(b[6] * COLS + b[7], (b[8] | b[9] << 8) * this.unidade); return true; }
    if ([8, 15].includes(b[5]) && b[4] > 2) { if ([2, 4].includes(b[6])) this.falhou = true; else if (b[6] === 1) for (let i = 0; i < TOT; i++) if (b[7 + i % COLS] >> Math.floor(i / COLS) & 1) this.calib.add(i); return true; }
    return false;
  }
  // manda e junta `n` respostas que sirvam; `tolera`: o teclado nem sempre confirma uma gravação, e quem confere é a releitura
  pedir(bytes, { quer = (b) => b[0] === bytes[0] && b[1] === (bytes[1] ?? 0), n = 1, ms = 800, tolera } = {}) {
    const p = new Uint8Array(63); p.set(bytes); if (bytes.length > 63 || !podeRlw(p, { grava: this.liberado, calibra: this.calibrando })) return Promise.reject(new Error('comando bloqueado'));
    const r = this.fila.then(() => new Promise((ok, falha) => {
      const l = [], acaba = (f, v) => { clearTimeout(t); this.chegou = null; f(v); }, t = setTimeout(() => (tolera ? acaba(ok, l) : acaba(falha, new Error('sem resposta'))), ms);
      this.chegou = (b) => { if (!quer(b)) return; this.trafego.push([p, b]); if (this.trafego.length > 400) this.trafego.shift(); l.push(b); if (l.length >= n) acaba(ok, l); };
      this.dev.sendReport(1, p).catch((e) => acaba(falha, e));
    }));
    this.fila = r.catch(() => {}); return r;
  }
  async ler(bytes, o) { for (let vez = 0; ; vez++) try { return await this.pedir(bytes, o); } catch (e) { if (vez > 2 || e.message !== 'sem resposta') throw e; } }
  async tabela(cmd, sub, tot, pag) { // a resposta vem em páginas
    const n = Math.ceil(tot / pag), out = Array(tot).fill(0), vistas = new Set(), l = await this.ler([cmd, sub], { n, ms: 1500, quer: (b) => b[0] === cmd && b[1] === sub && b[4] > 0 });
    for (const b of l) { const p = b[2] << 8 | b[3]; if (p >= n) continue; vistas.add(p); for (let i = 0; i < b[4] && p * pag + i < tot; i++) out[p * pag + i] = b[5 + i]; }
    if (vistas.size < n) throw new Error('resposta incompleta'); return out;
  }
  async gravarTabela(cmd, sub, t, pag, le) { // le: parte de leitura, para reler
    for (let p = 0; p * pag < t.length; p++) { const x = t.slice(p * pag, p * pag + pag); await this.pedir([cmd, sub, p >> 8, p & 255, x.length, ...x], { quer: (b) => b[0] === cmd, ms: 300, tolera: true }); }
    await dorme(30); if (le != null && !iguais(await this.tabela(cmd, le, t.length, pag), t)) throw new Error('o teclado não guardou a mudança');
  }

  async identificar() {
    let texto = ''; for (let k = 0; k < 4 && !/^W669/.test(texto); k++) { const [b] = await this.ler([0x0d], { quer: (x) => x[0] === 0x0d && x[5] === 0x57 }); texto = new TextDecoder().decode(b.slice(5, 5 + b[4])).split('\0')[0]; } // ele manda duas respostas, modelo e data; só a do modelo começa com W
    const m = texto.match(/^W669,.*?,(SI28(25|28)(?:KZ)?HEARGB),(V[\d.]+)/); if (!m) throw new Error(`modelo fora da lista (${texto})`);
    const [i] = await this.ler([1]); this.nome = m[2] === '25' ? 'WIN 60 HE' : 'WIN 68 HE'; this.tipo = m[2] === '25' ? 'w60' : 'w68'; this.versao = m[3]; this.musica = !!i[21];
    const [l] = await this.ler([0x21, 0, 0, 0, 0x18, 4], { quer: (b) => b[0] === 0x21 && b[5] === 4 }); this.unidade = (l[7] || 10) / (i[18] & 1 ? 1000 : 100); this.passo = Math.round(1 / this.unidade); this.faixa = [l[10], l[9] << 8 | l[6]];
    if (this.faixa[1] * this.unidade > 5 || this.faixa[1] * this.unidade < 2) throw new Error('faixa de curso desconhecida');
    this.protocolo = 'AULA WIN'; this.info = { modelo: this.nome, codigo: m[1], versao: this.versao, unidade: this.unidade, faixa: this.faixa };
    Object.assign(this, desenhar(DESENHOS[this.tipo])); this.ordem = Object.keys(this.pos).map(Number); this.lugar = new Map(this.ordem.map((x) => [this.pos[x], x]));
    this.fab = Object.fromEntries(this.ordem.map((x) => [x, SO[this.tipo][this.pos[x]] ?? HID[this.pos[x]] ?? 0])); this.fabrica = [this.desenho.flat().filter(([y]) => y >= 0).map(([y, c]) => this.fab[y * COLUNAS_AULA + c])]; this.fabrica.push(this.fabrica[0].map(() => 1));
    const [e] = await this.ler([0x0a]), fim = 5 + e[4] - 4, tem = [...e.slice(5, fim)]; this.efeitos = EFEITOS.filter(([n]) => !n || (n === 1 ? i[17] & 2 : tem.includes(paraModo(n)))); this.liberado = true;
  }
  espalhar = (f, vazio) => Array.from({ length: LINHAS_AULA * COLUNAS_AULA }, (_, i) => (this.pos[i] == null ? vazio : f(this.pos[i], i)));

  // ---- mapa: 4 bytes por tecla; zeros = de fábrica. 17 n n = ficha n das avançadas, 10 tecla n = macro n ----
  fichasAv = { MT: {}, TGL: {}, DKS: {}, END: {}, MPT: {} }; km = []; av = new Map(); fichas = [];
  livre = () => { const i = this.fichas.findIndex((f) => !f[0]); return i < 0 ? undefined : i; };
  registro = (v) => { if (v === FN1) return [1, 0xfa, 0, 0]; if (v >= CRU) { const x = v - CRU; return [x >>> 24, x >>> 16 & 255, x >>> 8 & 255, x & 255]; } if (v < 0xa5 || (v >= 224 && v < 232)) return [0, v, 0, 0]; const f = FUNCOES.find((x) => x[0] === v); if (f) return [...f[1]];
    if (v >= 0x100 && v < 0x1000) { const m = [0, 1, 2, 3].filter((k) => v >> 8 >> k & 1).map((k) => 0xe0 + k); if (m.length > 2) throw new Error('neste teclado a combinação aceita até dois modificadores'); return [0x13, ...m, v & 255, 0].slice(0, 4); }
    throw new Error('aqui o teclado só aceita uma tecla comum'); };
  deRegistro([a, b, c, d]) { if (!a && !c && !d) return b; if (a === 1 && b === 0xfa && !c && !d) return FN1; const f = FUNCOES.find((x) => iguais(x[1], [a, b, c, d])); if (f) return f[0];
    if (a === 0x13) { const l = [b, c, d].filter(Boolean), k = l.at(-1), m = l.slice(0, -1); if (m.length && m.every((x) => x >= 0xe0 && x < 0xe4) && !(k >= 0xe0)) return m.reduce((s, x) => s | 1 << (x - 0xe0), 0) << 8 | k; }
    return CRU + ((a << 24 | b << 16 | c << 8 | d) >>> 0); }
  async mapa() {
    this.km = [await this.tabela(0x18, 0x80, TOT * 4, 56), await this.tabela(0x18, 0x82, TOT * 4, 56)]; this.av = new Map();
    this.fichas = Array.from({ length: VAGAS }, () => Array(40).fill(0)); const vistas = new Set();
    for (const b of await this.ler([0x22, 0x80], { n: VAGAS, ms: 2500 })) { const n = b[2] << 8 | b[3]; if (n < VAGAS) { this.fichas[n] = [...b.slice(5, 45)]; vistas.add(n); } } if (vistas.size < VAGAS) throw new Error('resposta incompleta');
    return this.km.map((t, c) => this.espalhar((s, i) => {
      const e = t.slice(s * 4, s * 4 + 4); if (e.every((x) => !x)) return c ? 1 : this.fab[i];
      if (e[0] === 0x10 && e[2] < 10 && !e[3]) return COD_AV.macro + e[2];
      const tp = !c && e[0] === 0x17 && e[1] < VAGAS && ['DKS', 'MT', 'TGL'][this.fichas[e[1]][0] - 1]; if (tp) { this.fichasAv[tp][e[1]] = this.lerFicha(e[1]); const v = COD_AV[tp.toLowerCase()] + e[1]; this.av.set(i, v); return v; }
      return this.deRegistro(e);
    }, 0));
  }
  lerFicha(n) { const f = this.fichas[n], r = (o) => this.deRegistro(f.slice(o, o + 4)); return f[0] === 2 ? { segurar: r(1), tocar: r(5), tempo: f[9] * 10 } : f[0] === 3 ? { tocar: r(1), segurar: 0, tempo: 0 } : { alturas: f.slice(1, 5), l: [0, 1, 2, 3].map((k) => ({ tecla: r(5 + k * 8), fases: passosDe(f.slice(9 + k * 8, 13 + k * 8)) })) }; }
  async gravarFicha(n, d) {
    const f = [...d, ...Array(40)].slice(0, 40).map((x) => x ?? 0); await this.pedir([0x22, n, 0, 0, 0x32, ...f], { quer: (b) => b[0] === 0x22, ms: 300, tolera: true }); await dorme(20);
    const b = (await this.ler([0x22, 0x80], { n: VAGAS, ms: 2500 })).find((x) => (x[2] << 8 | x[3]) === n); if (!b || !iguais([...b.slice(5, 45)], f)) throw new Error('o teclado não guardou a função avançada'); this.fichas[n] = f;
  }
  montar(tp, x) {
    if (tp === 'MT') return [2, ...this.registro(x.segurar), ...this.registro(x.tocar), Math.max(15, Math.min(100, Math.round(x.tempo / 10)))];
    if (tp === 'TGL') return [3, ...this.registro(x.tocar)];
    return [1, ...(x.alturas?.some(Boolean) ? x.alturas : [15, 30, 30, 15]), ...x.l.flatMap((y) => [...(y.tecla ? this.registro(y.tecla) : [0, 0, 0, 0]), ...passosPara(y.tecla ? y.fases : 0)])];
  }
  async gravarMapa(c, i, e) { // o programa oficial nunca grava zeros numa tecla da camada principal: as de fábrica vão por extenso
    const t = [...this.km[c]]; if (!c) for (const x of this.ordem) { const o = this.pos[x] * 4; if (t.slice(o, o + 4).every((y) => !y)) t.splice(o, 4, ...this.registro(this.fab[x])); }
    t.splice(this.pos[i] * 4, 4, ...e); await this.gravarTabela(0x18, c ? 2 : 0, t, 56, c ? 0x82 : 0x80); this.km[c] = t;
  }
  async gravarTecla(c, i, v) {
    const a = vagaAv(v), antes = c ? null : this.av.get(i); let e;
    if (a) { if (c) throw new Error('esta função só vale na camada principal'); if (!this.fichas[a[1]]?.[0]) throw new Error('função avançada sem conteúdo'); e = [0x17, a[1], a[1], 0]; }
    else if (c && v === 1) e = [0, 0, 0, 0];
    else if (v >= COD_AV.macro && v < COD_AV.macro + 10) e = [0x10, this.fab[i] < 256 ? this.fab[i] : 0, v - COD_AV.macro, 0];
    else e = this.registro(v);
    await this.gravarMapa(c, i, e); if (!c) this.av.delete(i); if (a) this.av.set(i, v);
    if (antes && antes !== v && !this.importando) await this.limpar();
    return v;
  }
  async limpar() { const em = new Set([...this.av.values()].map((v) => vagaAv(v)[1])), t = this.km[0]; for (const [n, f] of this.fichas.entries()) if (f[0] && f[0] < 4 && !em.has(n) && !Array.from({ length: TOT }, (_, s) => s).some((s) => t[s * 4] === 0x17 && t[s * 4 + 1] === n)) await this.gravarFicha(n, []); } // a ficha que ninguém usa sai
  qual = (n) => [['MT', 'TGL', 'END'][Math.floor(n / VAGAS_AV)], n % VAGAS_AV];
  toque = async (n) => { const [tp, i] = this.qual(n); return { ...this.fichasAv[tp][i] }; };
  async mudarToque(n, x) { const [tp, i] = this.qual(n); await this.gravarFicha(i, this.montar(tp, x)); this.fichasAv[tp][i] = { ...x }; }
  dks = async (n) => this.fichasAv.DKS[n].l.map((x) => ({ ...x }));
  async mudarDks(n, l) { const x = { alturas: this.fichasAv.DKS[n]?.alturas, l: l.map((y) => ({ ...y })) }; await this.gravarFicha(n, this.montar('DKS', x)); this.fichasAv.DKS[n] = x; }

  // ---- SOCD: 20 pares de 4 bytes [usado, modo, tecla 1, tecla 2], pelo código de fábrica da tecla. Tem uma chave geral, que o app liga ao criar um par ----
  async pares() { this.prcs = await this.tabela(0x24, 1, 80, 40); const de = (h) => this.ordem.find((i) => this.fab[i] === h); return (this.lp = Array.from({ length: 20 }, (_, n) => { const [, m, a, b] = this.prcs.slice(n * 4, n * 4 + 4); if (!a && !b) return { ...VAZIO }; return de(a) != null && de(b) != null && m < 4 ? { ...VAZIO, modo: m + 2, a: de(a), b: de(b) } : { ...VAZIO, modo: 9, a: 143, b: 143 }; })).map((p) => ({ ...p })); }
  async mudarPar(n, x) {
    if (x.modo && [x.a, x.b].some((i) => this.fab[i] > 255)) throw new Error('o par precisa de duas teclas comuns');
    const t = [...this.prcs]; t.splice(n * 4, 4, ...(x.modo ? [1, x.modo - 2, this.fab[x.a], this.fab[x.b]] : [0, 0, 0, 0]));
    if (x.modo) await this.pedir([0x24, 3, 0, 0, 1, 1], { quer: (b) => b[0] === 0x24, ms: 300, tolera: true });
    await this.gravarTabela(0x24, 0, t, 40); const v = await this.tabela(0x24, 1, 80, 40), [b] = x.modo ? await this.ler([0x24, 2]) : [[0, 0, 0, 0, 0, 1]]; // na leitura o primeiro byte vem diferente
    if (!b[5] || t.some((y, i) => i % 4 && v[i] !== y)) throw new Error('o teclado não guardou a mudança'); this.prcs = v; this.lp[n] = x.modo ? { ...VAZIO, modo: x.modo, a: x.a, b: x.b } : { ...VAZIO };
  }

  // ---- curso e Rapid Trigger: uma pergunta por tecla; grava por máscara de teclas. Modos: 0 fixo, 12 RT com um valor só, 13 RT com pressionar e soltar separados ----
  tg = new Map();
  async lerTecla(s) { const [b] = await this.ler([0x21, 0, 0, 0, 0x18, 5, Math.floor(s / COLS), s % COLS], { quer: (x) => x[0] === 0x21 && x[5] === 5 && x[15] * COLS + x[16] === s }); return { modo: b[6], curso: b[7] | b[11] << 8, a: b[9] | b[13] << 8, b: b[10] | b[14] << 8 }; }
  curso = async () => { for (const i of this.ordem) this.tg.set(this.pos[i], await this.lerTecla(this.pos[i])); return this.espalhar((s) => this.tg.get(s).curso, 0); };
  rt = async () => this.espalhar((s) => { const t = this.tg.get(s); return { liga: t.modo === 12 || t.modo === 13, apertar: t.a, soltar: t.b }; }, { liga: false, apertar: 0, soltar: 0 });
  async gravarTg(l) { // [posição, ficha]; junta as iguais num pacote só
    const g = new Map(); for (const [s, t] of l) { if (![0, 12, 13].includes(t.modo)) throw new Error(`tecla num modo que o app não conhece (${t.modo})`); const k = JSON.stringify(t); g.has(k) ? g.get(k).push(s) : g.set(k, [s]); }
    for (const [k, ss] of g) {
      const t = JSON.parse(k), m = Array(COLS).fill(0), b = (v) => v & 255, a = (v) => v >> 8; for (const s of ss) m[s % COLS] |= 1 << Math.floor(s / COLS);
      await this.pedir([0x21, 0, 0, 0, 0x18, t.modo, ...m, b(t.curso), b(t.curso), b(t.a), b(t.b), a(t.curso), a(t.curso), a(t.a), a(t.b)], { quer: (x) => x[0] === 0x21, ms: 300, tolera: true });
      for (const s of ss) { const v = await this.lerTecla(s); if (JSON.stringify(v) !== k) throw new Error('o teclado não guardou a mudança'); this.tg.set(s, v); }
    }
  }
  mudarCurso = (l) => this.gravarTg(l.filter(([i]) => this.pos[i] != null).map(([i, v]) => [this.pos[i], { ...this.tg.get(this.pos[i]), curso: v }]));
  mudarRt = (l) => this.gravarTg(l.filter(([i]) => this.pos[i] != null).map(([i, r]) => { if (r.liga && r.apertar < 2) r.apertar = Math.round(0.3 * this.passo); if (r.liga && r.soltar < 2) r.soltar = Math.round(0.3 * this.passo); return [this.pos[i], { ...this.tg.get(this.pos[i]), modo: r.liga ? 13 : 0, a: r.apertar, b: r.soltar }]; }));
  salvarCurso = async () => {}; salvarLuz = async () => {}; // aqui tudo fica guardado na hora
  limites = async () => ({ min: this.faixa[0] * this.unidade, max: this.faixa[1] * this.unidade, passo: this.unidade, rtMin: Math.max(0.02, this.unidade), rtMax: 2, rtPasso: this.unidade });
  morta = async () => { this.dz = await this.tabela(0x26, 0, TOT * 2, 58); return this.espalhar((s) => ({ topo: this.dz[s * 2] / 100, fundo: this.dz[s * 2 + 1] / 100 }), { topo: 0, fundo: 0 }); };
  async mudarMorta(l) { const t = [...this.dz]; for (const [i, m] of l) if (this.pos[i] != null) t.splice(this.pos[i] * 2, 2, Math.round(m.topo * 100), Math.round(m.fundo * 100)); await this.gravarTabela(0x26, 1, t, 58, 0); this.dz = t; }
  trocas = async () => { this.sw = await this.tabela(0x25, 2, TOT, 58); return this.espalhar((s) => this.sw[s], null); };
  async mudarTrocas(l) { const t = [...this.sw]; for (const [i, v] of l) t[this.pos[i]] = v; await this.gravarTabela(0x25, 1, t, 58, 2); this.sw = t; }
  listaTrocas = async () => { const [b] = await this.ler([0x25]); return [...b.slice(7, 7 + (b[5] << 8 | b[6]))].map((n) => [n, NOMES_SW[n] ?? `Switch ${n}`]); };

  opcoes = async () => { const [b] = await this.ler([0x21, 0, 0, 0, 1, 9], { quer: (x) => x[0] === 0x21 && x[5] === 9 }); return (this.op = { taxa: b[6], ...this.travas() }); };
  travas = () => { let t; try { t = JSON.parse(localStorage.getItem(`rlw-travas-${this.tipo}`)); } catch {} return { win: 1, shifttab: 0, alttab: 0, altf4: 0, ...t }; };
  async mudarOpcoes(o) {
    const { win, shifttab, alttab, altf4 } = o, l = [win, shifttab, alttab, altf4], a = this.op;
    if (!iguais(l, [a.win, a.shifttab, a.alttab, a.altf4])) { await this.pedir([0x14, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, ...l], { quer: (b) => b[0] === 0x14 }); try { localStorage.setItem(`rlw-travas-${this.tipo}`, JSON.stringify({ win, shifttab, alttab, altf4 })); } catch {} }
    if (o.taxa !== this.op.taxa) await this.pedir([0x21, 0, 0, 0, 0, 9, 1, o.taxa], { quer: (b) => b[0] === 0x21, tolera: true }); return (this.op = { ...o }); } // o teclado reinicia
  jogo = async () => null; mudarJogo = async () => null; fundo = async () => null; mudarFundo = async () => null; lateral = async () => null;

  // ---- luz: [efeito, brilho 0-4, velocidade 0-4, cor, segunda cor, sentido, todas as cores, 1 = desligada] ----
  luzCrua = async () => [...(await this.ler([0x07, 1], { quer: (b) => b[0] === 0x07 && b[4] >= 12 }))[0].slice(5, 17)];
  paraTela = (b) => ({ efeito: b[11] ? 0 : deModo(b[0]), brilho: Math.round(b[1] * 52.5), veloc: Math.round(b[2] * 63.5) + 1, cheia: b[10] ? 1 : 0, sentido: b[9], cor: { R: b[3], G: b[4], B: b[5] } });
  luz = async () => this.paraTela(await this.luzCrua());
  async mudarLuz(o) {
    const b = await this.luzCrua(), l = { ...this.paraTela(b), ...o }; if (this.musica) { await this.pedir([0x17, 0, 0, 0, 2, 0, 0], { tolera: true }); this.musica = false; }
    if (l.efeito) b[0] = paraModo(l.efeito); b[1] = Math.max(0, Math.min(4, Math.round(l.brilho / 52.5))); b[2] = Math.max(0, Math.min(4, Math.round((l.veloc - 1) / 63.5))); b.splice(3, 3, l.cor.R, l.cor.G, l.cor.B); b[9] = l.sentido ?? b[9]; b[10] = l.cheia ? 1 : 0; b[11] = l.efeito ? 0 : 1;
    await this.pedir([0x07, 0, 0, 0, 14, ...b], { quer: (x) => x[0] === 0x07, ms: 300, tolera: true }); await dorme(20); const v = await this.luzCrua(); if (!iguais(v, b)) throw new Error('o teclado não guardou a luz'); return this.paraTela(v);
  }
  cores = async () => { this.rgb = await this.tabela(0x09, 0x80, TOT * 3, 54); return this.espalhar((s) => ({ R: this.rgb[s * 3], G: this.rgb[s * 3 + 1], B: this.rgb[s * 3 + 2] }), { R: 0, G: 0, B: 0 }); };
  async pintar(l) { const t = [...this.rgb]; for (const [i, c] of l) if (this.pos[i] != null) t.splice(this.pos[i] * 3, 3, c.R, c.G, c.B); await this.gravarTabela(0x09, 0, t, 54, 0x80); this.rgb = t; }

  // ---- curso ao vivo e calibração ----
  async ligarVivo() { if (this.medindo) return; this.vivos.clear(); const m = Array(COLS).fill(0); for (const i of this.ordem) m[this.pos[i] % COLS] |= 1 << Math.floor(this.pos[i] / COLS); await this.pedir([0x21, 0, 0, 0, 0x18, 2, ...m], { ms: 300, tolera: true }); this.medindo = true; }
  async desligarVivo() { if (!this.medindo) return; this.medindo = false; await this.pedir([0x21, 0, 0, 0, 0x18, 3], { ms: 300, tolera: true }); }
  vivo = async () => { if (!this.medindo) await this.ligarVivo(); await dorme(12); return this.espalhar((s) => this.vivos.get(s) ?? 0, 0); };
  async calibrar(liga) { this.calibrando = true; try { if (liga) { this.calib.clear(); this.falhou = false; } await this.pedir([0x21, 0, 0, 0, 0x18, 8, liga ? 0 : 1], { quer: (b) => b[0] === 0x21, ms: 1000, tolera: true }); } finally { this.calibrando = false; } }
  estadoCalib = async () => { await dorme(30); if (this.falhou) { this.falhou = false; throw new Error('o teclado avisou que a calibração falhou'); } return this.espalhar((s) => ({ adc: 0, mm: 0, ok: this.calib.has(s) }), { adc: 0, mm: 0, ok: false }); };

  // ---- macros: 10 de 256 bytes [número, modo, tamanho(2), repetições(2), 0, 0] + ações [tecla, 10 aperta / 0 solta, espera depois(2)] ----
  async macros() {
    this.mac = []; const out = [];
    for (let n = 0; n < 10; n++) {
      const b = await this.tabela(0x19, 0x80 | n, 256, 58), tam = Math.min(248, b[2] << 8 | b[3]), l = []; this.mac.push(b);
      if (b.every((x) => x === 255) || !tam) { out.push([]); continue; }
      let mouse = false; for (let o = 8; o + 3 < 8 + tam; o += 4) { if (b[o + 1] & 15) mouse = true; l.push({ t: b[o + 1] >> 4 & 1 ? 'aperta' : 'solta', tecla: b[o] }); const ms = b[o + 2] << 8 | b[o + 3]; if (ms) l.push({ t: 'espera', ms: Math.min(60000, ms) }); }
      out.push(mouse ? [255] : escreverMacro(l));
    }
    return (this.lm = out).map((m) => [...m]);
  }
  async mudarMacros(lista) {
    for (const [n, m] of lista.entries()) {
      if (iguais(m, this.lm[n])) continue; const ps = [];
      for (const x of lerMacro(m)) { if (x.t === 'cru' || x.tecla > 255 || (x.tecla >= 0xa5 && x.tecla < 0xe0)) throw new Error('este macro tem uma ação que este teclado não aceita'); if (x.t === 'espera') { if (ps.length) ps.at(-1)[2] = Math.min(65535, ps.at(-1)[2] + x.ms); } else for (const y of x.t === 'toca' ? ['aperta', 'solta'] : [x.t]) ps.push([x.tecla, y === 'aperta' ? 0x10 : 0, x.t === 'toca' ? 10 : 0]); }
      if (ps.length > 62) throw new Error('os macros não cabem no teclado');
      const t = Array(256).fill(0); if (ps.length) { t.splice(0, 6, n, 0, ps.length * 4 >> 8, ps.length * 4 & 255, 0, 1); t.splice(8, ps.length * 4, ...ps.flatMap(([k, a, ms]) => [k, a, ms >> 8, ms & 255])); }
      await this.gravarTabela(0x19, n, t, 58, 0x80 | n); this.mac[n] = t; this.lm[n] = [...m];
    }
  }
}
