// MADLIONS da família do NANO68 (FIRE68, MAD68 R, MAD68 Pro R, NANO68): outro protocolo, outra interface (uso 0 da página 1, 64 bytes), mesmas telas.
// Quadro: 55 comando 0 soma tamanho endereço(2, menor primeiro) 0 dados(até 56); a resposta começa com AA e repete comando, tamanho e endereço.
// Fontes: LibreLions (Apache-2.0, conferido num NANO68 de verdade; só os fatos) e o hub oficial com um teclado simulado ligado nele (24/12/2026). Nenhum código copiado.
// Aqui o mapa tem 3 bytes por tecla e 128 lugares; para as telas ele vira os mesmos códigos e o mesmo desenho de 5 x 15 da outra família.
// Nunca passam: EE (apaga tudo), F2 e o que não estiver nas listas. A8 e A9 (calibração) só saem de `calibrar`.
import { ARB, DESENHO, fabricaDe } from './fggmodelos.js';
import { lerMacro, escreverMacro } from './fgg.js';

const LER = [1, 2, 3, 5, 7, 8, 0x0a, 0x0c, 0xa0, 0xa2, 0xa4, 0xa6], GRAVAR = { 6: 5, 9: 8, 0x0b: 0x0a, 0x0d: 0x0c, 0xa1: 0xa0, 0xa3: 0xa2, 0xa5: 0xa4, 0xa7: 0xa6 }, CALIBRAR = [0xa8, 0xa9];
const COD_ARB = { mt: 0xa000, tgl: 0xa020, dks: 0xa040, macro: 0x7700 }, VAGAS_ARB = 32, FN1 = 0x5221;
const MIDIA = { 0xe2: 0xa8, 0xe9: 0xa9, 0xea: 0xaa, 0xb5: 0xab, 0xb6: 0xac, 0xb7: 0xad, 0xcd: 0xae, 0x183: 0xaf, 0x18a: 0xb1, 0x192: 0xb2, 0x194: 0xb3, 0x221: 0xb4, 0x223: 0xb5, 0x224: 0xb6, 0x225: 0xb7, 0x226: 0xb8, 0x227: 0xb9, 0x22a: 0xba, 0x6f: 0xbd, 0x70: 0xbe }, MIDIA_DE = Object.fromEntries(Object.entries(MIDIA).map(([a, b]) => [b, +a]));
const MOUSE = [[1, 0, 0xd1], [2, 2, 0xd2], [4, 1, 0xd3], [8, 3, 0xd4], [16, 4, 0xd5]], CAMADA_DE = { 1: FN1, 2: 0xe002, 3: 0xe003 };
const CURSO = [4, 4, 3.3, 3.3, 3.7, 3.3, 3.4, 3.4, 3.4, 3.4, 3.4, 3.4, 3.4, 3.4, 3.4]; // curso total de cada tipo de switch, em mm
const PRIORIDADE = { 2: [0, 0], 3: [1, 2], 4: [2, 1], 5: [3, 3] }, TIPO_PAR = { 1: 0x93, 6: 0x95 };
const u16 = (b, i) => b[i] | (b[i + 1] << 8), dois = (v) => [v & 255, (v >> 8) & 255], dorme = (ms) => new Promise((ok) => setTimeout(ok, ms)), iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// 3 bytes do teclado <-> código das telas. O que o app não conhece vira um número grande e volta igual
export function deAcao([a, b, c]) {
  if (a === 0xff || (!a && !b && !c)) return 0;
  if (a === 0x10) { if (!b) return c; if (!c && !(b & (b - 1))) return 224 + Math.log2(b); if (c && c < 224 && b < 16) return b << 8 | c; }
  if (a === 0x20) { const m = MOUSE.find(([x]) => x === b); if (m && !(c - m[1])) return m[2]; }
  if (a === 0x30 && MIDIA[b | c << 8]) return MIDIA[b | c << 8];
  if (a === 0x70 && b < 10 && !c) return COD_ARB.macro + b;
  if (a === 0xf0 && b === 0xff && CAMADA_DE[c]) return CAMADA_DE[c];
  if (a === 0xf0 && b === 0xfe && !c) return 0xe010;
  if (a === 0xf0 && b < 0xfe && !c) return 0xf000 | b;
  return 0x1000000 | a << 16 | b << 8 | c;
}
export function praAcao(v) {
  if (!v) return [0xff, 0, 0];
  if (v & 0x1000000) return [v >> 16 & 255, v >> 8 & 255, v & 255];
  if (v >= 224 && v < 232) return [0x10, 1 << (v - 224), 0];
  if (MIDIA_DE[v]) return [0x30, ...dois(MIDIA_DE[v])];
  const m = MOUSE.find((x) => x[2] === v); if (m) return [0x20, m[0], m[1]];
  if (v < 0xa5) return [0x10, 0, v];
  if (v >= 0x100 && v < 0x1000) return [0x10, v >> 8, v & 255];
  if (v >= COD_ARB.macro && v < COD_ARB.macro + 10) return [0x70, v - COD_ARB.macro, 0];
  const k = Object.entries(CAMADA_DE).find((x) => x[1] === v); if (k) return [0xf0, 0xff, +k[0]];
  if (v === 0xe010) return [0xf0, 0xfe, 0];
  if (v >> 8 === 0xf0) return [0xf0, v & 255, 0];
  throw new Error('este teclado não tem essa função');
}

export class TecladoArb {
  familia = 'arb'; tipo = '68'; cols = 15; passo = 100; cod = COD_ARB; vagas = VAGAS_ARB; fns = [FN1, 0xe003]; nomesCamadas = ['Principal', 'Fn1', 'Fn2 (Mac)', 'Fn3']; paresNoMapa = true; maxCod = 0x1ffffff; desenho = DESENHO[68];
  de = deAcao; pra = praAcao; dksPontos = [10, 35, 35, 10]; extras = []; leituras = LER; // o FLASH68 (vgn.js) troca estas
  constructor(dev) {
    this.dev = dev; this.fila = Promise.resolve(); this.liberado = false; this.trafego = []; this.tempos = {}; this.lidos = new Map(); this.chave = `arb-luz-${dev.productId}`;
    const m = ARB.get(dev.productId); this.nome = m?.nome ?? dev.productName; this.semLuz = !!m?.semLuz; this.modelo = m;
    this.ouvir = (e) => { const b = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength).slice(); if (b[0] === 0xa0) this.aoVivo(b); else this.chegou?.(b); };
  }
  async abrir() { if (!this.dev.opened) await this.dev.open(); this.dev.addEventListener('inputreport', this.ouvir); }
  async fechar() { try { if (this.medindo) await this.desligarVivo(); if (this.versao) await this.pedir(2, { ms: 200 }).catch(() => {}); } catch {} this.dev.removeEventListener('inputreport', this.ouvir); try { await this.dev.close(); } catch {} }
  travar(motivo) { this.liberado = false; this.motivo ??= motivo; }

  pedir(cmd, { end = 0, dados = [], tam = dados.length, ms = 1000 } = {}) {
    if (!this.leituras.includes(cmd) && !(this.liberado && (GRAVAR[cmd] || this.extras.includes(cmd) || (this.calibrando && CALIBRAR.includes(cmd))))) return Promise.reject(new Error('comando bloqueado'));
    const p = new Uint8Array(64); p.set([0x55, cmd, 0, 0, tam, ...dois(end), 0, ...dados]); p[3] = p.slice(4).reduce((a, b) => a + b, 0);
    const r = this.fila.then(() => new Promise((ok, falha) => {
      const fim = (f, v) => { clearTimeout(t); this.chegou = null; f(v); }, t = setTimeout(() => fim(falha, new Error('sem resposta')), ms);
      this.chegou = (b) => {
        if (b[0] !== 0xaa || b[1] !== cmd || (b.slice(4).reduce((x, y) => x + y, 0) & 255) !== b[3] || (cmd > 3 && !CALIBRAR.includes(cmd) && (b[4] !== tam || u16(b, 5) !== end))) return;
        this.trafego.push([p, b]); if (this.trafego.length > 400) this.trafego.shift();
        fim(ok, [...b.slice(8, 8 + b[4])]);
      };
      this.dev.sendReport(0, p).catch((e) => fim(falha, e));
    }));
    this.fila = r.catch(() => {});
    return r;
  }
  async ler(cmd, end, tot) {
    const out = [];
    while (out.length < tot) { const tam = Math.min(55, tot - out.length); for (let vez = 0; ; vez++) try { out.push(...await this.pedir(cmd, { end: end + out.length, tam })); break; } catch (e) { if (vez > 1 || e.message !== 'sem resposta') throw e; } }
    return out;
  }
  async gravar(cmd, end, dados) { // toda gravação é relida
    for (let o = 0; o < dados.length; o += 56) await this.pedir(cmd, { end: end + o, dados: dados.slice(o, o + 56), ms: 2000 });
    if (!iguais(await this.ler(GRAVAR[cmd], end, dados.length), dados)) throw new Error('o teclado não guardou a mudança');
  }

  async identificar() {
    if (!this.modelo) throw new Error('modelo fora da lista');
    await this.pedir(1, { ms: 400 }).catch(() => {});
    const b = await this.pedir(3); if (b.length < 2) throw new Error('resposta desconhecida');
    this.versao = `${b[1].toString(16)}.${b[0].toString(16).padStart(2, '0')}`; this.protocolo = 'NANO68'; this.liberado = true;
    this.info = { modelo: this.nome, versao: this.versao, feito: String.fromCharCode(...b.slice(2)).replace(/\0.*$/s, '') };
  }

  // ---- mapa. O lugar de cada tecla sai do mapa de fábrica do próprio teclado, como no programa oficial ----
  async padrao() { const pad = []; for (let c = 0; c < 4; c++) pad.push(await this.ler(7, c * 0x200, 0x180)); return pad; }
  esperado(livres) { // a coluna da direita muda de um modelo para outro
    const coluna = [73, 76, 74, 75, 78, 77].filter((v) => livres.has(v)), f = fabricaDe('68')[0]; let nc = 0;
    return this.ordem.map((i, k) => (i % 15 === 14 && i < 60 ? coluna[nc++] : f[k]));
  }
  async mapa() {
    const pad = await this.padrao();
    this.km = []; for (let c = 0; c < 4; c++) this.km.push(await this.ler(8, c * 0x200, 0x180));
    this.mt = await this.ler(0xa4, 0, 0xc0); this.tgl = await this.ler(0xa6, 0, 0x60); this.dk = await this.ler(0xa2, 0, 0x300); this.func = await this.ler(5, 0, 56); this.travel = await this.ler(0xa0, 0, 0x400);
    // uma medição interrompida deixa o teclado no modo de leitura e com a luz apagada: volta ao normal
    if (this.func[7] & 8) await this.mudarFunc((f) => { f[7] &= ~8; const v = guardado(this.chave); if (v) f[9] = v; }).catch(() => {});
    const cru = (k) => this.de(pad[0].slice(k * 3, k * 3 + 3)), livres = new Map(); for (let k = 127; k >= 0; k--) { const v = cru(k); if (v) livres.set(v, k); }
    this.pos = {}; this.ordem = this.desenho.flat().map(([l, c]) => l * 15 + c); const esperado = this.esperado(livres); let faltam = 0;
    this.ordem.forEach((i, k) => { const v = esperado[k]; let m = livres.get(v); if (v === FN1 && m == null) m = [0xe002, 0xe003].map((x) => livres.get(x)).find((x) => x != null); if (m == null) faltam++; else this.pos[i] = m; });
    if (faltam) this.travar(`${faltam} teclas do desenho não foram achadas no mapa dele`);
    this.fabrica = pad.map((p) => this.ordem.map((i) => (this.pos[i] == null ? 0 : this.de(p.slice(this.pos[i] * 3, this.pos[i] * 3 + 3)))));
    this.volta = new Map(Object.entries(this.pos).map(([i, m]) => [m, +i])); // lugar no teclado -> tecla do desenho
    this.quem = new Map(); for (const [i, m] of Object.entries(this.pos)) for (const t of [pad[0], this.km[0]]) this.quem.set(t.slice(m * 3, m * 3 + 3).join(), +i); // a leitura ao vivo vem com a função da tecla, não com o lugar
    return Array.from({ length: 4 }, (_, c) => Array.from({ length: 75 }, (_, i) => (this.pos[i] == null ? 0 : this.codigo(c, i))));
  }
  entrada = (c, i) => this.km[c].slice(this.pos[i] * 3, this.pos[i] * 3 + 3);
  codigo(c, i) { const e = this.entrada(c, i); return e[0] === 0x90 ? COD_ARB.dks + e[1] : e[0] === 0x91 ? COD_ARB.tgl + e[1] : e[0] === 0x92 ? COD_ARB.mt + e[1] : ehPar(e) ? this.de(this.mt.slice(e[1] * 6, e[1] * 6 + 3)) : this.de(e); }
  async porEntrada(c, i, e) { const m = this.pos[i]; await this.gravar(9, c * 0x200 + m * 3, e); this.km[c].splice(m * 3, 3, ...e); if (!c) this.quem.set(e.join(), i); }
  porMt = async (v, b) => { await this.gravar(0xa5, v * 6, b); this.mt.splice(v * 6, 6, ...b); };
  usada = (tipo, v) => this.km.some((m) => { for (let k = 0; k < 128; k++) if ((tipo === 0x92 ? m[k * 3] >= 0x92 && m[k * 3] <= 0x95 : m[k * 3] === tipo) && m[k * 3 + 1] === v) return true; return false; });
  vagasLivres = (tp) => { const [b, tam, tipo] = { MT: [this.mt, 6, 0x92], TGL: [this.tgl, 3, 0x91], DKS: [this.dk, 24, 0x90] }[tp]; return Array.from({ length: 32 }, (_, v) => v).filter((v) => b.slice(v * tam, v * tam + tam).every((x) => !x) && !this.usada(tipo, v)); };
  livre = (tp) => this.vagasLivres(tp)[0];
  async gravarTecla(c, i, v) {
    const velha = this.entrada(c, i), nova = v >= 0xa000 && v < 0xa060 ? (v < COD_ARB.tgl ? [0x92, v - COD_ARB.mt, Math.max(1, Math.min(255, Math.round((this.tempos[v - COD_ARB.mt] ?? 200) / 10)))] : v < COD_ARB.dks ? [0x91, v - COD_ARB.tgl, 0] : [0x90, v - COD_ARB.dks, 0]) : this.pra(v);
    if (ehPar(velha)) { // tecla de um par: a função mora na ficha do par
      const n = this.lp.findIndex((p) => p.modo && p.camada === c && (p.a === i || p.b === i));
      if (n >= 0) { const p = { ...this.lp[n] }; await this.mudarPar(n, { modo: 0 }); await this.porEntrada(c, i, nova); if (nova[0] === 0x10) await this.mudarPar(n, p); return v; }
    }
    await this.porEntrada(c, i, nova);
    if (velha[0] >= 0x90 && velha[0] <= 0x92 && !(velha[0] === nova[0] && velha[1] === nova[1]) && !this.usada(velha[0], velha[1])) { // solta a ficha que ficou sem tecla
      const n = velha[1]; if (velha[0] === 0x92) await this.porMt(n, Array(6).fill(0)); else if (velha[0] === 0x91) { await this.gravar(0xa7, n * 3, [0, 0, 0]); this.tgl.fill(0, n * 3, n * 3 + 3); } else { await this.gravar(0xa3, n * 24, Array(24).fill(0)); this.dk.fill(0, n * 24, n * 24 + 24); }
    }
    return v;
  }

  // ---- pares: SOCD, RS e OKS. As duas teclas apontam uma para a outra e cada uma usa uma ficha de MT ----
  async pares() {
    this.lp = [];
    for (let c = 0; c < 4; c++) for (const i of this.ordem) {
      if (this.pos[i] == null) continue;
      const e = this.entrada(c, i), j = this.volta.get(e[2]); if (!ehPar(e) || j == null || this.lp.some((p) => p.camada === c && [p.a, p.b].includes(i))) continue;
      const n = this.travel[this.pos[i] * 8 + 1] >> 4;
      this.lp.push({ modo: e[0] === 0x93 ? 1 : e[0] === 0x95 ? 6 : [2, 3, 4, 5][n] ?? 2, ponto: 0, gap: 0, rt: 0, a: i, b: j, camada: c });
    }
    while (this.lp.length < 16) this.lp.push({ ...VAZIO });
    return this.lp.map((p) => ({ ...p }));
  }
  async prioridade(i, n) { const o = this.pos[i] * 8 + 1; if (this.travel[o] >> 4 === n) return; const e = this.travel.slice(o - 1, o + 7); e[1] = (e[1] & 15) | n << 4; await this.gravar(0xa1, o - 1, e); this.travel.splice(o - 1, 8, ...e); }
  async mudarPar(n, x) {
    const v = this.lp[n];
    if (v?.modo) { const f = [v.a, v.b].map((i) => this.entrada(v.camada, i)[1]); for (const [k, i] of [v.a, v.b].entries()) { await this.porEntrada(v.camada, i, this.mt.slice(f[k] * 6, f[k] * 6 + 3)); await this.prioridade(i, 0); } for (const k of f) await this.porMt(k, Array(6).fill(0)); this.lp[n] = { ...VAZIO }; }
    if (!x.modo) return;
    const c = x.camada ?? 0, tipo = TIPO_PAR[x.modo] ?? 0x94, a = this.entrada(c, x.a), b = this.entrada(c, x.b), f = this.vagasLivres('MT');
    if (a[0] !== 0x10 || b[0] !== 0x10) throw new Error('o par precisa de duas teclas comuns');
    if (f.length < 2) throw new Error('não há mais espaço no teclado para esta função');
    const outra = (e) => (tipo === 0x95 ? [0x14, 0, e[2]] : e);
    await this.porMt(f[0], [...a, ...outra(b)]); await this.porMt(f[1], [...b, ...outra(a)]);
    const [pa, pb] = PRIORIDADE[x.modo] ?? [0, 0]; await this.prioridade(x.a, pa); await this.prioridade(x.b, pb);
    await this.porEntrada(c, x.a, [tipo, f[0], this.pos[x.b]]); await this.porEntrada(c, x.b, [tipo, f[1], this.pos[x.a]]);
    this.lp[n] = { modo: x.modo, ponto: 0, gap: 0, rt: 0, a: x.a, b: x.b, camada: c };
  }
  // ---- MT (0 a 31), TGL (32 a 63) e DKS ----
  toque = async (n) => { if (n >= 32) return { tocar: this.de(this.tgl.slice((n - 32) * 3, (n - 32) * 3 + 3)), segurar: 0, tempo: 200 }; const e = this.km.flatMap((m) => Array.from({ length: 128 }, (_, k) => m.slice(k * 3, k * 3 + 3))).find((x) => x[0] === 0x92 && x[1] === n); this.tempos[n] = e ? e[2] * 10 : 200; return { tocar: this.de(this.mt.slice(n * 6, n * 6 + 3)), segurar: this.de(this.mt.slice(n * 6 + 3, n * 6 + 6)), tempo: this.tempos[n] }; };
  async mudarToque(n, x) {
    if (n >= 32) { const b = this.pra(x.tocar); await this.gravar(0xa7, (n - 32) * 3, b); this.tgl.splice((n - 32) * 3, 3, ...b); return; }
    await this.porMt(n, [...this.pra(x.tocar), ...this.pra(x.segurar)]); this.tempos[n] = x.tempo;
    for (let c = 0; c < 4; c++) for (const i of this.ordem) { const e = this.entrada(c, i); if (e[0] === 0x92 && e[1] === n && e[2] !== Math.round(x.tempo / 10)) await this.gravarTecla(c, i, COD_ARB.mt + n); } // o tempo mora na tecla
  }
  dks = async (n) => { const b = this.dk.slice(n * 24, n * 24 + 24); return Array.from({ length: 4 }, (_, k) => ({ fases: u16(b, 7 + k * 5), tecla: this.de(b.slice(4 + k * 5, 7 + k * 5)) })); };
  async mudarDks(n, l) { const v = this.dk.slice(n * 24, n * 24 + 4), b = [...(v.some(Boolean) ? v : this.dksPontos), ...l.flatMap((x) => [...(x.tecla ? this.pra(x.tecla) : [0, 0, 0]), ...dois(x.tecla ? x.fases : 0)])]; await this.gravar(0xa3, n * 24, b); this.dk.splice(n * 24, 24, ...b); }

  // ---- curso e Rapid Trigger: 8 bytes por tecla; medidas em centésimos de mm, gravadas com 1 a menos ----
  ficha = (i) => (this.pos[i] == null ? [0, 0, 149, 0, 29, 0, 29, 0] : this.travel.slice(this.pos[i] * 8, this.pos[i] * 8 + 8));
  limites = async () => ({ min: 0.1, max: CURSO[this.ficha(this.ordem[0])[0] & 31] ?? 3.3, passo: 0.01, rtMin: 0.05, rtMax: 2.5, rtPasso: 0.01 });
  curso = async () => Array.from({ length: 75 }, (_, i) => (u16(this.ficha(i), 2) & 0x1ff) + 1);
  rt = async () => Array.from({ length: 75 }, (_, i) => { const e = this.ficha(i), m = e[1] & 15; return { liga: m > 0, continuo: m === 2, apertar: (u16(e, 4) & 0x1ff) + 1, soltar: (u16(e, 6) & 0x1ff) + 1 }; });
  async mudarFichas(lista) { // [tecla, função que muda os 8 bytes]
    const novo = [...this.travel], ms = lista.map(([i, f]) => { const o = this.pos[i] * 8, e = novo.slice(o, o + 8); f(e); novo.splice(o, 8, ...e); return this.pos[i]; }), a = Math.min(...ms) * 8, z = Math.max(...ms) * 8 + 8;
    await this.gravar(0xa1, a, novo.slice(a, z)); this.travel = novo;
  }
  mudarCurso = (l) => this.mudarFichas(l.map(([i, v]) => [i, (e) => { const x = (u16(e, 2) & ~0x1ff) | Math.max(0, Math.min(511, v - 1)); [e[2], e[3]] = dois(x); }]));
  mudarRt = (l) => this.mudarFichas(l.map(([i, r]) => [i, (e) => { e[1] = (e[1] & 0xf0) | (r.liga ? (r.continuo ? 2 : 1) : 0); for (const [o, v] of [[4, r.apertar], [6, r.soltar]]) [e[o], e[o + 1]] = dois((u16(e, o) & 0xfe00) | Math.max(0, Math.min(511, v - 1))); }]));
  salvarCurso = async () => {}; salvarLuz = async () => {}; // aqui tudo fica guardado na hora
  morta = async () => { const e = this.ficha(this.ordem[0]); return { topo: (u16(e, 4) >> 9) / 100, fundo: (u16(e, 6) >> 9) / 100 }; };
  async mudarMorta(m) { await this.mudarFichas(this.ordem.map((i) => [i, (e) => { for (const [o, v] of [[4, m.topo], [6, m.fundo]]) [e[o], e[o + 1]] = dois((u16(e, o) & 0x1ff) | Math.round(v * 100) << 9); }])); return { ...m }; }

  // ---- ajustes gerais: um bloco de 56 bytes ----
  async mudarFunc(f, reler = true) { const b = [...this.func]; f(b); if (reler) await this.gravar(6, 0, b); else await this.pedir(6, { dados: b, ms: 2000 }).catch(() => {}); this.func = b; }
  opcoes = async () => { const v = this.func[6]; return { win: v & 1, alttab: v >> 1 & 1, altf4: v >> 2 & 1, menu: v >> 3 & 1, taxa: this.func[4] & 15, filtro: this.func[7] >> 5 }; };
  mudarOpcoes = async (o) => { const taxa = o.taxa !== (this.func[4] & 15); await this.mudarFunc((f) => { f[6] = (f[6] & 0xf0) | o.win | o.alttab << 1 | o.altf4 << 2 | o.menu << 3; f[4] = (f[4] & 0xf0) | o.taxa; f[7] = (f[7] & 31) | o.filtro << 5; }, !taxa); return { ...o }; }; // mudar a taxa reinicia o USB: não dá para reler
  jogo = async () => null; mudarJogo = async () => null;
  fundo = async () => this.func[7] >> 1 & 1;
  mudarFundo = async (v) => { await this.mudarFunc((f) => { f[7] = (f[7] & ~2) | v << 1; }); return v; };

  // ---- luz. Para as telas: 0 desligada, 1 cor por tecla, e os efeitos do teclado com 1 a mais; brilho até 210 e velocidade até 255, como na outra família ----
  luz = async () => { const f = this.func; return { efeito: f[8] === 255 ? 0 : f[8] + 1, brilho: Math.round(f[9] * 2.1), veloc: Math.round((4 - Math.min(4, f[10])) * 63.5) + 1, cheia: f[12] & 1, cor: { R: f[14], G: f[15], B: f[16] } }; };
  async mudarLuz(o) { const l = { ...(await this.luz()), ...o }; await this.mudarFunc((f) => { f[8] = l.efeito ? l.efeito - 1 : 255; f[9] = Math.max(0, Math.min(100, Math.round(l.brilho / 2.1))); f[10] = 4 - Math.max(0, Math.min(4, Math.round((l.veloc - 1) / 63.5))); f[12] = (f[12] & ~1) | (l.cheia ? 1 : 0); f[14] = l.cor.R; f[15] = l.cor.G; f[16] = l.cor.B; }); return this.luz(); }
  cores = async () => { this.leds = await this.ler(0x0a, 0, 0x180); return Array.from({ length: 75 }, (_, i) => { const o = this.pos[i] * 3; return this.pos[i] == null ? { R: 0, G: 0, B: 0 } : { R: this.leds[o], G: this.leds[o + 1], B: this.leds[o + 2] }; }); };
  async pintar(lista) { for (const [i, c] of lista) if (this.pos[i] != null) await this.gravar(0x0b, this.pos[i] * 3, [c.R, c.G, c.B]); }
  lateral = async () => { const f = this.func; return this.modelo.lateral ? { modo: f[24] > 3 ? 0 : f[24] + 1, brilho: f[25], veloc: (4 - Math.min(4, f[26])) * 25, cheia: f[27] & 1, cor: { R: f[29], G: f[30], B: f[31] } } : null; };
  async mudarLateral(l) { await this.mudarFunc((f) => { f[24] = l.modo ? l.modo - 1 : 4; f[25] = l.brilho; f[26] = 4 - Math.round(l.veloc / 25); f[27] = l.cheia ? 1 : 0; f[29] = l.cor.R; f[30] = l.cor.G; f[31] = l.cor.B; }); return this.lateral(); }

  // ---- leitura ao vivo e calibração: no modo de leitura o teclado avisa a cada movimento (A0), com a luz apagada ----
  aoVivo(b) { const i = this.quem?.get([b[1], b[2], b[3]].join()); if (i != null) this.lidos.set(i, { adc: b[4] << 8 | b[5], mm: (b[6] << 8 | b[7]) / 100, ok: b[10] === 0xff }); }
  async ligarVivo() { if (this.medindo) return; guardar(this.chave, this.func[9]); this.antes = this.func[9]; this.lidos.clear(); this.medindo = true; await this.mudarFunc((f) => { f[7] |= 8; f[9] = 0; }); }
  async desligarVivo() { if (!this.medindo) return; this.medindo = false; await this.mudarFunc((f) => { f[7] &= ~8; f[9] = this.antes; }); }
  vivo = async () => { if (!this.medindo) await this.ligarVivo(); await dorme(8); return Array.from({ length: 75 }, (_, i) => this.lidos.get(i)?.mm ?? 0); };
  async calibrar(liga) { this.calibrando = true; try { if (liga) { await this.ligarVivo(); await this.pedir(0xa8, { ms: 1000 }).catch((e) => { if (e.message !== 'sem resposta') throw e; }); } else { await this.pedir(0xa9, { ms: 3000 }).finally(() => this.desligarVivo()); } } finally { this.calibrando = false; } }
  estadoCalib = async () => { await dorme(16); return Array.from({ length: 75 }, (_, i) => this.lidos.get(i) ?? { adc: 0, mm: 0, ok: false }); };

  // ---- macros: 10, em passos de 4 bytes [espera depois(2), tipo e fim, tecla]; para as telas viram o formato da outra família ----
  async macros() {
    const a = this.area = await this.ler(0x0c, 0, 0x400), ini = Array.from({ length: 11 }, (_, k) => u16(a, k * 2));
    return Array.from({ length: 10 }, (_, k) => { const out = []; for (let o = ini[k]; o >= 0x40 && o + 4 <= Math.min(ini[k + 1], 0x400); o += 4) { const [x, y, tp, tecla] = a.slice(o, o + 4); if (!tecla) continue; out.push({ t: tp & 0x40 ? 'aperta' : 'solta', tecla }); if (x | y) out.push({ t: 'espera', ms: Math.min(60000, x | y << 8) }); if (tp & 0x80) break; } return escreverMacro(out); });
  }
  async mudarMacros(lista) {
    const cab = Array(0x40).fill(0), corpo = [];
    lista.forEach((m, k) => {
      const ps = []; for (const x of lerMacro(m)) { if (x.t === 'cru' || x.tecla > 255) throw new Error('este macro tem uma ação que este teclado não aceita'); if (x.t === 'espera') { if (ps.length) ps.at(-1)[0] = Math.min(65535, ps.at(-1)[0] + x.ms); } else for (const y of x.t === 'toca' ? ['aperta', 'solta'] : [x.t]) ps.push([x.t === 'toca' ? 10 : 0, y === 'aperta' ? 0x40 : 0, x.tecla]); }
      [cab[k * 2], cab[k * 2 + 1]] = dois(0x40 + corpo.length);
      ps.forEach(([ms, ap, tecla], j) => corpo.push(...dois(ms), (j === ps.length - 1 ? 0x80 : 0) | ap | (tecla >= 224 ? 1 : 2), tecla));
    });
    [cab[20], cab[21]] = dois(0x40 + corpo.length); if (corpo.length > 0x3c0) throw new Error('os macros não cabem no teclado');
    await this.gravar(0x0d, 0, [...cab, ...corpo]);
  }
}
const VAZIO = { modo: 0, ponto: 0, gap: 0, rt: 0, a: 0, b: 0, camada: 0 }, ehPar = (e) => e[0] >= 0x93 && e[0] <= 0x95;
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch {} }, guardado = (k) => { try { return +localStorage.getItem(k) || 0; } catch { return 0; } };
