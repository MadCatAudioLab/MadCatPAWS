// Quarta família (MADLIONS / FGG): protocolo. Pacotes de 32 bytes, sem número de relatório, na interface FF60; a resposta repete o começo do pedido.
// Fontes: documentação pública conferida em teclado de verdade (madlions-control, MIT; mad68-linux, MIT; OpenMAD, GPL-3, só os fatos) e as leituras do hub oficial com um teclado simulado (24/12/2026). Nenhum código copiado.
// Na 0.4.1 as telas dele abriram com o simulado: calibração, OKS, SOCD, MT, TGL, DKS e luz lateral foram conferidos pacote a pacote.
// FALTA PROVAR NUM TECLADO DE VERDADE com este app. `podeLer` e `podeGravar` são listas fechadas: reset (06, 0A, 10, 15), bootloader (0B) e firmware (98) nunca passam; calibração (18, 19) só por `calibrar`. Firmware: fgggravador.js.
import { MODELOS, DESENHO, colunasDe, fabricaDe, desenhoIso, fabricaIso } from './fggmodelos.js';

export const PROTOCOLO = 9, LINHAS = 5, CAMADAS = 4, VAGAS = 20, BRILHO_MAX = 210;
const S = { versao: 0, curso: 0x0d, rt: 0x0e, dks: 0x0f, opcoes: 0x11, salvarLuz: 0x12, vivo: 0x17, fundo: 0x1d, jogo: 0x1e, avancada: 0x20, limites: 0x24, morta: 0x0b, lateral: 0x21, calibracao: 0x1c, luz: 0x41, pintar: 0x42, cores: 0x45 };
const LER_96 = [S.versao, S.curso, S.rt, S.dks, S.opcoes, S.vivo, S.fundo, S.jogo, S.avancada, S.limites, S.morta, S.lateral, S.calibracao], GRAVAR_96 = [S.curso, S.rt, S.dks, S.opcoes, S.salvarLuz, S.fundo, S.jogo, S.avancada, S.morta, S.lateral];
// códigos do mapa (os do QMK, com três faixas próprias)
export const COD = { mt: 0x5700, tgl: 0x5714, dks: 0x7e05, macro: 0x7700, fn: (n) => 0x5220 + n };
export const vagaDe = (c) => (c >= 0xa000 && c < 0xa060 ? [['MT', 'TGL', 'DKS'][(c - 0xa000) >> 5], c & 31] /* família do NANO68 */ : c >= COD.mt && c < COD.mt + VAGAS ? ['MT', c - COD.mt] : c >= COD.tgl && c < COD.tgl + VAGAS ? ['TGL', c - COD.tgl] : c >= COD.dks && c < COD.dks + VAGAS ? ['DKS', c - COD.dks] : null);
export const MODO = { nada: 0, RS: 1, SOCD: 2, OKS: 6 }; // SOCD: 2 última, 3 tecla 1, 4 tecla 2, 5 nenhuma

export const podeLer = (p) => [1, 0x0c, 0x0d, 0x0e, 0x11, 0x12].includes(p[0]) || (p[0] === 8 && [S.luz, S.cores].includes(p[1])) || (p[0] === 0xfe && p[1] === 0x0d && p[2] === 1)
  || (p[0] === 2 && p[1] === 0x96 && LER_96.includes(p[2]) && (![S.dks, S.avancada].includes(p[2]) || p[5] === 1));
export const podeGravar = (p) => [5, 0x0f].includes(p[0]) || (p[0] === 7 && [S.luz, S.pintar].includes(p[1])) || (p[0] === 0xfe && p[1] === 0x0d && p[2] === 2)
  || (p[0] === 3 && p[1] === 0x96 && GRAVAR_96.includes(p[2]) && (![S.dks, S.avancada].includes(p[2]) || p[5] === 3));

const par = (v) => [(v >> 8) & 255, v & 255], u16 = (b, i) => (b[i] << 8) | b[i + 1], dorme = (ms) => new Promise((ok) => setTimeout(ok, ms));
const iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export class TecladoFgg {
  familia = 'fgg'; cod = COD; vagas = VAGAS; fns = [COD.fn(1), COD.fn(3)]; nomesCamadas = ['Windows', 'Windows Fn', 'Mac', 'Mac Fn']; maxCod = 65535;
  constructor(dev) {
    this.dev = dev; this.fila = Promise.resolve(); this.liberado = false; this.trafego = [];
    const m = MODELOS.get(dev.productId);
    this.nome = m?.nome ?? dev.productName; this.tipo = m?.tipo; this.semLuz = !!m?.semLuz; this.cols = m ? colunasDe(m.tipo) : 0; this.passo = 100; this.desenho = DESENHO[this.tipo]; this.fabrica = this.desenho && (this.tipo === '60iso' ? fabricaIso() : fabricaDe(this.tipo)); // passo: unidades por mm
  }
  async abrir() { if (!this.dev.opened) await this.dev.open(); }
  async fechar() { try { await this.dev.close(); } catch {} }

  // um pedido por vez; a resposta certa repete o comando e, conforme ele, o canal e o lugar pedido. Avisos soltos passam
  pedir(bytes, { eco = 0, ms = 1000 } = {}) {
    const p = Uint8Array.from({ length: 32 }, (_, i) => bytes[i] ?? 0);
    if (!podeLer(p) && !(this.liberado && (podeGravar(p) || (this.calibrando && p[0] === 3 && p[1] === 0x96 && [0x18, 0x19].includes(p[2]))))) return Promise.reject(new Error('comando bloqueado'));
    const r = this.fila.then(() => new Promise((ok, falha) => {
      const fim = (f, v) => { clearTimeout(t); this.dev.removeEventListener('inputreport', ouvir); f(v); };
      const ouvir = (e) => {
        const b = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength).slice();
        if (b[0] === 255 && b[1] === p[1] && b[2] === p[2]) return fim(falha, new Error('o teclado não tem este comando'));
        for (let i = 0; i < eco; i++) if (b[i] !== p[i]) return;
        this.trafego.push([p, b]); if (this.trafego.length > 400) this.trafego.shift();
        fim(ok, b);
      };
      const t = setTimeout(() => fim(falha, new Error('sem resposta')), ms);
      this.dev.addEventListener('inputreport', ouvir);
      this.dev.sendReport(0, p).catch((e) => fim(falha, e));
    }));
    this.fila = r.catch(() => {});
    return r;
  }
  async ler(bytes, eco) { for (let vez = 0; ; vez++) try { return await this.pedir(bytes, { eco }); } catch (e) { if (vez > 1 || e.message !== 'sem resposta') throw e; } } // só leitura se repete; gravação, nunca

  async identificar() {
    if (!this.tipo) throw new Error('modelo fora da lista');
    this.protocolo = u16(await this.ler([1], 1), 1);
    const v = await this.ler([2, 0x96, S.versao], 3); this.versao = `${v[5].toString(16)}.${v[6].toString(16).padStart(2, '0')}`;
    if (this.protocolo !== PROTOCOLO) this.motivo = `o protocolo é ${this.protocolo}, e o app só conhece o ${PROTOCOLO}`;
    this.liberado = !this.motivo;
    this.info = { modelo: this.nome, versao: this.versao, protocolo: this.protocolo };
  }
  travar(motivo) { this.liberado = false; this.motivo ??= motivo; }

  // ---- mapa de teclas ----
  async memoria(cmd, tam) {
    const out = [];
    while (out.length < tam) { const q = Math.min(28, tam - out.length); out.push(...(await this.ler([cmd, ...par(out.length), q], 4)).slice(4, 4 + q)); }
    return out;
  }
  // confere se o número de colunas da lista bate com o teclado: no lugar certo, toda tecla do desenho tem função e os vãos estão vazios
  acertaMatriz(cru) {
    const teclas = new Set(this.desenho.flat().filter(([l]) => l >= 0).map(([l, c]) => `${l}-${c}`));
    const nota = (cols) => { let bom = 0, tot = 0; for (let l = 0; l < LINHAS; l++) for (let c = 0; c < cols; c++) { tot++; const cheio = [0, 1, 2, 3].some((k) => u16(cru, ((k * LINHAS + l) * cols + c) * 2)); if (cheio === teclas.has(`${l}-${c}`)) bom++; } return bom / tot; };
    const outra = this.cols === 14 ? 15 : 14, a = nota(this.cols), b = nota(outra);
    if (b > a) this.cols = outra;
    return Math.max(a, b);
  }
  async mapa() {
    if (this.tipo === 'smart') { // MAD Smart: sem desenho conhecido, os lugares com função viram uma grade, com os vãos no lugar
      const cru = await this.memoria(0x12, CAMADAS * LINHAS * 6 * 2), v = (k, l, c) => u16(cru, ((k * LINHAS + l) * 6 + c) * 2), cheio = (l, c) => [0, 1, 2, 3].some((k) => v(k, l, c) > 1);
      this.desenho = Array.from({ length: LINHAS }, (_, l) => Array.from({ length: 6 }, (_, c) => [cheio(l, c) ? l : -1, c, 1])).filter((f) => f.some(([l]) => l >= 0));
      if (!this.desenho.length) this.travar('ele não informou nenhuma tecla');
      return Array.from({ length: CAMADAS }, (_, k) => Array.from({ length: LINHAS * 6 }, (_, i) => v(k, Math.floor(i / 6), i % 6)));
    }
    const cru = await this.memoria(0x12, CAMADAS * LINHAS * 15 * 2).catch(() => this.memoria(0x12, CAMADAS * LINHAS * this.cols * 2));
    cru.push(...Array(Math.max(0, 600 - cru.length)).fill(0));
    if (this.tipo === '60iso') { const v = (k, l) => u16(cru, ((k * LINHAS + l) * 14 + 13) * 2), tem = (l) => [0, 2].some((k) => v(k, l) === 40), usa = (l) => [0, 1, 2, 3].some((k) => v(k, l)); if ((tem(1) && !tem(2)) || (usa(1) && !usa(2))) { this.desenho = desenhoIso(1); this.fabrica = fabricaIso(1); } }
    if (this.acertaMatriz(cru) < 0.93) this.travar('as teclas que ele informa não batem com o desenho do modelo');
    return Array.from({ length: CAMADAS }, (_, k) => Array.from({ length: LINHAS * this.cols }, (_, i) => u16(cru, (k * LINHAS * this.cols + i) * 2)));
  }
  async gravarTecla(camada, i, codigo) {
    const l = Math.floor(i / this.cols), c = i % this.cols, lugar = ((camada * LINHAS + l) * this.cols + c) * 2;
    await this.pedir([5, camada, l, c, ...par(codigo)], { eco: 4 });
    const v = u16(await this.ler([0x12, ...par(lugar), 2], 4), 4);
    if (v !== codigo) throw new Error(`o teclado ficou com ${v.toString(16)} em vez de ${codigo.toString(16)}`);
    return v;
  }

  // ---- curso e Rapid Trigger: tabelas com uma ficha por tecla ----
  async tabela(sub, tam) {
    const out = [], tot = LINHAS * this.cols, max = Math.floor(24 / tam);
    while (out.length < tot) { const q = Math.min(max, tot - out.length), r = await this.ler([2, 0x96, sub, 0, 0, ...par(out.length), q], 8); for (let k = 0; k < q; k++) out.push([...r.slice(8 + k * tam, 8 + k * tam + tam)]); }
    return out;
  }
  async gravarTabela(sub, tam, de, fichas, salvar) {
    const max = Math.floor(23 / tam), n = Math.ceil(fichas.length / max);
    for (let k = 0; k < n; k++) {
      const parte = fichas.slice(k * max, k * max + max), op = !salvar ? 0 : k === 0 ? 1 : k === n - 1 ? 2 : 0; // para salvar: apaga no primeiro pacote, grava no último, como o programa oficial
      await this.pedir([3, 0x96, sub, 0, 0, ...par(de + k * max), parte.length, op, ...parte.flat()], { eco: 3, ms: 2000 });
      if (op) await dorme(200); // o teclado está ocupado com a memória
    }
  }
  curso = async () => (await this.tabela(S.curso, 2)).map((b) => u16(b, 0));
  rt = async () => (await this.tabela(S.rt, 5)).map((b) => ({ liga: !!b[0], soltar: u16(b, 1), apertar: u16(b, 3) }));
  vivo = async () => (await this.tabela(S.vivo, 2)).map((b) => u16(b, 0) / this.passo);
  // aplica nas teclas pedidas e relê; `salvarCurso` guarda na memória depois
  async mudarFichas(sub, tam, lista) {
    const ordem = [...lista].sort((a, b) => a[0] - b[0]);
    for (let k = 0; k < ordem.length;) { let f = k + 1; while (f < ordem.length && ordem[f][0] === ordem[f - 1][0] + 1) f++; await this.gravarTabela(sub, tam, ordem[k][0], ordem.slice(k, f).map((x) => x[1]), false); k = f; }
    const agora = await this.tabela(sub, tam);
    if (!ordem.every(([i, b]) => iguais(agora[i], b))) throw new Error('o teclado não guardou o acionamento');
  }
  mudarCurso = (lista) => this.mudarFichas(S.curso, 2, lista.map(([i, v]) => [i, par(v)]));
  mudarRt = (lista) => this.mudarFichas(S.rt, 5, lista.map(([i, r]) => [i, [r.liga ? 1 : 0, ...par(r.soltar), ...par(r.apertar)]]));
  async salvarCurso() { for (const [s, tam] of [[S.curso, 2], [S.rt, 5]]) { const t = await this.tabela(s, tam); await this.gravarTabela(s, tam, 0, t, true); if (!(await this.tabela(s, tam)).every((b, i) => iguais(b, t[i]))) throw new Error('o teclado não guardou o acionamento'); } }
  // os modelos mais novos informam os limites, em milésimos de mm; os outros devolvem zeros e usam centésimos
  async limites() {
    const b = await this.ler([2, 0x96, S.limites], 3).catch(() => null), v = b && [3, 5, 7, 9, 11, 13].map((i) => u16(b, i));
    if (!v?.[0]) return { min: 0.05, max: 3.4, passo: 0.01, rtMin: 0.05, rtMax: 3.4, rtPasso: 0.01 };
    this.passo = 1000; const [max, min, passo, rtMax, rtMin, rtPasso] = v.map((x) => x / 1000);
    return { min: min || 0.1, max, passo: passo || 0.01, rtMin: rtMin || 0.01, rtMax: rtMax || max, rtPasso: rtPasso || 0.01 };
  }

  // ---- ajustes soltos ----
  async simples(sub, n) { return [...(await this.ler([2, 0x96, sub], 3)).slice(3, 3 + n)]; }
  async mudarSimples(sub, b) { await this.pedir([3, 0x96, sub, ...b], { eco: 3 }); const v = await this.simples(sub, b.length); if (!iguais(v, b)) throw new Error('o teclado não guardou o ajuste'); return v; }
  opcoes = async () => { const [area, wasd, mac, win, nkro] = await this.simples(S.opcoes, 5); return { area, wasd, mac, win, nkro }; };
  mudarOpcoes = async (o) => { await this.mudarSimples(S.opcoes, [o.area, o.wasd, o.mac, o.win, o.nkro]); return { ...o }; };
  morta = async () => { const b = await this.simples(S.morta, 4); return { topo: u16(b, 0) / this.passo, fundo: u16(b, 2) / this.passo }; };
  mudarMorta = async (m) => { await this.mudarSimples(S.morta, [...par(Math.round(m.topo * this.passo)), ...par(Math.round(m.fundo * this.passo))]); return { ...m }; };
  jogo = async () => (await this.simples(S.jogo, 1))[0];
  // luz lateral: modo (0 desligada, 1 onda, 2 ciclo, 3 fixa, 4 respiração), todas as cores, brilho até 160, velocidade até 40, cor. Quem não tem responde tudo zero
  lateral = async () => { const b = await this.simples(S.lateral, 7); return b.some(Boolean) || /^NANO68/.test(this.nome) ? { modo: b[0], cheia: b[1] & 1, brilho: Math.min(100, Math.round(b[2] / 1.6)), veloc: Math.min(100, Math.round(b[3] / 0.4)), cor: { R: b[4], G: b[5], B: b[6] } } : null; };
  async mudarLateral(l) { const b = [l.modo, l.cheia ? 1 : 0, Math.round(l.brilho * 1.6), Math.round(l.veloc * 0.4), l.cor.R, l.cor.G, l.cor.B]; await this.pedir([3, 0x96, S.lateral, ...b], { eco: 3 }); const v = await this.simples(S.lateral, 3); if (!iguais(v, b.slice(0, 3))) throw new Error('o teclado não guardou a luz lateral'); return { ...l }; }
  // calibração: 18 começa (3 s sem tocar nas teclas), cada tecla vai até o fundo, 19 termina e guarda. 1C traz, por tecla, sensor, curso e 1 = calibrada
  async calibrar(liga) { this.calibrando = true; try { await this.pedir([3, 0x96, liga ? 0x18 : 0x19], { eco: 3, ms: 3000 }); await dorme(200); } finally { this.calibrando = false; } }
  estadoCalib = async () => (await this.tabela(S.calibracao, 5)).map((b) => ({ adc: u16(b, 0), mm: u16(b, 2) / this.passo, ok: b[4] === 1 }));
  fundo = async () => (await this.simples(S.fundo, 1))[0];
  mudarJogo = async (v) => (await this.mudarSimples(S.jogo, [v]))[0];
  mudarFundo = async (v) => (await this.mudarSimples(S.fundo, [v]))[0];

  // ---- luz ----
  luz = async () => { const b = await this.ler([8, S.luz], 2); return { efeito: b[2], veloc: b[4], cor: { R: b[5], G: b[6], B: b[7] }, brilho: b[8], extra: b[9] }; };
  async mudarLuz(o) {
    const l = { ...(await this.luz()), ...o }, manda = (ef) => this.pedir([7, S.luz, ef, 0, l.veloc, l.cor.R, l.cor.G, l.cor.B, Math.min(BRILHO_MAX, l.brilho), l.extra], { eco: 2 });
    await manda(l.efeito);
    const v = await this.luz();
    if (v.efeito !== l.efeito || (l.efeito && v.brilho !== Math.min(BRILHO_MAX, l.brilho))) throw new Error('o teclado não guardou a luz');
    return { ...v, cor: l.cor, veloc: l.veloc }; // a cor volta corrigida pelo teclado: vale a que foi pedida
  }
  async cores() {
    const out = [], tot = LINHAS * this.cols;
    while (out.length < tot) { const q = Math.min(9, tot - out.length), l = Math.floor(out.length / this.cols), c = out.length % this.cols, b = await this.ler([8, S.cores, l, c, q], 5); for (let k = 0; k < q; k++) out.push({ R: b[5 + k * 3], G: b[6 + k * 3], B: b[7 + k * 3] }); }
    return out;
  }
  async pintar(lista) { for (const [i, c] of lista) await this.pedir([7, S.pintar, Math.floor(i / this.cols), i % this.cols, 1, c.R, c.G, c.B], { eco: 5 }); }
  salvarLuz = async () => { await this.pedir([3, 0x96, S.salvarLuz], { eco: 3, ms: 2000 }); await dorme(200); };

  // ---- teclas avançadas ----
  async pares() { // SOCD e RS: 20 vagas com duas teclas
    const out = [];
    for (let i = 0; i < VAGAS; i++) { const b = await this.ler([2, 0x96, S.avancada, 0, 0, 1, i, i], 7); out.push({ modo: b[7], ponto: u16(b, 9), gap: b[11], rt: b[12], a: b[13] * this.cols + b[14], b: b[15] * this.cols + b[16], camada: b[17] }); }
    return out;
  }
  async mudarPar(i, p) {
    const rc = (k) => [Math.floor(k / this.cols), k % this.cols], corpo = p.modo ? [p.modo, i, ...par(p.ponto ?? 0), p.gap ?? 0, p.rt ?? 0, ...rc(p.a), ...rc(p.b), p.camada ?? 0] : Array(11).fill(0);
    await this.pedir([3, 0x96, S.avancada, 0, 0, 3, i, ...corpo], { eco: 3 });
    const v = (await this.ler([2, 0x96, S.avancada, 0, 0, 1, i, i], 7));
    if (v[7] !== p.modo || (p.modo && !iguais([...v.slice(13, 17)], [...rc(p.a), ...rc(p.b)]))) throw new Error('o teclado não guardou o par');
  }
  toque = async (i) => { const b = await this.ler([0xfe, 0x0d, 1, i], 4); return { tocar: u16(b, 4), segurar: u16(b, 6), tempo: u16(b, 8) }; };
  async mudarToque(i, t) {
    await this.pedir([0xfe, 0x0d, 2, i, ...par(t.tocar), ...par(t.segurar), ...par(t.tempo)], { eco: 3 });
    const v = await this.toque(i); if (v.tocar !== t.tocar || v.segurar !== t.segurar || v.tempo !== t.tempo) throw new Error('o teclado não guardou a função');
  }
  dks = async (i) => { const b = await this.ler([2, 0x96, S.dks, 0, 0, 1, i], 7); return Array.from({ length: 4 }, (_, k) => ({ fases: u16(b, 7 + k * 4), tecla: u16(b, 9 + k * 4) })); };
  async mudarDks(i, l) {
    const corpo = l.flatMap((x) => [...par(x.fases), ...par(x.tecla)]);
    await this.pedir([3, 0x96, S.dks, 0, 0, 3, i, ...corpo], { eco: 3 });
    if (!iguais((await this.dks(i)).flatMap((x) => [...par(x.fases), ...par(x.tecla)]), corpo)) throw new Error('o teclado não guardou a função');
  }

  // ---- macros: um espaço só, cada um terminado em zero. O que sobra depois do último fica como está ----
  async macros() { this.nMacros = (await this.ler([0x0c], 1))[1]; const t = u16(await this.ler([0x0d], 1), 1); this.cruMacros = await this.memoria(0x0e, t); return partirMacros(this.cruMacros, this.nMacros); }
  async mudarMacros(lista) {
    const velho = this.cruMacros, corpo = lista.flatMap((m) => [...m, 0]); let fim = 0;
    for (let k = 0; k < this.nMacros && fim < velho.length; k++) { const z = velho.indexOf(0, fim); fim = z < 0 ? velho.length : z + 1; }
    if (corpo.length > velho.length) throw new Error('os macros não cabem no teclado');
    const novo = [...corpo, ...velho.slice(fim), ...Array(velho.length).fill(0)].slice(0, velho.length);
    for (let o = 0; o < novo.length; o += 28) { const x = novo.slice(o, o + 28); if (!iguais(x, velho.slice(o, o + 28))) { await this.pedir([0x0f, ...par(o), x.length, ...x], { eco: 4 }); const v = await this.ler([0x0e, ...par(o), x.length], 4); if (!iguais([...v.slice(4, 4 + x.length)], x)) throw new Error('o teclado não guardou o macro'); } }
    this.cruMacros = novo;
  }
}

export function partirMacros(cru, n) { const out = []; let p = 0; for (let k = 0; k < n; k++) { const z = cru.indexOf(0, p); if (z < 0) { out.push(cru.slice(p)); p = cru.length; } else { out.push(cru.slice(p, z)); p = z + 1; } } return out; }
// ações: { t: 'toca' | 'aperta' | 'solta', tecla } · { t: 'espera', ms } · { t: 'cru', bytes } (o que o app não entende volta igual)
const OP = ['', 'toca', 'aperta', 'solta'];
export function lerMacro(b) {
  const out = [];
  for (let i = 0; i < b.length;) {
    const o = b[i] === 1 ? b[i + 1] : -1;
    if (o >= 1 && o <= 3 && i + 2 < b.length) { out.push({ t: OP[o], tecla: b[i + 2] }); i += 3; }
    else if (o >= 5 && o <= 7 && i + 3 < b.length) { out.push({ t: OP[o - 4], tecla: b[i + 2] | (b[i + 3] << 8) }); i += 4; }
    else if (o === 4 && i + 3 < b.length) { out.push({ t: 'espera', ms: b[i + 2] - 1 + (b[i + 3] - 1) * 255 }); i += 4; }
    else { const q = b[i] === 1 ? 2 : 1, u = out.at(-1), x = b.slice(i, i + q); if (u?.t === 'cru') u.bytes.push(...x); else out.push({ t: 'cru', bytes: [...x] }); i += q; }
  }
  return out;
}
export const escreverMacro = (l) => l.flatMap((a) => (a.t === 'cru' ? a.bytes : a.t === 'espera' ? [1, 4, (a.ms % 255) + 1, Math.floor(a.ms / 255) + 1] : a.tecla > 255 ? [1, OP.indexOf(a.t) + 4, a.tecla & 255, a.tecla >> 8] : [1, OP.indexOf(a.t), a.tecla]));
