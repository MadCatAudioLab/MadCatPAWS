// AULA MINI 60/68 HE e F75 HE (interface FF68 uso 61, 64 bytes): protocolo, com os MESMOS métodos de fgg.js, para usar as telas de telafgg.js.
// Quadro: AA comando tamanho endereço(2, menor primeiro) 0 último 0 dados(até 56); a resposta começa com 55 e repete comando e endereço. Tudo são blocos de memória, lidos e gravados inteiros.
// Fontes: projetos abertos que testaram em MINI60HE MAX e MINI 60 HE PRO de verdade (keyboard-protocol, Aether-HE, aula-he-socd-switcher; só os fatos) e o hub oficial com um teclado simulado ligado nele
// (24/12/2026): funções, SOCD, RS, MT, TGL, DKS, macros, luz e calibração conferidos nele. Nenhum código copiado.
// FALTA PROVAR NUM TECLADO DE VERDADE com este app. Nunca passam: 4F e 80 a 86 (firmware) e 0F (fábrica), fora 0F 05, que limpa a calibração antes de refazer, como o hub, e só sai de `calibrar`.
import { desenhar, DESENHOS, LINHAS_AULA, COLUNAS_AULA } from './aulamodelos.js';
import { lerMacro, escreverMacro } from './fgg.js';
import { COD_AV, VAGAS_AV, FN1, CRU, vagaAv } from './hero.js';

const TAM = { 0x10: 56, 0x11: 56, 0x12: 512, 0x13: 16, 0x14: 512, 0x16: 512, 0x17: 1024, 0x18: 1024 }, LER = [0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17, 0x18], GRAVAR = [0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28], AO_VIVO = [0x66, 0x67], CALIBRAR = [0x64, 0x65];
export const podeHfd = (c, tam, { grava, calibra } = {}) => LER.includes(c) || AO_VIVO.includes(c) || (!!grava && GRAVAR.includes(c)) || (!!grava && !!calibra && (CALIBRAR.includes(c) || (c === 0x0f && tam === 5)));
const ANSI = { 0: 0x29, 13: 0x80, 14: 0x81, 15: 0x7f, 16: 0x35, 27: 0x2d, 28: 0x2e, 32: 0x2b, 60: 0x31, 48: 0x39, 76: 0x28, 64: 0xe1, 75: 0xe5, 80: 0xe0, 81: 0xe3, 82: 0xe2, 83: 0x2c, 84: 0xe6, 85: FN1, 86: 0x65, 87: 0xe4, 88: 0x50, 89: 0x51, 90: 0x52, 91: 0x4f, 92: 0x2a, 103: 0x49, 104: 0x4a, 105: 0x4b, 106: 0x4c, 107: 0x4d, 108: 0x4e };
for (const [de, l] of [[1, [58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69]], [17, [30, 31, 32, 33, 34, 35, 36, 37, 38, 39]], [33, [20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48]], [49, [4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52]], [65, [29, 27, 6, 25, 5, 17, 16, 54, 55, 56]]]) l.forEach((v, i) => { ANSI[de + i] = v; });
const MIDIA = { 0xb5: 0xab, 0xb6: 0xac, 0xb7: 0xad, 0xcd: 0xae, 0xe2: 0xa8, 0xe9: 0xa9, 0xea: 0xaa, 0x183: 0xaf, 0x18a: 0xb1, 0x192: 0xb2, 0x194: 0xb3, 0x221: 0xb4, 0x223: 0xb5, 0x224: 0xb6, 0x225: 0xb7, 0x226: 0xb8, 0x227: 0xb9, 0x22a: 0xba, 0x6f: 0xbd, 0x70: 0xbe }, MIDIA_DE = Object.fromEntries(Object.entries(MIDIA).map(([a, b]) => [b, +a]));
const MOUSE = [[1, 0xd1], [2, 0xd2], [4, 0xd3], [8, 0xd4], [16, 0xd5]];
const SWITCHES = [[0, 'Smoke Cloud', 3.4], [1, 'Graywood / Wing Chun', 3.3], [2, 'Magnetic Jade Pro', 3.3], [3, 'Magnet King', 3.3], [4, 'Black King', 3.4], [5, 'Spiritcloud', 3.4], [7, 'Fengyun', 3.4]];
const EFEITOS = [[0, 'Desligada'], [2, 'Cor fixa', 1], [1, 'Cor por tecla'], ...['Acende ao apertar', 'Apaga ao apertar', 'Céu estrelado', 'Neve', 'Florescer', 'Respiração', 'Ciclo de cores', 'Fonte colorida', 'Cruz colorida', 'À deriva', 'Vai e volta', 'Disparo ao apertar', 'Ação dupla', 'Ondas ao apertar', 'Fluxo contínuo', 'Montanhas', 'Chuva fina', 'Vaivém'].map((n, i) => [i + 3, n, 1, 1])];
export const VID_HFD = [0x0c45, 0x38a6];
export const MODELOS_HFD = { 0x8032: ['MINI 60 HE', 'm60', true], 0x80a1: ['MINI60HE MAX', 'm60'], 0x80b2: ['MINI 60 HE PRO', 'm60'], 0x80a2: ['MINI 60 HE PRO', 'm60'], 0x2722: ['MINI 68 HE', 'm68'], 0x2723: ['MINI 68 HE PRO', 'm68'], 0x2724: ['MINI68 HE MAX', 'm68'], 0x2729: ['F75 HE', 'f75'], 0x2742: ['F75 HE', 'f75b'] };
const u16 = (b, i) => b[i] | b[i + 1] << 8, dois = (v) => [v & 255, (v >> 8) & 255], iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]), dorme = (ms) => new Promise((ok) => setTimeout(ok, ms)), VAZIO = { modo: 0, ponto: 0, gap: 0, rt: 0, a: 0, b: 0, camada: 0 };
const SOCD_DE = { 1: 3, 2: 4, 3: 2, 4: 5 }, SOCD_PARA = { 2: 3, 3: 1, 4: 2, 5: 4 };

export class TecladoHfd {
  familia = 'hfd'; cod = COD_AV; vagas = VAGAS_AV; fns = [FN1]; nomesCamadas = ['Principal', 'Fn']; grupo = 2; maxCod = 2 ** 33; efeitos = EFEITOS; tipos = ['SOCD', 'RS', 'MT', 'TGL', 'DKS']; cols = COLUNAS_AULA; passo = 100; paresNoMapa = true; soTeclas = true; semTempoTgl = true; fnLista = [0, 1, FN1]; mouseLista = [0xd1, 0xd2, 0xd3, 0xd4, 0xd5, 0xd9, 0xda]; sentidos = ['Normal', 'Invertido']; sonos = [[1, '1 min'], [2, '2 min'], [5, '5 min'], [10, '10 min'], [20, '20 min'], [30, '30 min']];
  taxas = [[6, '8K'], [5, '4K'], [4, '2K'], [3, '1K'], [2, '500'], [1, '250'], [0, '125']];
  constructor(dev) {
    this.dev = dev; this.fila = Promise.resolve(); this.liberado = false; this.trafego = []; this.vivos = new Map(); this.calib = new Map();
    const m = MODELOS_HFD[dev.productId]; this.nome = m?.[0] ?? dev.productName; this.semLuz = !!m?.[2]; this.modelo = m;
    this.ouvir = (e) => { const b = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength).slice(); if (b[0] === 0x55 && b[1] === 0xfb) return this.movimento(b); if (b[0] === 0x55) this.chegou?.(b); };
  }
  async abrir() { if (!this.dev.opened) await this.dev.open(); this.dev.addEventListener('inputreport', this.ouvir); }
  async fechar() { try { if (this.medindo) await this.desligarVivo(); } catch {} this.dev.removeEventListener('inputreport', this.ouvir); try { await this.dev.close(); } catch {} }
  travar(motivo) { this.liberado = false; this.motivo ??= motivo; }
  pedir(cmd, { end = 0, dados = [], tam = dados.length, fim = true, ms = 1000, espera = true } = {}) {
    if (tam > 56 || !podeHfd(cmd, tam, { grava: this.liberado, calibra: this.calibrando })) return Promise.reject(new Error('comando bloqueado'));
    const p = new Uint8Array(64); p.set([0xaa, cmd, tam, ...dois(end), 0, fim ? 1 : 0, 0, ...dados]);
    const r = this.fila.then(() => new Promise((ok, falha) => {
      const acaba = (f, v) => { clearTimeout(t); this.chegou = null; f(v); }, t = setTimeout(() => acaba(falha, new Error('sem resposta')), ms);
      this.chegou = (b) => { if (b[1] !== cmd || u16(b, 3) !== end) return; this.trafego.push([p, b]); if (this.trafego.length > 400) this.trafego.shift(); acaba(ok, [...b.slice(8, 8 + tam)]); };
      this.dev.sendReport(0, p).then(() => espera || acaba(ok, null), (e) => acaba(falha, e));
    }));
    this.fila = r.catch(() => {});
    return r;
  }
  async trecho(cmd, de, tam) { const out = []; while (out.length < tam) { const n = Math.min(56, tam - out.length); for (let vez = 0; ; vez++) try { out.push(...await this.pedir(cmd, { end: de + out.length, tam: n, fim: out.length + n >= tam })); break; } catch (e) { if (vez > 2 || e.message !== 'sem resposta') throw e; } } return out; }
  bloco = async (cmd) => (this.mem[cmd] = await this.trecho(cmd, 0, TAM[cmd]));
  async gravar(cmd, novo, { reler = true } = {}) { // cmd de leitura; grava o bloco inteiro, como o programa oficial, e relê
    for (let o = 0; o < novo.length; o += 56) await this.pedir(cmd + 0x10, { end: o, dados: novo.slice(o, o + 56), fim: o + 56 >= novo.length, ms: 1500 });
    if (reler) { await dorme(30); const v = await this.trecho(cmd, 0, novo.length); if (!iguais(v, novo)) throw new Error('o teclado não guardou a mudança'); }
    this.mem[cmd] = novo;
  }
  mudar = async (cmd, f, o) => { const b = [...(this.mem[cmd] ?? await this.bloco(cmd))]; f(b); await this.gravar(cmd, b, o); };

  mem = {};
  async identificar() {
    if (!this.modelo) throw new Error('modelo fora da lista');
    const b = await this.bloco(0x10), pid = u16(b, 6); if (u16(b, 4) !== this.dev.vendorId || pid !== this.dev.productId) throw new Error(`o teclado informou outro modelo (${pid.toString(16)})`);
    this.versao = `${b[9]}.${b[8].toString(16).padStart(2, '0')}`; this.protocolo = 'AULA MINI / F75'; this.tipo = this.modelo[1]; this.info = { modelo: this.nome, versao: this.versao };
    Object.assign(this, desenhar(DESENHOS[this.tipo])); this.ordem = Object.keys(this.pos).map(Number); this.lugar = new Map(this.ordem.map((i) => [this.pos[i], i]));
    this.fab = Object.fromEntries(this.ordem.map((i) => [i, ANSI[this.pos[i]] ?? 0])); this.fabrica = [this.desenho.flat().filter(([l]) => l >= 0).map(([l, c]) => this.fab[l * COLUNAS_AULA + c])]; this.fabrica.push(this.fabrica[0].map(() => 1)); this.liberado = true;
  }
  espalhar = (f, vazio) => Array.from({ length: LINHAS_AULA * COLUNAS_AULA }, (_, i) => (this.pos[i] == null ? vazio : f(this.pos[i], i)));

  // ---- mapa: 4 bytes por tecla; zeros = função de fábrica. MT e TGL moram na própria tecla; o DKS aponta para uma ficha ----
  fichasAv = { MT: {}, TGL: {}, DKS: {}, END: {}, MPT: {} };
  livre = (tp) => { const n = Array.from({ length: tp === 'DKS' ? 63 : VAGAS_AV }, (_, i) => i), em = new Set(this.av?.values()), base = COD_AV[tp.toLowerCase()]; return n.find((i) => !em.has(base + i)); };
  deAcao([t, a, b, c], c0, i) {
    if (!t && !a && !b && !c) return c0 ? 1 : this.fab[i];
    if (t === 2 && !c) { if (!a) return b === 0xaf ? FN1 : b; if (a < 16 && b) return a << 8 | b; }
    if (t === 3 && !c && MIDIA[a | b << 8]) return MIDIA[a | b << 8];
    if (t === 1 && a === 1 && !c) { const m = MOUSE.find(([x]) => x === b); if (m) return m[1]; }
    if (t === 1 && a === 3 && !c && [1, 255].includes(b)) return b === 1 ? 0xd9 : 0xda;
    if (t === 6 && a < 64 && b === 0 && c <= 1) return COD_AV.macro + a;
    return CRU + ((t << 24 | a << 16 | b << 8 | c) >>> 0);
  }
  praAcao(v, c0, i) {
    if (v >= CRU) { const x = v - CRU; return [x >>> 24, x >>> 16 & 255, x >>> 8 & 255, x & 255]; }
    if (c0 ? v === 1 : v === this.fab[i]) return [0, 0, 0, 0];
    if (v === FN1) return [2, 0, 0xaf, 0];
    if (MIDIA_DE[v]) return [3, ...dois(MIDIA_DE[v]), 0];
    const m = MOUSE.find((x) => x[1] === v); if (m) return [1, 1, m[0], 0];
    if (v === 0xd9 || v === 0xda) return [1, 3, v === 0xd9 ? 1 : 255, 0];
    if (v < 0xa5 || (v >= 224 && v < 232)) return [2, 0, v, 0];
    if (v >= 0x100 && v < 0x1000) return [2, v >> 8, v & 255, 0];
    if (v >= COD_AV.macro && v < COD_AV.macro + 64) return [6, v - COD_AV.macro, 0, 1];
    throw new Error('este teclado não tem essa função');
  }
  hid = (v) => { if (v === FN1) return 0xaf; if (v > 0 && v < 256 && (v < 0xa5 || v >= 224)) return v; throw new Error('aqui o teclado só aceita uma tecla comum'); };
  deHid = (v) => (v === 0xaf ? FN1 : v);
  async mapa() {
    this.av = new Map(); this.lp = []; const vistos = new Map(); for (const c of [0x12, 0x16, 0x18]) await this.bloco(c);
    return [0x12, 0x16].map((cmd, c) => this.espalhar((s, i) => {
      const e = this.mem[cmd].slice(s * 4, s * 4 + 4), poe = (tp, x) => { const n = this.livre(tp); this.fichasAv[tp][n] = x; const v = COD_AV[tp.toLowerCase()] + n; this.av.set(`${c}-${i}`, v); return v; };
      if (!c && e[0] === 9) return poe('MT', { segurar: this.deHid(e[1]), tocar: this.deHid(e[2]), tempo: e[3] * 10 });
      if (!c && e[0] === 10 && !e[2] && !e[3]) return poe('TGL', { tocar: this.deHid(e[1]), segurar: 0, tempo: 0 });
      if (!c && e[0] === 8 && e[1] < 64) { const v = COD_AV.dks + e[1]; this.fichasAv.DKS[e[1]] = this.lerFicha(e[1]); this.av.set(`${c}-${i}`, v); return v; }
      if (!c && (e[0] === 11 || e[0] === 12)) { const k = e.join(), j = vistos.get(k); if (j == null) vistos.set(k, i); else { vistos.delete(k); const pri = this.deHid(e[2]) === this.fab[i] ? [i, j] : [j, i]; this.lp.push({ ...VAZIO, modo: e[0] === 12 ? 1 : SOCD_DE[e[1]] ?? 2, a: pri[0], b: pri[1], camada: 0 }); } return this.fab[i]; }
      return this.deAcao(e, c, i);
    }, 0));
  }
  porTecla = (c, i, e) => this.mudar(c ? 0x16 : 0x12, (b) => b.splice(this.pos[i] * 4, 4, ...e));
  // ficha do DKS: 4 alturas em 0,1 mm, 4 teclas (modificadores, tecla) e, por fase, bits baixos = toque e altos = segurada
  lerFicha(n) { const b = this.mem[0x18].slice(n * 16, n * 16 + 16); return { alturas: b.slice(0, 4), l: [0, 1, 2, 3].map((k) => ({ tecla: b[5 + k * 2] ? (b[4 + k * 2] ? b[4 + k * 2] << 8 : 0) | b[5 + k * 2] : 0, fases: [0, 1, 2, 3].reduce((m, f) => m | ((b[12 + f] >> k | b[12 + f] >> (k + 4)) & 1) << (f * 3), 0) })) }; }
  escreverFicha({ alturas, l }) {
    const marca = [0, 0, 0, 0]; l.forEach((x, k) => { if (!x.tecla) return; const on = (f) => f >= 0 && f < 4 && x.fases >> (f * 3) & 1; for (let f = 0; f < 4; f++) if (on(f)) marca[f] |= 1 << (on(f - 1) || on(f + 1) ? k + 4 : k); });
    return [...(alturas?.some(Boolean) ? alturas : [16, 30, 30, 16]), ...l.flatMap((x) => [x.tecla > 255 && x.tecla < 0x1000 ? x.tecla >> 8 : 0, x.tecla ? this.hid(x.tecla > 255 && x.tecla < 0x1000 ? x.tecla & 255 : x.tecla) : 0]), ...marca];
  }
  async gravarTecla(c, i, v) {
    const k = `${c}-${i}`, a = vagaAv(v); let e;
    if (!a) e = this.praAcao(v, c, i);
    else if (c) throw new Error('esta função só vale na camada principal');
    else { const x = this.fichasAv[a[0]][a[1]]; if (!x) throw new Error('função avançada sem conteúdo'); e = a[0] === 'MT' ? [9, this.hid(x.segurar), this.hid(x.tocar), Math.max(1, Math.min(255, Math.round(x.tempo / 10)))] : a[0] === 'TGL' ? [10, this.hid(x.tocar), 0, 0] : [8, a[1], 0, 0]; }
    await this.porTecla(c, i, e); this.av.delete(k); if (a) this.av.set(k, v); return v;
  }
  toque = async (n) => ({ ...this.fichasAv[['MT', 'TGL', 'END'][Math.floor(n / VAGAS_AV)]][n % VAGAS_AV] });
  async mudarToque(n, x) { const tp = ['MT', 'TGL', 'END'][Math.floor(n / VAGAS_AV)], i = n % VAGAS_AV, v = COD_AV[tp.toLowerCase()] + i; this.hid(x.tocar); this.fichasAv[tp][i] = { ...x }; for (const [k, w] of [...this.av]) if (w === v) await this.gravarTecla(0, +k.split('-')[1], v); }
  dks = async (n) => (this.fichasAv.DKS[n] ?? this.lerFicha(n)).l.map((x) => ({ ...x }));
  async mudarDks(n, l) { const x = { alturas: this.fichasAv.DKS[n]?.alturas, l: l.map((y) => ({ ...y })) }, b = this.escreverFicha(x); await this.mudar(0x18, (m) => m.splice(n * 16, 16, ...b)); x.alturas = b.slice(0, 4); this.fichasAv.DKS[n] = x; }
  pares = async () => { while (this.lp.length < 20) this.lp.push({ ...VAZIO }); return this.lp.map((p) => ({ ...p })); };
  async mudarPar(n, x) { // as duas teclas guardam o mesmo registro, com as duas teclas do par pelo código
    const v = this.lp[n]; if (v?.modo) { await this.mudar(0x12, (b) => { for (const i of [v.a, v.b]) b.splice(this.pos[i] * 4, 4, 0, 0, 0, 0); }); this.lp[n] = { ...VAZIO }; }
    if (!x.modo) return;
    const e = [x.modo === 1 ? 12 : 11, x.modo === 1 ? 0 : SOCD_PARA[x.modo], this.hid(this.fab[x.a]), this.hid(this.fab[x.b])];
    await this.mudar(0x12, (b) => { for (const i of [x.a, x.b]) b.splice(this.pos[i] * 4, 4, ...e); }); this.lp[n] = { ...VAZIO, modo: x.modo, a: x.a, b: x.b };
  }

  // ---- curso, Rapid Trigger e switch: 8 bytes por tecla [switch, marcas, curso(2), apertar(2), soltar(2)], em centésimos de mm. RT desligado = apertar e soltar em zero ----
  ficha = (s) => (this.mem[0x17] ?? []).slice(s * 8, s * 8 + 8);
  curso = async () => { await this.bloco(0x17); return this.espalhar((s) => u16(this.ficha(s), 2), 0); };
  rt = async () => this.espalhar((s) => { const f = this.ficha(s), a = u16(f, 4), b = u16(f, 6); return { liga: a > 0 && b > 0, continuo: !!(f[1] & 1), apertar: a, soltar: b }; }, { liga: false, continuo: false, apertar: 0, soltar: 0 });
  mudarFichas = (l, f) => this.mudar(0x17, (b) => { for (const [i, x] of l) { if (this.pos[i] == null) continue; const o = this.pos[i] * 8, e = b.slice(o, o + 8); f(e, x); b.splice(o, 8, ...e); } });
  mudarCurso = (l) => this.mudarFichas(l, (e, v) => { [e[2], e[3]] = dois(v); });
  mudarRt = (l) => this.mudarFichas(l, (e, r) => { if (r.liga) { r.apertar ||= 10; r.soltar ||= 10; } [e[4], e[5]] = dois(r.liga ? r.apertar : 0); [e[6], e[7]] = dois(r.liga ? r.soltar : 0); e[1] = (e[1] & ~1) | (r.liga && r.continuo ? 1 : 0); });
  salvarCurso = async () => {}; salvarLuz = async () => {};
  trocas = async () => this.espalhar((s) => this.ficha(s)[0], null);
  mudarTrocas = (l) => this.mudarFichas(l, (e, v) => { e[0] = v; });
  listaTrocas = async () => SWITCHES.map(([n, x]) => [n, x]);
  limites = async () => { if (!this.mem[0x17]) await this.bloco(0x17); const m = Math.min(...this.ordem.map((i) => SWITCHES.find(([n]) => n === this.ficha(this.pos[i])[0])?.[2] ?? 3.4)); return { min: 0.1, max: m, passo: 0.01, rtMin: 0.02, rtMax: 2, rtPasso: 0.01 }; };

  // ---- ajustes gerais: um bloco de 56 bytes ----
  geral = async () => this.mem[0x11] ?? this.bloco(0x11);
  opcoes = async () => { const b = await this.geral(); return { win: b[1] & 1, alttab: b[1] >> 1 & 1, altf4: b[1] >> 2 & 1, nkro: b[17] ? 1 : 0, estavel: b[11] ? 1 : 0, autocal: b[14] ? 1 : 0, macm: b[6] ? 1 : 0, sono: b[3], taxa: b[5] }; };
  mudarOpcoes = async (o) => { const taxa = o.taxa !== (await this.geral())[5]; await this.mudar(0x11, (b) => { b[1] = (b[1] & ~7) | o.win | o.alttab << 1 | o.altf4 << 2; b[17] = o.nkro; b[11] = o.estavel; b[14] = o.autocal; b[6] = o.macm; b[3] = o.sono; b[5] = o.taxa; }, { reler: !taxa }).catch((e) => { if (!taxa || e.message !== 'sem resposta') throw e; }); return { ...o }; };
  morta = async () => { const b = await this.geral(); return { topo: b[8] / 100, fundo: b[9] / 100 }; };
  mudarMorta = async (m) => { await this.mudar(0x11, (b) => { b[8] = Math.round(m.topo * 100); b[9] = Math.round(m.fundo * 100); }); return { ...m }; };
  jogo = async () => null; mudarJogo = async () => null; fundo = async () => null; mudarFundo = async () => null; lateral = async () => null;

  // ---- luz: 16 bytes [efeito, R, G, B, FF, 0, 0, 0, todas as cores, brilho até 5, velocidade até 5, sentido, 0, 0, AA, 55] ----
  luz = async () => { const b = await this.bloco(0x13); return { efeito: b[0] === 0 ? 0 : b[0] === 20 ? 1 : b[0] + 1, brilho: Math.min(5, b[9]) * 42, veloc: Math.max(1, Math.min(5, b[10])) * 51, cheia: b[8] ? 1 : 0, sentido: b[11] ? 1 : 0, cor: { R: b[1], G: b[2], B: b[3] } }; };
  async mudarLuz(o) { const l = { ...(await this.luz()), ...o }; await this.mudar(0x13, (b) => { b[0] = l.efeito === 0 ? 0 : l.efeito === 1 ? 20 : l.efeito - 1; b[1] = l.cor.R; b[2] = l.cor.G; b[3] = l.cor.B; b[4] = 255; b[8] = l.cheia ? 1 : 0; b[9] = Math.round(l.brilho / 42); b[10] = Math.max(1, Math.round(l.veloc / 51)); b[11] = l.sentido ? 1 : 0; b[14] = 0xaa; b[15] = 0x55; }); return this.luz(); }
  cores = async () => { await this.bloco(0x14); return this.espalhar((s) => { const [, R, G, B] = this.mem[0x14].slice(s * 4, s * 4 + 4); return { R, G, B }; }, { R: 0, G: 0, B: 0 }); };
  pintar = (l) => this.mudar(0x14, (b) => { for (let s = 0; s < 126; s++) b[s * 4] = s; for (const [i, c] of l) if (this.pos[i] != null) b.splice(this.pos[i] * 4, 4, this.pos[i], c.R, c.G, c.B); });

  // ---- curso ao vivo e calibração: o teclado avisa a cada movimento, FB [tecla, calibrada, maior(2), menor(2), agora(2), curso(2)] ----
  movimento(b) { const s = b[2], mm = u16(b, 10) / 100; this.vivos.set(s, mm); this.calib.set(s, { adc: u16(b, 8), mm, ok: b[3] === 1 }); }
  async ligarVivo() { if (this.medindo) return; this.vivos.clear(); await this.pedir(0x66, { fim: false }).catch((e) => { if (e.message !== 'sem resposta') throw e; }); this.medindo = true; }
  async desligarVivo() { if (!this.medindo) return; this.medindo = false; await this.pedir(0x67, { fim: false }).catch((e) => { if (e.message !== 'sem resposta') throw e; }); }
  vivo = async () => { if (!this.medindo) await this.ligarVivo(); await dorme(12); return this.espalhar((s) => this.vivos.get(s) ?? 0, 0); };
  async calibrar(liga) { this.calibrando = true; try { if (liga) { this.calib.clear(); await this.pedir(0x0f, { tam: 5, espera: false, fim: false }); await dorme(300); await this.pedir(0x64, { ms: 2000, fim: false }); } else await this.pedir(0x65, { ms: 3000, fim: false }); } finally { this.calibrando = false; } }
  estadoCalib = async () => { await dorme(30); return this.espalhar((s) => this.calib.get(s) ?? { adc: 0, mm: 0, ok: false }, { adc: 0, mm: 0, ok: false }); };

  // ---- macros: 100 endereços de 4 bytes; cada macro é [tamanho em palavras(2), 0, 0] e ações [espera depois(2), tecla, B0 aperta / 30 solta] ----
  async macros() {
    const cab = await this.trecho(0x15, 0, 400), lista = [];
    for (let n = 0; n < 100; n++) {
      const o = u16(cab, n * 4); if (!o || o === 0xffff || cab[n * 4 + 2] || o > 4000) { lista.push([]); continue; }
      const q = u16(await this.trecho(0x15, o, 4), 0) * 2, l = []; if (!q || q > 2048) { lista.push([]); continue; }
      const b = await this.trecho(0x15, o + 4, q);
      for (let p = 0; p + 4 <= q; p += 4) { l.push({ t: b[p + 3] & 0x80 ? 'aperta' : 'solta', tecla: b[p + 2], tp: b[p + 3] }); if (u16(b, p)) l.push({ t: 'espera', ms: Math.min(60000, u16(b, p)) }); }
      lista.push(l.some((x) => x.tp && (x.tp & 0x7f) !== 0x30) ? [255] : escreverMacro(l)); // com mouse: fica como "não reconhecido"
    }
    const ult = lista.reduce((a, m, i) => (m.length ? i + 1 : a), 0); return lista.slice(0, Math.max(16, Math.min(64, ult)));
  }
  async mudarMacros(lista) {
    const cab = Array(400).fill(0), corpos = []; let o = 400;
    lista.forEach((m, n) => {
      if (!m.length) return; const ps = [];
      for (const x of lerMacro(m)) { if (x.t === 'cru' || x.tecla > 255 || (x.tecla >= 0xa5 && x.tecla < 0xe0)) throw new Error('este macro tem uma ação que este teclado não aceita'); if (x.t === 'espera') { if (ps.length) ps.at(-1)[0] = Math.min(65535, ps.at(-1)[0] + x.ms); } else for (const y of x.t === 'toca' ? ['aperta', 'solta'] : [x.t]) ps.push([x.t === 'toca' ? 10 : 0, x.tecla, y === 'aperta' ? 0xb0 : 0x30]); }
      const c = [...dois(ps.length * 2), 0, 0, ...ps.flatMap(([ms, k, a]) => [...dois(ms), k, a])]; cab.splice(n * 4, 4, ...dois(o), 0, 0); corpos.push(c); o += c.length;
    });
    const tudo = [...cab, ...corpos.flat()]; if (tudo.length > 400 + 512) throw new Error('os macros não cabem no teclado');
    for (let p = 0; p < tudo.length; p += 56) await this.pedir(0x25, { end: p, dados: tudo.slice(p, p + 56), fim: p + 56 >= tudo.length, ms: 1500 });
    if (!iguais(await this.trecho(0x15, 0, tudo.length), tudo)) throw new Error('o teclado não guardou os macros');
  }
}
