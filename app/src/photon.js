// AULA WIN 60 SE (38A6:291A, interface FF00 uso 1, 64 bytes sem número): protocolo, com os MESMOS métodos de fgg.js, para usar as telas de telafgg.js.
// Quadro: 0, comando, parte, dados; a resposta repete o começo do pedido. Números de 16 bits com o maior primeiro; distâncias em milésimos de mm.
// Fonte única: OpenAula, que tirou os fatos do firmware 0.1.0.1 rodando num simulador (sem teclado). Nenhum código copiado. O hub oficial começa a conversa de outro jeito, que não decifrei, então NADA aqui foi conferido nele.
// Mídia, mouse, atalhos e Combine são dedução (EM_TESTE, abaixo).
// Por isso: só grava no firmware 0.1.0.1 e fica de fora o que não tem significado certo (teclas avançadas, macros, calibração, cor por tecla). WIN60 V2 e V2 SE conectam pelo mesmo caminho, mas são recusados: o Log mostra o número deles.
import { desenhar, DESENHOS, LINHAS_AULA, COLUNAS_AULA } from './aulamodelos.js';
import { FN1, CRU } from './hero.js';

const LIN = 5, COLS = 14, PLACA = '0204010440000000', FIRME = '0.1.0.1', AJUSTES = { win: 2, taxa: 6, perfil: 7, macm: 8 };
export function podePhoton(p, { grava } = {}) {
  const [z, c, s, a, b, d, e] = p; if (z) return false; const g = !!grava;
  if (c === 1) return s === 1 || (s === 5 && a === 0); if (c === 3) return s === 1 && a < 4;
  if (c === 4) return (s === 1 && a < 4 && (e === 0 || (g && e === 1 && p[7] === 0x40))) || (s === 3 && (d === 0 || (g && d === 1))) || s === 8;
  if (c === 5) return s === 1; if (c === 6) return [1, 2, 3].includes(s) && a === 0 && (b === 0 || (g && b === 1));
  return c === 7 && s === 1 && Object.values(AJUSTES).includes(b) && (a === 0 || (g && a === 1));
}
// EM TESTE, por dedução (pedido do Victor: "coloca, se não funcionar depois desabilitamos"): tecla (1000 + n), igual à principal (1), Fn (F101) e macro (F500) têm aqui os mesmos códigos do Sparklink v2; supomos que mídia (2000 + código HID), mouse (4x00) e combinação (1000 | modificadores << 8 | tecla) também. Ninguém viu este teclado executar nenhum deles.
// Para desligar: EM_TESTE = []. As telas somem, e tecla que já tenha um deles continua com o nome certo.
const EM_TESTE = ['Mídia', 'Mouse', 'Atalhos', 'Combine'];
const EXTRA = new Map(Object.entries({ 0xae: 0x20cd, 0xad: 0x20b7, 0xac: 0x20b6, 0xab: 0x20b5, 0xa8: 0x20e2, 0xa9: 0x20e9, 0xaa: 0x20ea, 0xaf: 0x2183, 0xb1: 0x218a, 0xb2: 0x2192, 0xb3: 0x2194, 0xb5: 0x2223, 0xbd: 0x206f, 0xbe: 0x2070,
  0xd1: 0x4100, 0xd2: 0x4200, 0xd3: 0x4300, 0xd4: 0x4500, 0xd5: 0x4400, 0xcd: 0x4800, 0xce: 0x4900, 0xcf: 0x4600, 0xd0: 0x4700, 0xd9: 0x4a01, 0xda: 0x4b01 }).map(([a, b]) => [+a, b])), VOLTA = new Map([...EXTRA].map(([a, b]) => [b, a]));
export const PIDS_PHOTON = [0x291a, 0x291b, 0x2920];
const EFEITOS = [[0, 'Desligada'], ...['Cor fixa', 'Onda', 'Vento no trigal', 'Respiração colorida', 'Espectro contínuo', 'Correnteza', 'Volta do arco-íris', 'Grão de luz', 'Caos', 'Tempestade', 'Libélula', 'Cata-vento', 'Maré', 'Redemoinho', 'Redemoinho duplo', 'Varredura', 'Blocos de cor', 'Faísca', 'Rastro de neve', 'Ondas ao apertar'].map((n, i) => [i + 2, n, 1, i > 0])]; // nas telas: efeito do teclado + 2
const u16 = (b, i) => b[i] << 8 | b[i + 1], par = (v) => [v >> 8 & 255, v & 255], iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]), dorme = (ms) => new Promise((ok) => setTimeout(ok, ms)), comum = (v) => (v >= 4 && v <= 0x73) || (v >= 0xe0 && v <= 0xe7), combina = (v) => v >= 0x100 && v < 0x1000 && comum(v & 255);

export class TecladoPhoton {
  familia = 'photon'; cod = { mt: 0xb000, tgl: 0xb040, dks: 0xb080, end: 0xb0c0, mpt: 0xb100, macro: 0x7700 }; vagas = 64; fns = [FN1]; nomesCamadas = ['Principal', 'Fn', 'Fn2', 'Fn3']; grupo = 4; maxCod = 2 ** 33; efeitos = EFEITOS; tipos = []; cols = COLUNAS_AULA; passo = 1000; fabrica = null; mortaPorTecla = true; mortaMax = 1; perfis = 4;
  listas = ['Básico', 'Fn e sistema', 'F13 a F24', ...EM_TESTE]; emTeste = EM_TESTE; midiaLista = [0xae, 0xad, 0xac, 0xab, 0xa8, 0xa9, 0xaa, 0xaf, 0xb3, 0xb2, 0xb1, 0xb5, 0xbd, 0xbe]; mouseLista = [0xd1, 0xd2, 0xd3, 0xd4, 0xd5, 0xcd, 0xce, 0xcf, 0xd0, 0xd9, 0xda]; sentidos = ['Normal', 'Invertido']; fnLista = [0, 1, FN1]; semPaginas = ['avancadas', 'macros', 'calibracao']; taxas = [[0, '8K'], [1, '4K'], [2, '2K'], [3, '1K'], [4, '500'], [5, '250'], [6, '125']]; sonos = [[1, '1 min'], [2, '2 min'], [5, '5 min'], [10, '10 min'], [20, '20 min'], [30, '30 min'], [0, 'Nunca']];
  constructor(dev) { this.dev = dev; this.fila = Promise.resolve(); this.liberado = false; this.trafego = []; this.nome = dev.productName; this.ouvir = (e) => this.chegou?.(new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength).slice()); }
  async abrir() { if (!this.dev.opened) await this.dev.open(); this.dev.addEventListener('inputreport', this.ouvir); }
  async fechar() { this.dev.removeEventListener('inputreport', this.ouvir); try { await this.dev.close(); } catch {} }
  travar(motivo) { this.liberado = false; this.motivo ??= motivo; }
  pedir(bytes, eco = 3, ms = 600) { // eco: quantos bytes do começo a resposta repete
    const p = new Uint8Array(64); p.set(bytes, 1); if (!podePhoton(p, { grava: this.liberado })) return Promise.reject(new Error('comando bloqueado'));
    const r = this.fila.then(() => new Promise((ok, falha) => {
      const acaba = (f, v) => { clearTimeout(t); this.chegou = null; f(v); }, t = setTimeout(() => acaba(falha, new Error('sem resposta')), ms);
      this.chegou = (b) => { if (b.length !== 64 || !iguais([...b.slice(0, eco)], [...p.slice(0, eco)])) return; this.trafego.push([p, b]); if (this.trafego.length > 400) this.trafego.shift(); acaba(ok, b); };
      this.dev.sendReport(0, p).catch((e) => acaba(falha, e));
    }));
    this.fila = r.catch(() => {}); return r;
  }
  async ler(bytes, eco) { for (let vez = 0; ; vez++) try { return await this.pedir(bytes, eco); } catch (e) { if (vez > 2 || e.message !== 'sem resposta') throw e; } }

  async identificar() {
    const b = await this.ler([1, 1]), id = [...b.slice(3, 11)].map((x) => x.toString(16).padStart(2, '0')).join(''); this.versao = [...b.slice(44, 48)].join('.');
    const [camadas, lin, col, perfis] = b.slice(48, 52); this.info = { placa: id, modo: b[43], versao: this.versao, camadas, lin, col, perfis };
    if (id !== PLACA || lin !== LIN || col !== COLS) throw new Error(`modelo fora da lista (${JSON.stringify(this.info)})`); if (![1, 2].includes(b[43])) throw new Error('o teclado está no modo de gravação');
    this.nome = 'WIN 60 SE'; this.tipo = 'se60'; this.protocolo = 'AULA WIN SE'; this.perfis = Math.max(1, Math.min(4, perfis)); Object.assign(this, desenhar(DESENHOS.se60)); this.ordem = Object.keys(this.pos).map(Number); this.liberado = true;
    if (this.versao !== FIRME) this.travar(`firmware ${this.versao}; só o ${FIRME} foi estudado`);
  }
  espalhar = (f, vazio) => Array.from({ length: LINHAS_AULA * COLUNAS_AULA }, (_, i) => (this.pos[i] == null ? vazio : f(this.pos[i], i)));
  lc = (s) => [Math.floor(s / COLS), s % COLS];

  // ---- mapa: 1000 + tecla comum, 0 nada, 1 igual à principal, F101 = Fn ----
  de = (v) => (v < 2 ? v : v === 0xf101 ? FN1 : comum(v - 0x1000) || combina(v - 0x1000) ? v - 0x1000 : VOLTA.get(v) ?? CRU + v);
  para = (v) => { if (v >= CRU) return v - CRU; if (v === FN1) return 0xf101; if (v < 2) return v; if (EXTRA.has(v)) return EXTRA.get(v); if (comum(v) || combina(v)) return 0x1000 + v; throw new Error('aqui o teclado só aceita uma tecla comum'); };
  linha = async (c, l) => { const b = await this.ler([3, 1, c, l], 5); return Array.from({ length: COLS }, (_, k) => u16(b, 5 + k * 2)); };
  async mapa() { const out = []; for (let c = 0; c < 4; c++) { const m = []; for (let l = 0; l < LIN; l++) m.push(...await this.linha(c, l)); out.push(this.espalhar((s) => this.de(m[s]), 0)); } return out; }
  async gravarTecla(c, i, v) {
    const [l, k] = this.lc(this.pos[i]), x = this.para(v), b = await this.ler([4, 1, c, l, k, 0], 6); if (b[7] > 0x40) throw new Error('esta tecla usa uma função avançada que o app ainda não sabe mudar');
    await this.pedir([4, 1, c, l, k, 1, 0x40, ...par(x)], 6, 1000); if ((await this.linha(c, l))[k] !== x) throw new Error('o teclado não guardou a mudança'); return v;
  }
  toque = async () => null; dks = async () => null; pares = async () => []; macros = async () => []; mudarMacros = async () => {};

  // ---- curso, Rapid Trigger e zona morta: 24 bytes por tecla [RT, …, curso(3), topo(5), fundo(7), …, primeiro do RT(13), pressionar(15), soltar(17)…] ----
  fichas = new Map();
  lerFicha = async (s) => { const b = await this.ler([4, 3, ...this.lc(s), 0], 5); if (b[5] || b[6] > 1) throw new Error('resposta desconhecida'); return [...b.slice(6, 30)]; };
  curso = async () => { for (const i of this.ordem) this.fichas.set(this.pos[i], await this.lerFicha(this.pos[i])); return this.espalhar((s) => { const f = this.fichas.get(s); return u16(f, f[0] ? 13 : 3); }, 0); };
  rt = async () => this.espalhar((s) => { const f = this.fichas.get(s); return { liga: f[0] === 1, apertar: u16(f, 15), soltar: u16(f, 17) }; }, { liga: false, apertar: 0, soltar: 0 });
  morta = async () => this.espalhar((s) => { const f = this.fichas.get(s); return { topo: u16(f, 5) / 1000, fundo: u16(f, 7) / 1000 }; }, { topo: 0, fundo: 0 });
  async mudarFichas(l, muda) {
    for (const [i, x] of l) {
      const s = this.pos[i]; if (s == null) continue; const antes = await this.lerFicha(s), f = [...antes]; muda(f, x); if (iguais(f, antes)) continue;
      const r = await this.pedir([4, 3, ...this.lc(s), 1, ...f], 5, 1000), v = await this.lerFicha(s); if (r[5] !== 1 || !iguais(v, f)) throw new Error('o teclado não guardou a mudança'); this.fichas.set(s, v);
    }
  }
  mudarCurso = (l) => this.mudarFichas(l, (f, v) => f.splice(f[0] ? 13 : 3, 2, ...par(v)));
  mudarRt = (l) => this.mudarFichas(l, (f, r) => { if (r.liga && !f[0]) f.splice(13, 2, f[3], f[4]); if (!r.liga && f[0]) f.splice(3, 2, f[13], f[14]); if (r.liga) { r.apertar ||= 300; r.soltar ||= 300; } f[0] = r.liga ? 1 : 0; f.splice(15, 4, ...par(r.apertar), ...par(r.soltar)); });
  mudarMorta = (l) => this.mudarFichas(l, (f, m) => f.splice(5, 4, ...par(Math.round(m.topo * 1000)), ...par(Math.round(m.fundo * 1000))));
  salvarCurso = async () => {}; salvarLuz = async () => {};
  limites = async () => ({ min: 0.1, max: 4, passo: 0.01, rtMin: 0.01, rtMax: 2, rtPasso: 0.01 });

  ajuste = async (n) => (await this.ler([7, 1, 0, n], 5))[5];
  async mudarAjuste(n, v) { await this.pedir([7, 1, 1, n, v], 5, 1000); if ((await this.ajuste(n)) !== v) throw new Error('o teclado não guardou o ajuste'); }
  geralLuz = async () => { const b = await this.ler([6, 1, 0, 0], 5); return [...b.slice(5, 11)]; };
  async mudarGeralLuz(g) { await this.pedir([6, 1, 0, 1, ...g], 5, 1000); if (!iguais(await this.geralLuz(), g)) throw new Error('o teclado não guardou o ajuste'); }
  opcoes = async () => ({ win: await this.ajuste(2), macm: await this.ajuste(8), taxa: await this.ajuste(6), sono: u16(await this.geralLuz(), 4) });
  async mudarOpcoes(o) {
    const a = await this.opcoes(); for (const k of ['win', 'macm']) if (o[k] !== a[k]) await this.mudarAjuste(AJUSTES[k], o[k]);
    if (o.sono !== a.sono) { const g = await this.geralLuz(); g.splice(4, 2, ...par(o.sono)); await this.mudarGeralLuz(g); }
    if (o.taxa !== a.taxa) await this.pedir([7, 1, 1, 6, o.taxa], 5, 1000).catch((e) => { if (e.message !== 'sem resposta') throw e; }); return { ...o };
  }
  perfil = () => this.ajuste(7);
  async mudarPerfil(n) { await this.mudarAjuste(7, n); await dorme(150); }
  async nomesPerfis() { const out = []; for (let i = 0; i < this.perfis; i++) { const b = [...(await this.ler([1, 5, 0, i])).slice(6, 38)], f = b.indexOf(0); out.push(new TextDecoder().decode(new Uint8Array(f < 0 ? b : b.slice(0, f))) || null); } return out; }
  jogo = async () => null; mudarJogo = async () => null; fundo = async () => null; mudarFundo = async () => null; lateral = async () => null;

  // ---- luz: [ligada, efeito, sentido, brilho até 100, velocidade até 100], a paleta (vale a primeira cor) e um bit geral ----
  crua = async () => [...(await this.ler([6, 2, 0, 0], 5)).slice(5, 10)];
  paleta = async () => { const b = await this.ler([6, 3, 0, 0], 5); if (b[7] < 1 || b[7] > 9) throw new Error('resposta desconhecida'); return [...b.slice(5, 8 + b[7] * 3)]; };
  luz = async () => { const l = await this.crua(), p = await this.paleta(), g = await this.geralLuz(); return { efeito: l[0] && g[3] & 2 ? l[1] + 2 : 0, brilho: Math.round(l[3] * 2.1), veloc: Math.max(1, Math.round(l[4] * 2.55)), sentido: l[2] ? 1 : 0, cor: { R: p[3], G: p[4], B: p[5] } }; };
  async mudarLuz(o) {
    const a = await this.luz(), n = { ...a, ...o }, l = await this.crua(); if (n.efeito) { const g = await this.geralLuz(); if (!(g[3] & 2)) { g[3] |= 2; await this.mudarGeralLuz(g); } }
    const d = [n.efeito ? 1 : 0, n.efeito ? n.efeito - 2 : l[1], n.sentido ?? l[2], Math.min(100, Math.round(n.brilho / 2.1)), Math.min(100, Math.round(n.veloc / 2.55))];
    await this.pedir([6, 2, 0, 1, ...d], 5, 1000); if (!iguais(await this.crua(), d)) throw new Error('o teclado não guardou a luz');
    const p = await this.paleta(), q = [...p]; q.splice(3, 3, n.cor.R, n.cor.G, n.cor.B); if (!iguais(p, q)) { await this.pedir([6, 3, 0, 1, ...q], 5, 1000); if (!iguais(await this.paleta(), q)) throw new Error('o teclado não guardou a luz'); }
    return this.luz();
  }
  cores = async () => this.espalhar(() => ({ R: 0, G: 0, B: 0 }), { R: 0, G: 0, B: 0 }); pintar = async () => {};
  async vivo() { const m = []; for (let l = 0; l < LIN; l++) { const b = await this.ler([4, 8, l, 255, 0], 6); for (let k = 0; k < COLS; k++) m.push(u16(b, 6 + k * 2) / 1000); } return this.espalhar((s) => m[s], 0); }
}
