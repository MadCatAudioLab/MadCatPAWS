// AULA HERO (magnéticos; VID 372E, interface FF60 uso 61, relatório 9, 63 bytes): protocolo, com os MESMOS métodos de fgg.js, para usar as telas de telafgg.js.
// Quadro: comando, parte, tipo, total de pacotes, número do pacote, tamanho, dados (até 56), soma (255 menos a soma de tudo com o número do relatório). Ler = comando + 80; a resposta repete o cabeçalho.
// Fontes: documentação de projetos abertos que testaram em HERO 68 HE, 68 XS e 84 HE de verdade (hero68-config, aula-hero-configurator, aula-hero68-webdriver, OpenAula, keyboard-protocol; só os fatos)
// e o hub oficial com um teclado simulado ligado nele (24/12/2026): camadas, funções, luz, curso, RT, zona morta, DKS, macros e calibração conferidos nele. Nenhum código copiado.
// FALTA PROVAR NUM TECLADO DE VERDADE com este app. Nunca passam: 7F (modo de gravação) e 06 com total 0 (apaga tudo). Calibração (94 00 e 04) só por `calibrar`.
import { desenhar, DESENHOS, modeloHero, SWITCHES_HERO, CURSO_HERO, LINHAS_AULA, COLUNAS_AULA } from './aulamodelos.js';
import { lerMacro, escreverMacro } from './fgg.js';

const LER = [0x82, 0x83, 0x84, 0x85, 0x86, 0x87, 0x90, 0x92, 0x93, 0x95, 0x96, 0x98, 0x99, 0x9a], GRAVAR = [3, 4, 5, 6, 0x10, 0x11, 0x12, 0x13, 0x15, 0x16, 0x19], AJUSTES = [1, 6, 0x11, 0x13, 0x15, 0x17, 0x18, 0x19, 0x21];
export const podeHero = (p, { grava, calibra } = {}) => LER.includes(p[0]) || (p[0] === 0x94 && (p[1] === 5 || (grava && calibra && [0, 4].includes(p[1])))) || (!!grava && GRAVAR.includes(p[0]) && p[3] > 0 && (p[0] !== 4 || AJUSTES.includes(p[1])));
export const COD_AV = { mt: 0xb000, tgl: 0xb040, dks: 0xb080, end: 0xb0c0, mpt: 0xb100, macro: 0x7700 }, VAGAS_AV = 64;
export const FN1 = 0x5221, FN2 = 0xe002, CRU = 2 ** 32;
const MIDIA = { 0xb5: 0xab, 0xb6: 0xac, 0xb7: 0xad, 0xcd: 0xae, 0xe2: 0xa8, 0xe9: 0xa9, 0xea: 0xaa, 0x183: 0xaf, 0x18a: 0xb1, 0x192: 0xb2, 0x194: 0xb3, 0x221: 0xb4, 0x223: 0xb5, 0x224: 0xb6, 0x225: 0xb7, 0x226: 0xb8, 0x227: 0xb9, 0x22a: 0xba, 0x6f: 0xbd, 0x70: 0xbe }, MIDIA_DE = Object.fromEntries(Object.entries(MIDIA).map(([a, b]) => [b, +a]));
const SISTEMA = { 1: 0xf002, 14: 0xf004, 15: 0xf005 }; // Trava Win, modo Windows, modo Mac. 04 = padrão de fábrica: de fora
const MODOS_MACRO = [1, 2, 4]; // um número de vezes, até outra tecla, enquanto segura
const LUZ_TECLA = [[2, 1, 0], [2, 2, 0], [3, 1, 0], [3, 2, 0], [4, 1, 0], [4, 2, 0], [2, 1, 1], [2, 2, 1], [3, 1, 1], [3, 2, 1], [4, 1, 1], [4, 2, 1]];
const par = (v) => [(v >> 8) & 255, v & 255], u16 = (b, i) => b[i] << 8 | b[i + 1], u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0, quatro = (v) => [Math.floor(v / 2 ** 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
const dorme = (ms) => new Promise((ok) => setTimeout(ok, ms)), iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]), partes = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));

// função de 32 bits do teclado <-> código das telas. O que o app não conhece vira CRU + número e volta igual
export function deHero(v) {
  if (!v) return 0;
  const t = v >>> 24, m = (v >>> 16) & 255, k = (v >>> 8) & 255, u = v & 255;
  if (!t) {
    if (!m && !k) return u;
    if (m && !k && !u && !(m & (m - 1))) return 224 + Math.log2(m);
    if (m && m < 16 && !k !== !u) return m << 8 | (k || u);
  }
  if (t === 1 && k === 1 && !u && m >= 1 && m <= 5) return 0xd0 + m;
  if (t === 2 && MIDIA[v & 0xffff]) return MIDIA[v & 0xffff];
  if (t === 3 && (m !== 1 || k <= 1) && MODOS_MACRO.includes(m) && u < 64) return COD_AV.macro + MODOS_MACRO.indexOf(m) * 64 + u;
  if (v === 0x0d000000) return FN1; if (v === 0x0d010000) return FN2;
  if (t === 7 && !m && !k && SISTEMA[u]) return SISTEMA[u];
  if (t === 9 && !m && !k && u < 3) return 0x7d00 + u;
  if (t === 8) { const i = LUZ_TECLA.findIndex((x) => iguais(x, [m, k, u])); if (i >= 0) return 0x7c00 + i; }
  return CRU + v;
}
export function praHero(c) {
  if (c >= CRU) return c - CRU;
  if (c >= 224 && c < 232) return (1 << (c - 224)) << 16;
  if (MIDIA_DE[c]) return 0x02000000 | MIDIA_DE[c];
  if (c >= 0xd1 && c <= 0xd5) return 0x01000100 | (c - 0xd0) << 16;
  if (c < 0xa5) return c;
  if (c >= 0x100 && c < 0x1000) return (c >> 8) << 16 | (c & 255) << 8;
  if (c >= COD_AV.macro && c < COD_AV.macro + 192) return (0x03000000 | MODOS_MACRO[(c - COD_AV.macro) >> 6] << 16 | 1 << 8 | (c & 63)) >>> 0;
  if (c === FN1) return 0x0d000000; if (c === FN2) return 0x0d010000;
  if (c >= 0x7d00 && c < 0x7d03) return 0x09000000 | (c - 0x7d00);
  const s = Object.keys(SISTEMA).find((x) => SISTEMA[x] === c); if (s) return 0x07000000 | +s;
  if (LUZ_TECLA[c - 0x7c00]) { const [a, b, d] = LUZ_TECLA[c - 0x7c00]; return 0x08000000 | a << 16 | b << 8 | d; }
  throw new Error('este teclado não tem essa função');
}
// DKS: em cada uma das 4 fases, 2 = aperta, 4 = continua, 8 = solta. Fases vizinhas marcadas = tecla segurada entre elas. Nas telas são os bits 0, 3, 6 e 9
export const fasesPara = (m) => [0, 1, 2, 3].map((i) => { const on = (k) => k >= 0 && k < 4 && m >> (k * 3) & 1; return !on(i) ? 0 : (on(i - 1) ? 0 : 2) | (on(i + 1) ? 0 : 8) | (on(i - 1) || on(i + 1) ? 4 : 0); });
export const fasesDe = (b) => b.reduce((m, x, i) => m | (x ? 1 << (i * 3) : 0), 0);

const EFEITOS = [[0, 'Desligada'], [2, 'Cor fixa', 1], [1, 'Cor por tecla'], [3, 'Respiração', 1, 1], [4, 'Arco-íris dos sonhos', 0, 1], ...['Acende ao apertar', 'Caminhada na chuva', 'Roda de arco-íris', 'Ondas ao apertar', 'Céu estrelado', 'Rastro de neve', 'Fluxo contínuo', 'À deriva', 'Sombra', 'Onda senoidal', 'Varredura', 'Cata-vento', 'Cascata colorida', 'Flor', 'Tempestade'].map((n, i) => [i + 5, n, 1, 1])];

export class TecladoHero {
  familia = 'hero'; cod = COD_AV; vagas = VAGAS_AV; fns = [FN1, FN1]; fns2 = FN2; grupo = 3; maxCod = 2 ** 33; efeitos = EFEITOS; mortaPorTecla = true; tipos = ['SOCD', 'MT', 'TGL', 'DKS', 'MPT', 'END']; restaura = true;
  nomesCamadas = ['Windows', 'Windows Fn', 'Windows Fn2', 'Mac', 'Mac Fn', 'Mac Fn2']; perfis = 3; cols = COLUNAS_AULA; fabrica = null; lateralNomes = ['Desligada', 'Onda', 'Ciclo de cores', 'Cor fixa', 'Respiração', 'Corrida'];
  taxas = [[4, '8K'], [5, '4K'], [6, '2K'], [0, '1K'], [1, '500'], [2, '250'], [3, '125']]; sonos = [[1, '30 s'], [2, '1 min'], [4, '2 min'], [10, '5 min'], [20, '10 min'], [40, '20 min'], [60, '30 min'], [0, 'Nunca']];
  constructor(dev) {
    this.dev = dev; this.fila = Promise.resolve(); this.liberado = false; this.trafego = []; this.vivos = new Map(); this.calib = new Map();
    this.rid = dev.collections.find((c) => c.usagePage === 0xff60)?.outputReports?.[0]?.reportId || 9; this.nome = dev.productName;
    this.ouvir = (e) => { const b = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength).slice(); if (!this.solto(b)) this.chegou?.(b); };
  }
  async abrir() { if (!this.dev.opened) await this.dev.open(); this.dev.addEventListener('inputreport', this.ouvir); }
  async fechar() { try { if (this.medindo) await this.desligarVivo(); } catch {} this.dev.removeEventListener('inputreport', this.ouvir); try { await this.dev.close(); } catch {} }
  travar(motivo) { this.liberado = false; this.motivo ??= motivo; }

  // o que o teclado manda sozinho: curso ao vivo (98 01), calibração (94 02) e avisos (FE)
  solto(b) {
    const d = b.slice(6, 6 + b[5]);
    if (b[0] === 0x98 && b[1] === 1) { for (let i = 0; i + 5 < d.length; i += 6) this.vivos.set(u16(d, i), u16(d, i + 2) / this.passo); this.voltou?.(); return true; }
    if (b[0] === 0x94 && b[1] === 2) { for (let i = 0; i + 5 < d.length; i += 6) { const p = u16(d, i), v = u16(d, i + 2); this.calib.set(p, { adc: v & 0x7fff, mm: 0, ok: !(v & 0x8000) || !!this.calib.get(p)?.ok }); } return true; }
    if (b[0] === 0xfe) { if ([7, 9].includes(b[1])) this.aoMudar?.(b[1] === 9 ? 'perfil' : 'sistema', b[2]); return true; }
    return false;
  }
  pedir(cmd, { sub = 0, tipo = 0, tot = 1, n = 0, dados = [], tam = dados.length, ms = 600, espera = true } = {}) {
    const p = new Uint8Array(63); p.set([cmd, sub, tipo, tot, n, tam, ...dados]); p[62] = 255 - (p.reduce((a, b) => a + b, this.rid) & 255);
    if (dados.length > 56 || !podeHero(p, { grava: this.liberado, calibra: this.calibrando })) return Promise.reject(new Error('comando bloqueado'));
    const r = this.fila.then(() => new Promise((ok, falha) => {
      const fim = (f, v) => { clearTimeout(t); this.chegou = null; f(v); }, t = setTimeout(() => fim(falha, new Error('sem resposta')), ms);
      this.chegou = (b) => { if (b[0] !== cmd || b[1] !== sub || b[3] !== tot || b[4] !== n) return; this.trafego.push([p, b]); if (this.trafego.length > 400) this.trafego.shift(); fim(ok, b); };
      this.dev.sendReport(this.rid, p).then(() => espera || fim(ok, null), (e) => fim(falha, e));
    }));
    this.fila = r.catch(() => {});
    return r;
  }
  async ler(cmd, o = {}) { for (let vez = 0; ; vez++) try { return await this.pedir(cmd, o); } catch (e) { if (vez > 2 || e.message !== 'sem resposta') throw e; } } // só leitura se repete
  dados = async (cmd, o) => [...(await this.ler(cmd, o)).slice(6, 62)];
  // fichas por tecla: manda os números das teclas e recebe número + ficha
  async fichas(cmd, tam, posicoes, sub = 0) {
    const out = new Map();
    for (const l of partes(posicoes, Math.floor(56 / (tam + 2)))) {
      const b = await this.dados(cmd, { sub, dados: l.flatMap(par) });
      l.forEach((p, i) => { const f = b.slice(i * (tam + 2), i * (tam + 2) + tam + 2); if (u16(f, 0) !== p) throw new Error(`o teclado respondeu outra tecla (${u16(f, 0)} em vez de ${p})`); out.set(p, f.slice(2)); });
    }
    return out;
  }
  async gravarFichas(cmd, tam, lista, { sub = 0, numerado = false } = {}) { // lista: [número da tecla, ficha]; relê no fim
    const ps = partes(lista, Math.floor(56 / (tam + 2)));
    for (const [k, l] of ps.entries()) await this.pedir(cmd, { sub, dados: l.flatMap(([p, f]) => [...par(p), ...f]), ms: 1500, ...(numerado && { tot: ps.length, n: k }) });
    const v = await this.fichas(cmd | 0x80, tam, lista.map(([p]) => p), sub);
    if (!lista.every(([p, f]) => iguais(v.get(p), f))) throw new Error('o teclado não guardou a mudança');
  }

  async identificar() {
    const b = await this.dados(0x82, { sub: 1, tam: 6 }), id = b.slice(0, 6).reduce((a, x) => a * 256 + x, 0), m = modeloHero(id, this.dev.productName);
    if (!id && !m) throw new Error('o teclado não informou o modelo');
    const f = await this.dados(0x82, { sub: 2, tam: 1 }); this.versao = `${f[1]}.${f[0].toString(16).padStart(2, '0')}`; this.protocolo = 'AULA HERO';
    const um = async (s) => (await this.dados(0x82, { sub: s }).catch(() => [0]))[0], passo = (await um(8)) || (await um(6)) || 10;
    this.passo = 1000 / passo; this.info = { modelo: m?.nome ?? this.dev.productName, id: id.toString(16), versao: this.versao, passo };
    if (!m) throw new Error(`modelo fora da lista (${id.toString(16)}, ${this.dev.productName})`);
    this.nome = m.nome; this.tipo = m.tipo; Object.assign(this, desenhar(DESENHOS[m.tipo]));
    this.ordem = Object.keys(this.pos).map(Number); this.lugar = new Map(this.ordem.map((i) => [this.pos[i], i])); this.todas = this.ordem.map((i) => this.pos[i]); this.liberado = true;
    if (/JIS/.test(this.nome)) this.recado = 'O desenho é o do modelo americano: as teclas que só existem no JIS não aparecem.';
  }
  espalhar = (m, f, vazio) => Array.from({ length: LINHAS_AULA * COLUNAS_AULA }, (_, i) => (this.pos[i] == null ? vazio : f(m.get(this.pos[i]))));

  // ---- mapa: 6 camadas (Windows 0, 1, 2 e Mac 4, 5, 6). As avançadas ficam numa lista à parte, por camada ----
  parteDe = (c) => (c < 3 ? c : c + 1);
  async mapa() {
    this.km = []; this.av = new Map(); this.livres = {}; this.lp = [];
    for (let c = 0; c < 6; c++) this.km.push(await this.fichas(0x83, 4, this.todas, this.parteDe(c)));
    for (const c of [0, 3]) {
      const r = await this.ler(0x92, { sub: this.parteDe(c) }).catch(() => { this.semAv = true; return Array(6).fill(0); }), ps = Array.from({ length: r[5] >> 1 }, (_, i) => u16(r, 6 + i * 2));
      for (const p of ps) if (this.lugar.has(p)) this.guardarAv(c, p, await this.ler(0x92, { sub: this.parteDe(c), dados: par(p) }));
    }
    return this.km.map((m, c) => Array.from({ length: LINHAS_AULA * COLUNAS_AULA }, (_, i) => (this.pos[i] == null ? 0 : this.av.get(`${c}-${i}`) ?? deHero(u32(m.get(this.pos[i]), 0)))));
  }
  fichasAv = { MT: {}, TGL: {}, DKS: {}, END: {}, MPT: {} };
  livre = (tp) => { const em = new Set(this.av.values()), base = COD_AV[tp.toLowerCase()]; return Array.from({ length: VAGAS_AV }, (_, i) => i).find((i) => !em.has(base + i)); };
  guardarAv(c, p, b) {
    const i = this.lugar.get(p), poe = (tp, x) => { const n = this.livre(tp); this.fichasAv[tp][n] = x; this.av.set(`${c}-${i}`, COD_AV[tp.toLowerCase()] + n); }, f = (o) => deHero(u32(b, o));
    if (b[2] === 1) poe('TGL', { tocar: f(8), segurar: 0, tempo: u16(b, 12) });
    else if (b[2] === 2) poe('MT', { segurar: f(8), tocar: f(12), tempo: u16(b, 16) });
    else if (b[2] === 3) poe('DKS', { alturas: [8, 10, 12, 14].map((o) => u16(b, o)), l: [0, 1, 2, 3].map((k) => ({ tecla: f(16 + k * 8), fases: fasesDe([...b.slice(20 + k * 8, 24 + k * 8)]) })) });
    else if (b[2] === 5) poe('MPT', Array.from({ length: Math.min(3, b[8]) }, (_, k) => ({ tecla: f(9 + k * 6), ponto: u16(b, 13 + k * 6) })));
    else if (b[2] === 6) poe('END', { tocar: f(8), segurar: 0, tempo: 0 });
    else if (b[2] === 4) { const l = [7, 9].map((o) => this.lugar.get(u16(b, o))); if (b[6] === 2 && l.every((x) => x != null) && !this.lp.some((x) => x.camada === c && x.a === l[0] && x.b === l[1])) this.lp.push({ modo: b[11] + 2, ponto: 0, gap: 0, rt: 0, a: l[0], b: l[1], camada: c }); }
  }
  apagarAv = async (c, i) => { await this.pedir(0x12, { sub: this.parteDe(c), tam: 2, dados: par(this.pos[i]) }); };
  async gravarAv(c, i, tipo, dados, tam = dados.length) {
    await this.pedir(0x12, { sub: this.parteDe(c), tipo, tam, dados, ms: 1500 });
    const b = await this.ler(0x92, { sub: this.parteDe(c), dados: par(this.pos[i]) });
    if (b[2] !== tipo || !iguais([...b.slice(6, 6 + dados.length)], dados)) throw new Error('o teclado não guardou a função avançada');
  }
  async gravarTecla(c, i, v) {
    const p = par(this.pos[i]), k = `${c}-${i}`, avancada = v >= COD_AV.mt && v < COD_AV.mpt + VAGAS_AV, f = (x) => quatro(praHero(x));
    if (this.av.has(k) && this.av.get(k) !== v) { await this.apagarAv(c, i); this.av.delete(k); }
    if (!avancada) { await this.gravarFichas(3, 4, [[this.pos[i], quatro(praHero(v))]], { sub: this.parteDe(c) }); this.km[c].set(this.pos[i], quatro(praHero(v))); return v; }
    const [tp, n] = vagaAv(v), x = this.fichasAv[tp][n]; if (!x) throw new Error('função avançada sem conteúdo');
    if (tp === 'TGL') await this.gravarAv(c, i, 1, [...p, ...f(x.tocar), ...par(x.tempo)]);
    else if (tp === 'MT') await this.gravarAv(c, i, 2, [...p, ...f(x.segurar), ...f(x.tocar), ...par(x.tempo)]);
    else if (tp === 'END') await this.gravarAv(c, i, 6, [...p, ...f(x.tocar)]);
    else if (tp === 'MPT') await this.gravarAv(c, i, 5, [...p, x.length, ...x.flatMap((y) => [...f(y.tecla), ...par(y.ponto)])]);
    else { const l = x.l ?? x, a = x.alturas ?? [0.5, 3, 2.9, 0.6].map((m) => Math.round(m * this.passo)); await this.gravarAv(c, i, 3, [...p, ...a.flatMap(par), ...l.flatMap((y) => [...f(y.tecla), ...fasesPara(y.tecla ? y.fases : 0)])]); }
    this.av.set(k, v); return v;
  }
  // mudar a ficha de uma função em uso regrava a tecla que a tem
  async trocarFicha(tp, n, x) { this.fichasAv[tp][n] = x; const v = COD_AV[tp.toLowerCase()] + n; for (const [k, w] of [...this.av]) if (w === v) { const [c, i] = k.split('-').map(Number); await this.gravarTecla(c, i, v); } }
  qualToque = (n) => [['MT', 'TGL', 'END'][Math.floor(n / VAGAS_AV)], n % VAGAS_AV];
  toque = async (n) => { const [tp, i] = this.qualToque(n); return { ...this.fichasAv[tp][i] }; };
  mudarToque = (n, x) => { const [tp, i] = this.qualToque(n); return this.trocarFicha(tp, i, { ...x }); };
  dks = async (n) => { const x = this.fichasAv.DKS[n]; return x.l.map((y) => ({ ...y })); };
  mudarDks = (n, l) => this.trocarFicha('DKS', n, { alturas: this.fichasAv.DKS[n]?.alturas, l: l.map((y) => ({ ...y })) });
  mpt = async (n) => this.fichasAv.MPT[n].map((y) => ({ ...y }));
  mudarMpt = (n, l) => this.trocarFicha('MPT', n, l.map((y) => ({ ...y })));
  pares = async () => { if (this.semAv) throw new Error('o teclado não informou as teclas avançadas'); while (this.lp.length < 20) this.lp.push({ modo: 0, ponto: 0, gap: 0, rt: 0, a: 0, b: 0, camada: 0 }); return this.lp.map((p) => ({ ...p })); };
  async mudarPar(n, x) {
    const v = this.lp[n]; if (v?.modo) { await this.apagarAv(v.camada, v.a); await this.apagarAv(v.camada, v.b); this.lp[n] = { modo: 0, ponto: 0, gap: 0, rt: 0, a: 0, b: 0, camada: 0 }; }
    if (!x.modo) return;
    const c = x.camada ?? 0; await this.gravarAv(c, x.a, 4, [2, ...par(this.pos[x.a]), ...par(this.pos[x.b]), x.modo - 2]);
    this.lp[n] = { modo: x.modo, ponto: 0, gap: 0, rt: 0, a: x.a, b: x.b, camada: c };
  }
  async restaurarCamada(c) { await this.pedir(0x11, { sub: this.parteDe(c), dados: [1], ms: 3000 }); }

  // ---- curso, Rapid Trigger, zona morta e switches ----
  async limites() {
    const t = await this.trocas().catch(() => null), l = t ? [...new Set(t.filter((x) => x != null))] : [], max = Math.min(...l.map((x) => CURSO_HERO[x] ?? 3.4), 4);
    return { min: 0.1, max: l.length ? max : 3.4, passo: Math.max(0.01, 1 / this.passo), rtMin: Math.max(0.01, 1 / this.passo), rtMax: 2, rtPasso: Math.max(0.01, 1 / this.passo) };
  }
  parteMac = async () => ((await this.dados(0x84, { sub: 0x11 }))[0] === 1 ? 4 : 0); // no modo Mac o hub lê e grava curso e RT na parte 4
  curso = async () => this.espalhar(await this.fichas(0x93, 3, this.todas, await this.parteMac()), (f) => u16(f, 0), 0);
  rt = async () => this.espalhar(await this.fichas(0x99, 6, this.todas, await this.parteMac()), (f) => ({ liga: f[0] > 0, continuo: f[0] === 2, apertar: u16(f, 1), soltar: u16(f, 3) }), { liga: false, continuo: false, apertar: 0, soltar: 0 });
  mudarCurso = async (l) => this.gravarFichas(0x13, 3, l.filter(([i]) => this.pos[i] != null).map(([i, v]) => [this.pos[i], [...par(v), 1]]), { sub: await this.parteMac() });
  mudarRt = async (l) => this.gravarFichas(0x19, 6, l.filter(([i]) => this.pos[i] != null).map(([i, r]) => [this.pos[i], [r.liga ? (r.continuo ? 2 : 1) : 0, ...par(r.apertar), ...par(r.soltar), 1]]), { sub: await this.parteMac() });
  salvarCurso = async () => {}; salvarLuz = async () => {}; // aqui tudo fica guardado na hora
  morta = async () => this.espalhar(await this.fichas(0x96, 6, this.todas), (f) => ({ topo: f[5] ? u16(f, 0) / this.passo : 0, fundo: f[5] ? u16(f, 2) / this.passo : 0 }), { topo: 0, fundo: 0 });
  mudarMorta = (l) => this.gravarFichas(0x16, 6, l.filter(([i]) => this.pos[i] != null).map(([i, m]) => [this.pos[i], [...par(Math.round(m.topo * this.passo)), ...par(Math.round(m.fundo * this.passo)), 1, m.topo || m.fundo ? 1 : 0]]));
  trocas = async () => this.espalhar(await this.fichas(0x95, 1, this.todas), (f) => f[0], null);
  mudarTrocas = (l) => this.gravarFichas(0x15, 1, l.map(([i, v]) => [this.pos[i], [v]]));
  async listaTrocas() { const b = await this.dados(0x82, { sub: 3 }).catch(() => []); return [...SWITCHES_HERO].filter(([n]) => b[n >> 3] >> (n & 7) & 1); }

  // ---- ajustes soltos ----
  um = async (s) => (await this.dados(0x84, { sub: s, tam: 1 }).catch(() => [null]))[0];
  opcoes = async () => { const wasd = (await this.dados(0x82, { sub: 0x0d }).catch(() => [0]))[0] & 16; return { mac: await this.um(0x11), win: await this.um(0x15), engasgo: await this.um(0x18), autocal: await this.um(0x19), taxa: await this.um(0x17), sono: await this.um(0x13), wasd: wasd ? await this.um(0x21) : null }; };
  async mudarOpcoes(o) {
    const antes = await this.opcoes();
    for (const [k, s] of [['mac', 0x11], ['win', 0x15], ['engasgo', 0x18], ['autocal', 0x19], ['sono', 0x13], ['wasd', 0x21], ['taxa', 0x17]]) if (o[k] != null && o[k] !== antes[k]) {
      if (k === 'taxa') { await this.pedir(4, { sub: s, dados: [o[k]], ms: 1000 }).catch((e) => { if (e.message !== 'sem resposta') throw e; }); break; } // o teclado reconecta
      await this.pedir(4, { sub: s, dados: [o[k]] }); if ((await this.um(s)) !== o[k]) throw new Error('o teclado não guardou o ajuste');
    }
    return { ...o };
  }
  jogo = async () => null; mudarJogo = async () => null; fundo = async () => null; mudarFundo = async () => null;
  perfil = async () => (await this.dados(0x90, { tam: 1 }))[0];
  async mudarPerfil(n) { await this.pedir(0x10, { dados: [n] }); await dorme(150); if ((await this.perfil()) !== n) throw new Error('o teclado não trocou de perfil'); }
  async nomesPerfis() { const out = []; for (let i = 0; i < 3; i++) { const b = await this.dados(0x9a, { sub: i, tam: 1 }).catch(() => [255]); out.push(b[0] && b[0] < 56 ? new TextDecoder().decode(new Uint8Array(b.slice(1, 1 + b[0]))) : null); } return out; }

  // ---- luz. Nas telas: 0 desligada, 1 cor por tecla (19 no teclado) e os efeitos com 1 a mais; brilho até 210 e velocidade até 255 ----
  async zona(z) { const b = await this.dados(0x84, { sub: z, tam: 0 }); return { modo: b[0], cheia: (b[1] & 15) === 7 ? 1 : 0, sentido: b[1] >> 4, cor: { R: b[2], G: b[3], B: b[4] }, brilho: b[5], veloc: b[6] }; }
  async mudarZona(z, x) {
    const d = [x.modo, (x.cheia ? 7 : 0) | x.sentido << 4, x.cor.R, x.cor.G, x.cor.B, x.brilho, x.veloc]; await this.pedir(4, { sub: z, dados: d });
    const v = await this.zona(z); if (v.modo !== x.modo || (x.modo && (v.cheia !== x.cheia || v.brilho !== x.brilho))) throw new Error('o teclado não guardou a luz'); return v;
  }
  paraTela = (v) => ({ efeito: v.modo === 0 ? 0 : v.modo === 19 ? 1 : v.modo + 1, brilho: Math.round(v.brilho * 10.5), veloc: Math.round(v.veloc * 63.5) + 1, cheia: v.cheia, cor: v.cor, sentido: v.sentido });
  luz = async () => this.paraTela(await this.zona(1));
  async mudarLuz(o) { const l = { ...(await this.luz()), ...o }; return this.paraTela(await this.mudarZona(1, { modo: l.efeito === 0 ? 0 : l.efeito === 1 ? 19 : l.efeito - 1, cheia: l.cheia ? 1 : 0, sentido: l.sentido ?? 0, cor: l.cor, brilho: Math.max(0, Math.min(20, Math.round(l.brilho / 10.5))), veloc: Math.max(0, Math.min(4, Math.round((l.veloc - 1) / 63.5))) })); }
  cores = async () => this.espalhar(await this.fichas(0x86, 3, this.todas), (f) => ({ R: f[0], G: f[1], B: f[2] }), { R: 0, G: 0, B: 0 });
  pintar = (l) => { const x = l.filter(([i]) => this.pos[i] != null).map(([i, c]) => [this.pos[i], [c.R, c.G, c.B]]); return x.length ? this.gravarFichas(6, 3, x, { numerado: true }) : Promise.resolve(); };
  lateral = async () => { const z = await this.zona(6).catch(() => null); return !z || (!z.modo && !z.brilho && !z.veloc && !z.cor.R && !z.cor.G && !z.cor.B) || z.modo > 5 ? null : { modo: z.modo, brilho: z.brilho * 25, veloc: z.veloc * 25, cheia: z.cheia, cor: z.cor, sentido: z.sentido }; };
  async mudarLateral(l) { await this.mudarZona(6, { modo: l.modo, cheia: l.cheia ? 1 : 0, sentido: l.sentido ?? 0, cor: l.cor, brilho: Math.round(l.brilho / 25), veloc: Math.round(l.veloc / 25) }); return this.lateral().then((v) => v ?? l); }

  // ---- curso ao vivo e calibração. No máximo 9 teclas por pedido: com 28 um teclado reiniciou (nota do aula-hero68-webdriver) ----
  async ligarVivo() { if (this.medindo) return; this.vivos.clear(); await this.pedir(0x98, { sub: 0 }); this.medindo = true; }
  async desligarVivo() { if (!this.medindo) return; this.medindo = false; await this.pedir(0x98, { sub: 2 }); }
  async vivo() {
    if (!this.medindo) await this.ligarVivo();
    for (const l of partes(this.todas, 9)) { const veio = new Promise((ok) => { this.voltou = ok; setTimeout(ok, 60); }); await this.pedir(0x98, { sub: 1, dados: l.flatMap(par), espera: false }); await veio; }
    return this.espalhar(this.vivos, (v) => v ?? 0, 0);
  }
  async calibrar(liga) {
    this.calibrando = true; clearInterval(this.batida);
    if (liga) { this.calib.clear(); await this.pedir(0x94, { sub: 0, ms: 1000 }); this.batida = setInterval(() => this.pedir(0x94, { sub: 0, ms: 300 }).catch(() => {}), 1000); return; }
    try { let ok = false; for (let k = 0; k < 3; k++) { if (k) await dorme(100); ok = await this.pedir(0x94, { sub: 4, ms: 1000 }).then(() => true, () => ok); } if (!ok) throw new Error('sem resposta'); } finally { this.calibrando = false; }
  }
  estadoCalib = async () => { await dorme(30); return this.espalhar(this.calib, (v) => v ?? { adc: 0, mm: 0, ok: false }, { adc: 0, mm: 0, ok: false }); };

  // ---- macros: tabela [início, tamanho] de cada um, depois [tamanho do nome, nome, ações de 4 bytes]. Ação: tipo (80 = solta, 20 = mouse) com a espera, e a tecla. A espera vem depois da ação ----
  async trecho(tam) { const out = [], tot = Math.ceil(tam / 56); for (let n = 0; n < tot; n++) { const q = Math.min(56, tam - n * 56), b = await this.ler(0x85, { sub: (n * 56) >> 8, tipo: (n * 56) & 255, tot, n, tam: q }); out.push(...b.slice(6, 6 + q)); } return out; }
  async macros() {
    this.nomesMacro = Array(16).fill(''); const c = await this.trecho(8), ini = c[0] | c[1] << 8, n = ini / 4; let tudo = [];
    if (ini && ini % 4 === 0 && n <= 64) { const t = await this.trecho(ini), k = (n - 1) * 4, fim = (t[k] | t[k + 1] << 8) + (t[k + 2] | t[k + 3] << 8); if (fim <= 0x2000) tudo = await this.trecho(fim); }
    const lista = Array.from({ length: Math.max(16, tudo.length ? n : 0) }, (_, i) => {
      if (i * 4 >= ini || !tudo.length) return [];
      const o = tudo[i * 4] | tudo[i * 4 + 1] << 8, tam = tudo[i * 4 + 2] | tudo[i * 4 + 3] << 8, nn = tudo[o] ?? 0, l = []; this.nomesMacro[i] = new TextDecoder().decode(new Uint8Array(tudo.slice(o + 1, o + 1 + nn)));
      for (let p = o + 1 + nn; p + 4 <= o + tam; p += 4) { const tp = tudo[p], ms = (tp & 15) << 16 | tudo[p + 1] << 8 | tudo[p + 2]; let tecla = tudo[p + 3]; if (tp & 0x20) tecla = 0xd1 + [1, 2, 4, 8, 16].indexOf(tecla); if (tecla < 0xd1 && tp & 0x20) continue; l.push({ t: tp & 0x80 ? 'solta' : 'aperta', tecla }); if (ms) l.push({ t: 'espera', ms: Math.min(60000, ms) }); }
      return escreverMacro(l);
    });
    return lista;
  }
  async mudarMacros(lista) {
    const usados = lista.reduce((a, m, i) => (m.length ? i + 1 : a), 0), blocos = lista.slice(0, usados).map((m, i) => {
      const nome = [...new TextEncoder().encode(this.nomesMacro?.[i] || `M${i + 1}`)].slice(0, 30), ps = [];
      for (const x of lerMacro(m)) { if (x.t === 'cru' || x.tecla > 255) throw new Error('este macro tem uma ação que este teclado não aceita'); if (x.t === 'espera') { if (ps.length) ps.at(-1)[1] = Math.min(0xfffff, ps.at(-1)[1] + x.ms); } else for (const y of x.t === 'toca' ? ['aperta', 'solta'] : [x.t]) { const mouse = x.tecla >= 0xd1 && x.tecla <= 0xd5; ps.push([(y === 'solta' ? 0x80 : 0) | (mouse ? 0x20 : 0), x.t === 'toca' ? 10 : 0, mouse ? 1 << (x.tecla - 0xd1) : x.tecla]); } }
      return [nome.length, ...nome, ...ps.flatMap(([a, ms, k]) => [a | ms >> 16, ms >> 8 & 255, ms & 255, k])];
    });
    let o = blocos.length * 4; const tab = blocos.flatMap((b) => { const x = [o & 255, o >> 8, b.length & 255, b.length >> 8]; o += b.length; return x; }), tudo = blocos.length ? [...tab, ...blocos.flat()] : [0, 0, 0, 0];
    if (tudo.length > 2048) throw new Error('os macros não cabem no teclado');
    const ps = partes(tudo, 56); for (const [n, d] of ps.entries()) await this.pedir(5, { tipo: (n * 56) >> 8, tot: ps.length, n, dados: d, ms: 1500 });
    if (!iguais(await this.trecho(tudo.length), tudo)) throw new Error('o teclado não guardou os macros');
  }
}
export const vagaAv = (c) => (c >= COD_AV.mt && c < COD_AV.mpt + VAGAS_AV ? [['MT', 'TGL', 'DKS', 'END', 'MPT'][(c - COD_AV.mt) >> 6], c & 63] : null);
