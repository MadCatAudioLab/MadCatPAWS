// Terceira família: teclados do qmk.top (GearHub, fabricante RongYuan). Relatórios de recurso (feature) de 64 bytes, número 0, na interface FFFF.
// Pacote: comando, argumentos, soma no byte 7 = FF - (soma dos bytes 0 a 6); nos comandos de luz 07 e 08, no byte 8 (soma de 0 a 7).
// Fatos do protocolo: documentação pública do projeto sharkfin (dniminenn); código nosso. FALTA PROVAR em teclado de verdade.
// `podeEnviar` (leituras) e `podeGravar` são listas fechadas. NUNCA ampliar por faixa: AC, 2C, 7F e 30 apagam memória ou entram no modo de gravação
// (AC parece uma leitura). 1C e 1E são a calibração: a tecla que não for apertada até o fundo pode ficar descalibrada; só em `calibrar`, na ordem do site.
// Duas subfamílias usam os mesmos números para coisas diferentes (09 grava teclas na yc500 e opções na gen2): sem saber qual é, nada é gravado.
const IDENTIDADE = 0x8f, VERSAO = 0x80, LUZ = 0x87, LATERAL = 0x88, FN = 0x90, MACRO = 0x8b, AUTO = 0x97, COLUNA = 0xe5, PRESET = 0x9d, RECURSOS = 0xe6, PATCH = 0xd7;
const LER = { yc500: { perfil: 0x85, mapa: 0x89, debounce: 0x91, repouso: 0x92, opcoes: 0x86 }, gen2: { perfil: 0x84, mapa: 0x8a, debounce: 0x86, repouso: 0x91, opcoes: 0x89, polling: 0x83 } };
const POR = { luz: 0x07, lateral: 0x08, cores: 0x0c, auto: 0x17, coluna: 0x65, aoVivo: 0x1b,
  yc500: { perfil: 0x05, tecla: 0x13, fn: 0x15, lote: 0x09, loteFn: 0x10, debounce: 0x11, repouso: 0x12, opcoes: 0x06, fabrica: 0x02, macro: 0x16 },
  gen2: { perfil: 0x04, tecla: 0x0a, fn: 0x10, debounce: 0x06, repouso: 0x11, opcoes: 0x09, polling: 0x03, fabrica: 0x01, macro: 0x0b, minimo: 0x1c, maximo: 0x1e } };
const PODE_ZERO = (sub) => [AUTO, RECURSOS, ...['perfil', 'opcoes', 'polling', 'debounce'].map((k) => LER[sub][k])];
// FUN60 Ultra (2307 v306) e FUN60 Pro (2304 v309) com o firmware MadCatPAWS: comando D7, camadas Fn e, desde a v2, opções por tecla (v3opcoes.js). O oficial devolve o pedido igual; só vale se vierem 'M' e 'P'.
// Só a v4 em diante vale: nela, Fn1, Fn2 e Fn3 são de cada perfil. As anteriores tinham outros números para as camadas e nunca foram para um teclado.
// 0 = pergunta · 1 = grava uma página de camada · 2 = grava uma tecla dela · 3 = volta ao padrão a Fn1 com a Fn2 (0) ou a Fn3 (1) · 4 = lê. sf: ver sfDe · 5 = lê 7 registros de opções por página, 6 = grava um · 12 lê e 13 grava a cor do Caps Lock · v5: 14 lê e 15 grava a velocidade das teclas de mouse
const COM_PATCH = (id, revisao) => ({ 2307: 0x306, 2304: 0x309 })[id] === revisao, OPCOES = 0xe0, PAGS_OP = 19, REGISTROS = 127, PAGS_FN = 9, POR_PAG = 14; // 9 páginas de 14 teclas
// v3: 7 = cores que estão indo para os LEDs, 18 por página · 8 = luz própria do perfil · 9 lê, 10 grava e 11 mostra um dos 9 avisos de troca (v3luz.js)
export const VERSAO_PATCH = 4, sfDe = (fn, sistema) => (fn === 2 ? 4 + sistema : sistema * 2 + fn); // fn: 0 Fn1, 1 Fn2, 2 Fn3. sistema: 0 Windows, 1 Mac
const LUZ_PROPRIA = 1, AVISO = 2, AO_VIVO = 4, COR_CAPS = 16, MOUSE = 32, V6 = 128, RTNORMAL = 1, VAGAS = 2, SUAVE = 4, SEM_MAC = 8, TOPO = 16, MEIO = 32, LEDS = 61, comum = [1, 7, 13, 19, 25, 31, 37, 43, 49, 55, 61, 67, 73, 79, 80, 74, 68, 62, 56, 50, 44, 38, 32, 26, 20, 14, 8, 2, 3, 9, 15, 21, 27, 33, 39, 45, 51, 57, 63, 69, 81, 76, 70, 64, 58, 52, 46, 40, 34, 28, 22, 16, 4, 5, 17, 23, 41];
const LUGAR_LED = { 2304: [...comum, 65, 71, 77, 83], 2307: [...comum, 59, 65, 71, 77] }; // lugar da tecla de cada LED, na ordem da fila
export const podePerguntarPatch = (p, paws) => p[0] === PATCH && ((p[1] === 0 && p.slice(2, 7).every((x) => !x) && p.slice(8).every((x) => !x))
  || (!!paws && p[1] === 4 && p[2] < 4 && p[3] < 6 && p[4] < PAGS_FN && !p[5] && !p[6] && p.slice(8).every((x) => x === MARCA))
  || (!!(paws?.recursos & OPCOES) && p[1] === 5 && p[2] < 4 && p[3] === 0xff && p[4] < PAGS_OP && !p[5] && !p[6] && p.slice(8).every((x) => x === MARCA))
  || (!!(paws?.recursos2 & AO_VIVO) && p[1] === 7 && p[2] < 4 && p.slice(3, 7).every((x) => !x) && p.slice(8).every((x) => x === MARCA))
  || (!!(paws?.recursos2 & COR_CAPS) && p[1] === 12 && p[2] < 4 && p.slice(3, 7).every((x) => !x) && p.slice(8).every((x) => x === MARCA))
  || (!!(paws?.recursos3 & VAGAS) && p[1] === 17 && p.slice(2, 7).every((x) => !x) && p.slice(8).every((x) => x === MARCA))
  || (!!(paws?.recursos2 & MOUSE) && p[1] === 14 && p.slice(2, 7).every((x) => !x) && p.slice(8).every((x) => x === MARCA))
  || (!!(paws?.recursos2 & AVISO) && p[1] === 9 && p[2] < 9 && p.slice(3, 7).every((x) => !x) && p.slice(8).every((x) => x === MARCA)));
export const podeGravarPatch = (p, paws) => (!!(paws?.recursos2 & AVISO) && p[0] === PATCH && p[2] < 9 && !p[3] && !p[4] && !p[6] && ((p[1] === 10 && p[5] <= 1 && p[8] <= 2) || (p[1] === 11 && !p[5])))
  || !!paws && p[0] === PATCH && p[2] < 4 && !p[6]
  && ((p[1] === 1 && p[3] < 6 && p[4] < PAGS_FN && p[5] <= 1) || (!!(paws.recursos2 & COR_CAPS) && p[1] === 13 && !p[3] && !p[4] && !p[5] && p[8] <= 1) || (!!(paws.recursos2 & MOUSE) && p[1] === 15 && p.slice(2, 6).every((x) => !x) && (p[8] | p[9] << 8) >= 10 && (p[8] | p[9] << 8) <= 10000 && p[10] >= 1 && p[10] <= 100) || (p[1] === 2 && p[3] < 6 && p[4] < LUGARES && p[5] === 1) || (p[1] === 3 && p[3] <= 1 && !p[4] && !p[5])
    || (!!(paws.recursos3 & VAGAS) && p[1] === 18 && p[2] <= 1 && p.slice(3, 6).every((x) => !x) && (p.slice(8, 14).every((x) => !x) || ((p[10] | p[11] << 8) >= 2000 && (p[10] | p[11] << 8) <= 4500 && (p[12] | p[13] << 8) >= 2000 && (p[12] | p[13] << 8) <= 60000)))
    || (!!(paws.recursos2 & 64) && p[1] === 16 && p[2] <= 1 && p.slice(3, 6).every((x) => !x))
    || (!!(paws.recursos & OPCOES) && p[1] === 6 && p[3] < REGISTROS && !p[4] && p[5] <= 1) || (!!(paws.recursos2 & LUZ_PROPRIA) && p[1] === 8 && p[3] <= 1 && !p[4] && !p[5]));
const PAGINAS = 8;
export const LUGARES = 126; // 21 colunas de 6; os lugares 126 e 127 existem no mapa, mas não têm tecla
export const MACROS = 50, MACRO_BYTES = 256;
// gen2: o comando de leitura monta a resposta por cima do pedido. Campo que o firmware não tem volta com o que mandamos: esta marca diz que ele não existe
const MARCA = 0xee;
// colunas dos teclados magnéticos: um valor por tecla
export const COL = { curso: 0, soltura: 1, pressionar: 2, soltar: 3, inicio: 4, tempo: 5, morta: 6, modo: 7, acoes: 8, par: 9, topo: 251, switches: 252, calibracao: 254 };
const MEIO_DE = { [COL.pressionar]: 0x40, [COL.soltar]: 0x80 }; // v7: bits da coluna do topo que tiram meio passo (0,005 mm) do Rapid Trigger. Aqui no app o valor da coluna fica com ,5
export const OPCIONAIS = [COL.topo, COL.switches]; // só gen2 mais nova
const LARGAS = [COL.calibracao, COL.curso, COL.soltura, COL.pressionar, COL.soltar, COL.inicio, COL.morta];
export const RT = 0x80, RT_NORMAL = 0x40, // 0x40 só no firmware MadCatPAWS v6: sem ele, o Rapid Trigger é o contínuo, como o de fábrica
  TIPO = { DKS: 2, MT: 3, TGL: 4, TGL_REPETE: 5, SOCD: 7, SOCD_NEUTRO: 8, SOCD_VENCE: 9, SOCD_PERDE: 10 };
export const POLLING = [8000, 4000, 2000, 1000, 500, 250, 125]; // Hz, na ordem dos números do teclado
export const POR_TECLA = 13; // efeito de luz com uma cor em cada tecla

const somar = (p, n) => 0xff - (p.slice(0, n).reduce((a, b) => a + b, 0) & 0xff);
export function montarV3(cmd, args = [], dados = null) {
  const p = new Uint8Array(64);
  p.set([cmd, ...args]);
  if (cmd === POR.luz || cmd === POR.lateral) p[8] = somar(p, 8); else p[7] = somar(p, 7);
  if (dados) p.set(dados, 8);
  return p;
}
export function podeEnviar(p, sub) {
  const [cmd, a, b, c, d] = p, resto = (n) => p.slice(n, 7).every((x) => !x) && p.slice(8).every((x) => !x);
  if (cmd === IDENTIDADE) return resto(1);
  if (!sub) return (cmd === LER.yc500.mapa && resto(1)) || (cmd === LER.gen2.mapa && a === 0 && b === 0xff && resto(3)); // só a primeira página, para descobrir a subfamília
  if (sub === 'gen2' && ((cmd === AUTO && a === MARCA && resto(2)) || (cmd === LER.gen2.opcoes && !a && !b && p.slice(3, 7).every((x) => x === MARCA) && p.slice(8).every((x) => !x)))) return true; // as marcas não são valores: ver MARCA
  if (sub === 'gen2' && cmd === LER.gen2.repouso && p.slice(1, 7).every((x) => !x) && p.slice(8, 16).every((x) => x === MARCA) && p.slice(16).every((x) => !x)) return true;
  if ([LUZ, LATERAL, AUTO, ...['perfil', 'debounce', 'repouso', 'opcoes', 'polling'].map((k) => LER[sub][k])].includes(cmd) && resto(1)) return true;
  if (cmd === MACRO) return ((a < MACROS && b < 4) || (sub === 'gen2' && a === 0 && b < MACROS * 4)) && resto(3);
  if (cmd === RECURSOS) return sub === 'gen2' && resto(1);
  if (cmd === COLUNA) return a === COL.acoes ? b === 0 && c < LUGARES && resto(4) : (a <= COL.par || (sub === 'gen2' && [COL.calibracao, ...OPCIONAIS].includes(a))) && b === 1 && c < 4 && resto(4);
  if (sub === 'yc500') return ([VERSAO, PRESET].includes(cmd) && resto(1)) || (cmd === LER.yc500.mapa && a < 16 && b < PAGINAS && resto(3)) || (cmd === FN && a < 8 && b < PAGINAS && resto(3));
  return (cmd === LER.gen2.mapa && a < 8 && b === 0xff && c < PAGINAS && d < 4 && resto(5)) || (cmd === FN && a < 4 && b < 8 && c === 0xff && d < PAGINAS && resto(5));
}
// imagens: quantas imagens de Cor por tecla, além da 0, podem ser gravadas. NUNCA mais de 4: a 5 em diante trava o firmware do FUN60 (simulador, 27/12/2026)
export function podeGravar(p, sub, magnetico, imagens = 0) {
  if (!sub) return false;
  const [cmd, a, b, c, d, e, f] = p, y = sub === 'yc500', G = POR[sub], nada = (n) => p.slice(n, 7).every((x) => !x);
  if (cmd === POR.luz || cmd === POR.lateral) return a < 32 && b <= 8 && c <= 8;
  if (cmd === POR.auto) return a <= 1 && nada(2);
  if (cmd === POR.cores) return y ? a === 0 && b === 0x80 && c === 1 && d < 7 && !e && !f : a <= Math.min(4, imagens) && b === 0xff && c < 7 && d === (c === 6 ? 42 : 56) && e === (c === 6 ? 1 : 0) && !f;
  if (cmd === G.macro) return a < MACROS && b < 5 && c === 56 && d <= 1 && !e && !f;
  if (cmd === G.fabrica) return nada(1);
  if (cmd === G.perfil) return a < (y ? 16 : 8) && nada(2);
  if (cmd === G.debounce) return y ? a === 0 && b >= 1 && b <= 10 && nada(3) : a >= 1 && a <= 10 && nada(2);
  if (cmd === G.repouso) return nada(1);
  if (!y && cmd === G.polling) return a === 0 && b < POLLING.length && nada(3);
  if (!y && cmd === G.opcoes) return a < 4 && b < 8 && c <= 1 && d <= 5 && e <= 1 && f <= 1 && p[8] <= 1 && p[9] <= 1;
  if (!y && magnetico && [G.minimo, G.maximo].includes(cmd)) return a <= 1 && nada(2);
  if (magnetico && cmd === POR.coluna) return (a <= COL.par || (!y && OPCIONAIS.includes(a))) && b === 0 && c < LUGARES && d <= 1 && !e && !f;
  if (!y && magnetico && cmd === POR.aoVivo) return a <= 1 && nada(2);
  if (y) return (cmd === G.opcoes && a === 0 && !(b & 0x80) && !e && !f) || (cmd === G.tecla && a < 16 && b < LUGARES && nada(3)) || (cmd === G.fn && a < 8 && b < LUGARES && nada(3)) || ([G.lote, G.loteFn].includes(cmd) && a < 8 && b === 0xf8 && c === 1 && d < 9 && !e && !f);
  return (cmd === G.tecla && a < 8 && b < LUGARES && !c && !d && e === 1 && f < 4) || (cmd === G.fn && a < 4 && b < 8 && c < LUGARES && nada(4));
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
const limite = (v, a, b) => Math.min(b, Math.max(a, v));
export const hexa = (b) => [...b].map((n) => n.toString(16).padStart(2, '0')).join('');
export const COR_SERVICO = { R: 0, G: 200, B: 200 }; // o que o programa oficial grava em Cor por tecla, no lugar da cor dos efeitos
const PADRAO_CORES = [[255, 0, 0], [255, 128, 0], [255, 255, 0], [0, 255, 0], [0, 255, 255], [0, 0, 255], [255, 0, 255]]; // cor 0 a 6 = uma das cores prontas do teclado

// ---- macros: repetições (2 bytes) e depois ação e espera, até quatro zeros ----
export function lerMacro(b) {
  const acoes = []; let i = 2;
  if (b.slice(0, 8).every((x) => x === 255)) return { vezes: 1, acoes }; // memória nunca gravada: vazio, não 127 ações de tecla 255
  while (i + 1 < b.length) {
    const c = b[i], v = b[i + 1];
    if (!c && !v) break;
    if (c === 0xf9) { acoes.push({ mouse: [b[i + 2] << 24 >> 24, b[i + 3] << 24 >> 24], espera: v }); i += 4; continue; }
    const curta = (v & 0x7f) !== 0;
    acoes.push({ tecla: c, aperta: !!(v & 0x80), espera: curta ? v & 0x7f : b[i + 2] | (b[i + 3] << 8) }); i += curta ? 2 : 4;
  }
  return { vezes: b[0] | (b[1] << 8), acoes };
}
export function montarMacro({ vezes = 1, acoes }) {
  const b = [vezes & 255, vezes >> 8];
  for (const a of acoes) {
    if (a.mouse) b.push(0xf9, limite(a.espera, 0, 255), a.mouse[0] & 255, a.mouse[1] & 255);
    else if (a.espera > 0 && a.espera <= 127) b.push(a.tecla, (a.aperta ? 0x80 : 0) | a.espera);
    else b.push(a.tecla, a.aperta ? 0x80 : 0, a.espera & 255, a.espera >> 8);
  }
  b.push(0, 0, 0, 0);
  if (b.length > MACRO_BYTES) throw new Error('macro grande demais');
  return Uint8Array.from({ length: MACRO_BYTES }, (_, i) => b[i] ?? 0);
}

export class TecladoV3 {
  constructor(dev, partes = [dev]) { this.dev = dev; this.partes = partes; this.trafego = []; this.fila = Promise.resolve(); this.sub = null; this.magnetico = false; this.fnSistema = 0; this.fnPerfil = null; }
  async abrir() { if (!this.dev.opened) await this.dev.open(); }
  async fechar() { this.pararAvisos(); try { await this.pararAoVivo(); } catch {} try { await this.dev.close(); } catch {} }
  emFila(f) { const p = this.fila.then(f); this.fila = p.catch(() => {}); return p; }

  // o teclado monta a resposta por cima do pedido: se tudo o que ele tem a dizer é zero (perfil 1, 8000 Hz, tudo desligado), a resposta sai IGUAL ao pedido
  // (visto no Epomaker G84 HE, 24/12/2026). Nos comandos de PODE_ZERO, o pedido devolvido em todas as tentativas vale como zeros
  // comando não suportado não dá erro: o teclado repete a resposta ANTERIOR, ou devolve o próprio pedido. Com eco, confere o comando no byte 0;
  // nas páginas (sem eco), pergunta antes a identidade: se vier ela de volta, não houve resposta
  pedir(cmd, args = [], { eco = true, dados = null, serve = (r) => r[0] === cmd } = {}) {
    return this.emFila(async () => {
      const antes = eco ? null : await this.#trocar(IDENTIDADE, [], (r) => r[0] === IDENTIDADE);
      return this.#trocar(cmd, args, eco ? serve : (r) => !igual(r, antes), dados);
    });
  }
  async #trocar(cmd, args, serve, dados = null) {
    const p = montarV3(cmd, args, dados);
    if (!(cmd === PATCH ? this.candidato && podePerguntarPatch(p, this.paws) : podeEnviar(p, this.sub))) throw new Error(`comando ${cmd.toString(16)} fora da lista de leitura`);
    await this.#mandar(p);
    let r, iguais = 0;
    for (let vez = 0; vez < 8; vez++) {
      await dorme(vez ? 25 : 12);
      const v = await this.dev.receiveFeatureReport(0);
      r = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
      if (r.length === 65 && r[0] === 0) r = r.slice(1); // alguns sistemas devolvem o número do relatório na frente
      if (r.length >= 64 && serve(r) && !igual(r.slice(0, 64), p)) { r = r.slice(0, 64); this.#anotar(p, r); return r; }
      if (r.length >= 64 && igual(r.slice(0, 64), p)) iguais++;
    }
    this.#anotar(p, r);
    if (iguais === 8 && this.sub && PODE_ZERO(this.sub).includes(cmd)) { r = r.slice(0, 64); r[7] = 0; return r; } // o byte 7 é a soma do pedido, não valor
    throw new Error(`o teclado não respondeu ao comando ${cmd.toString(16)}`);
  }
  #anotar(p, r) { if (this.trafego.length < 400) this.trafego.push([p.slice(0, 8), r]); }
  // menos de 12 ms entre pacotes trava o teclado até reconectar o cabo
  async #mandar(p) { const falta = 15 - (performance.now() - (this.ultimo ?? 0)); if (falta > 0) await dorme(falta); await this.dev.sendFeatureReport(0, p); this.ultimo = performance.now(); }
  gravar(cmd, args = [], dados = null) {
    return this.emFila(async () => {
      const p = montarV3(cmd, args, dados);
      if (!(cmd === PATCH ? podeGravarPatch(p, this.paws) : podeGravar(p, this.sub, this.magnetico, this.paws?.recursos2 & LUZ_PROPRIA ? 4 : 0))) throw new Error(`comando ${hexa(p.slice(0, 7))} fora da lista de gravação`);
      await this.#mandar(p); this.#anotar(p, null);
    });
  }
  // relê até bater: a gravação na memória do teclado leva um instante
  async conferir(oque, ler, certo) {
    for (const ms of [20, 80, 200, 500]) { await dorme(ms); const v = await ler(); if (certo(v)) return v; }
    throw new Error(`${oque}: o teclado não confirmou`);
  }

  // número do modelo e subfamília. Sem número válido, não é desta família; sem subfamília, `sub` fica null e nada mais é lido
  async identificar() {
    this.sub = null; this.magnetico = false; this.paws = null; this.candidato = false;
    const r = await this.pedir(IDENTIDADE), id = (r[1] | (r[2] << 8) | (r[3] << 16) | (r[4] << 24)) >>> 0;
    if (!id || (id > 0xffff && id < 0x0ffffff0) || id > 0x0fffffff) throw new Error('o teclado não informou o modelo');
    const pagina = async (cmd, args) => { try { return await this.pedir(cmd, args, { eco: false }); } catch { return new Uint8Array(64).fill(0xff); } };
    const r89 = await pagina(LER.yc500.mapa, [0, 0]), r8a = await pagina(LER.gen2.mapa, [0, 0xff, 0, 0]);
    this.sub = subfamilia(r89, r8a);
    let v = this.sub === 'gen2' ? r[7] | (r[8] << 8) : 0;
    if (this.sub === 'yc500') try { const x = await this.pedir(VERSAO); v = x[1] | (x[2] << 8); } catch {}
    this.revisao = v;
    if (this.sub) await this.#verMagnetico(pagina);
    this.candidato = this.sub === 'gen2' && COM_PATCH(id, v);
    if (this.candidato) try { await this.lerPatch(); } catch {} // sem resposta própria = firmware oficial
    this.info = { id, sub: this.sub, versao: v ? v.toString(16) : null, ...(this.paws ? { paws: this.paws.versao } : {}), magnetico: this.magnetico, sensorSemLeitura: !!this.sensorSemLeitura, passoMm: this.magnetico ? this.unidade : null };
    return this.info;
  }
  // magnético = a coluna do curso responde números que fazem sentido
  async #verMagnetico(pagina) {
    this.quatro = false;
    if (this.sub === 'yc500') { // aqui o perfil anda de 4 em 4 quando o teclado é magnético
      try { const r = await this.pedir(PRESET); this.quatro = r[7] === 0 && r[1] <= 3; } catch {}
      if (!this.quatro) return;
    }
    const r = await pagina(COLUNA, [COL.curso, 1, 0]), v = this.#larga(COL.curso) ? Array.from({ length: 32 }, (_, i) => r[2 * i] | (r[2 * i + 1] << 8)) : [...r];
    this.magnetico = v.filter((x) => x > 0 && x <= (this.sub === 'gen2' ? 4000 : 45)).length >= v.length * 0.7;
    this.sensorSemLeitura = this.quatro && !this.magnetico;
    if (!this.magnetico || this.sub === 'yc500') { this.unidade = 0.1; return; }
    // mm por passo: sai da versão, mas alguns modelos fogem à regra. O curso para soltar fica perto de 2,8 mm em quase toda tecla: serve de prova
    const regra = this.revisao >= 0x500 ? 0.005 : this.revisao && this.revisao < 0x300 ? 0.1 : 0.01, q = await pagina(COLUNA, [COL.soltura, 1, 0]);
    // mas ele também pode ser ajustado (G84 HE: 0,39 mm nos dois): só troca a regra se o acionamento também couber na escala nova
    const mediana = (l) => { const o = l.filter(Boolean).sort((a, b) => a - b); return o[o.length >> 1] ?? 0; };
    const m = mediana(Array.from({ length: 32 }, (_, i) => q[2 * i] | (q[2 * i + 1] << 8))), c = mediana(v), serve = (u) => m * u >= 1.5 && m * u <= 4.2;
    const cabem = [0.01, 0.005, 0.001, 0.1].filter((u) => serve(u) && c * u >= 0.1 && c * u <= 3.5);
    this.unidade = serve(regra) || !cabem.length ? regra : cabem[0];
    try { const e = await this.pedir(RECURSOS), exata = { 1: 0.005, 2: 0.001 }[e[2]]; if (exata) this.unidade = exata; } catch {} // as versões mais novas dizem a precisão
  }
  #larga(col) { return this.sub === 'gen2' && LARGAS.includes(col); }
  mapaDe(perfil, sub = 0) { return this.quatro ? perfil * 4 + sub : perfil; } // número do mapa na yc500

  async perfil() { const n = (await this.pedir(LER[this.sub].perfil))[1]; return this.quatro ? n >> 2 : n; }
  // o perfil também muda pelas teclas (Fn+Z a V no G84 HE). O teclado pode avisar por um relatório de entrada, cujo formato não conhecemos em todos os modelos:
  // qualquer relatório que não seja o curso ao vivo (1B) só serve de sinal para perguntar o perfil. f(bytes)
  async ouvirAvisos(f) {
    this.pararAvisos();
    const l = new Set([this.dev, ...this.partes.filter((x) => x.collections?.some((c) => c.usagePage === 0xffff && c.usage === 1))]);
    const ouvir = (e) => { const b = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength); if (b[0] !== 0x1b) f(b, e.reportId); };
    this.avisos = { l, ouvir };
    for (const d of l) { d.addEventListener('inputreport', ouvir); if (!d.opened) try { await d.open(); } catch {} }
  }
  pararAvisos() { const a = this.avisos; if (!a) return; this.avisos = null; for (const d of a.l) d.removeEventListener('inputreport', a.ouvir); }
  // pergunta que se repete: não ocupa a lista de pacotes que vai para o Log
  async perfilQuieto() { const n = this.trafego.length; try { return await this.perfil(); } catch { return null; } finally { this.trafego.length = Math.min(n, this.trafego.length); } }
  async trocarPerfil(n) { await this.gravar(POR[this.sub].perfil, [this.mapaDe(n)]); return this.conferir('perfil', () => this.perfil(), (v) => v === n); }

  // ---- luz ----
  async #lerLuz(cmd) {
    const [, modo, v, brilho, o, R, G, B] = await this.pedir(cmd), cor = o & 15, pronta = cor === this.corFixa ? null : PADRAO_CORES[cor];
    return { modo, velocidade: cmd === LUZ ? limite((this.sub === 'yc500' ? 5 : 4) - v, 0, 4) : v, brilho, opcao: o >> 4, cor, rgb: pronta ? { R: pronta[0], G: pronta[1], B: pronta[2] } : { R, G, B } }; // na luz principal, o teclado conta a velocidade ao contrário
  }
  luz() { return this.#lerLuz(LUZ); }
  lateral() { return this.#lerLuz(LATERAL); }
  async mudarLuz(l, lateral = false) {
    const v = lateral ? l.velocidade : (this.sub === 'yc500' ? 5 : 4) - l.velocidade, fixo = !lateral && l.modo === POR_TECLA;
    let { R, G, B } = fixo ? COR_SERVICO : l.rgb;
    if (R > 250 && G > 250 && B > 250) R = G = B = 250; // o branco do programa oficial
    await this.gravar(lateral ? POR.lateral : POR.luz, [l.modo, v, l.brilho, (fixo ? this.#imagem : l.opcao) << 4 | l.cor, R, G, B]);
    return this.conferir('luz', () => (lateral ? this.lateral() : this.luz()), (x) => x.modo === l.modo && x.brilho === l.brilho);
  }
  // uma cor por tecla: vai para a memória do teclado e ele não devolve. Envio repetido trava o teclado, por isso a espera entre um e outro
  async mandarCores(cores, imagem = 0) {
    const espera = 10000 - (performance.now() - (this.cores ?? -1e9)); if (espera > 0) await dorme(espera);
    const b = new Uint8Array(384); for (const [k, c] of Object.entries(cores)) b.set([c.R, c.G, c.B], k * 3);
    for (let i = 0; i < 7; i++) {
      const y = this.sub === 'yc500', parte = b.slice(i * 56, y ? i * 56 + 56 : Math.min(378, i * 56 + 56));
      await this.gravar(POR.cores, y ? [0, 0x80, 1, i] : [imagem, 0xff, i, parte.length, i === 6 ? 1 : 0], parte); await dorme(100);
    }
    this.cores = performance.now(); await dorme(2000);
  }

  // ---- firmware MadCatPAWS (FUN60 Ultra) ----
  // mudadas: um bit por perfil com a Fn1 ou a Fn2 fora do padrão, e quatro para a Fn3; pendente: gravação ainda não terminada
  async lerPatch() {
    const r = await this.pedir(PATCH, [0], { serve: (x) => x[0] === PATCH && x[1] === 0 && x[2] === 77 && x[3] === 80 });
    if (r[4] < VERSAO_PATCH) { this.pawsVelho = r[4]; return (this.paws = null); } // funciona como o oficial, sem as telas do patch
    return (this.paws = { versao: r[4], recursos: r[5], mudadas: r[6], pendente: r[12], recursos2: r[15], luzes: r[16], emTeste: !!r[17], blocoLuz: r[18], perfil: r[13], recursos3: r[15] & V6 ? r[19] : 0 });
  }
  get fnTela() { return this.qualFn ?? 0; } // a camada Fn aberta na tela: 0 = Fn1, 1 = Fn2, 2 = Fn3
  // v6: Rapid Trigger normal ou contínuo, dois switches da lista, indicação suave, sem conjunto Mac (fica no app) e zona morta no topo
  get temMeio() { return !!(this.paws?.recursos3 & MEIO); }
  get temRtNormal() { return !!(this.paws?.recursos3 & RTNORMAL); } get temVagas() { return !!(this.paws?.recursos3 & VAGAS); } get temSuave() { return !!(this.paws?.recursos3 & SUAVE); } get semMac() { return !!(this.paws?.recursos3 & SEM_MAC); } get temTopo() { return !!(this.paws?.recursos3 & TOPO); }
  async lerVagas() { const r = await this.pedir(PATCH, [17], { dados: new Uint8Array(56).fill(MARCA), serve: (x) => x[0] === PATCH && x[1] === 17 }), n = (i) => r[i] | (r[i + 1] << 8); return [8, 14].map((i) => (n(i + 2) ? { id: n(i), curso: n(i + 2), coef: n(i + 4) } : null)); }
  async gravarVaga(v, s) { await this.gravar(PATCH, [18, v], Uint8Array.from((s ? [s.id, s.curso, s.coef] : [0, 0, 0]).flatMap((x) => [x & 255, x >> 8]))); await this.#assentar(); const l = (await this.lerVagas())[v]; if ((l?.id ?? 0) !== (s?.id ?? 0) || (l?.curso ?? 0) !== (s?.curso ?? 0) || (l?.coef ?? 0) !== (s?.coef ?? 0)) throw new Error('switch: o teclado não confirmou'); return l; }
  get sisTela() { return !this.semMac && this.fnSistema === 1 ? 1 : 0; } // e o sistema dela, o que está em uso: vem de uma chave no próprio teclado (o firmware lê um pino e ignora o comando 09)
  async #assentar() { for (let i = 0; i < 60; i++) { if (!(await this.lerPatch()).pendente) return; await dorme(40); } throw new Error('o teclado não terminou de gravar a Fn'); }
  async #paginaFn(perfil, sf, i) { const r = await this.pedir(PATCH, [4, perfil, sf, i], { dados: new Uint8Array(56).fill(MARCA), serve: (x) => [PATCH, 4, perfil, sf, i].every((v, k) => x[k] === v) }); return Array.from({ length: POR_PAG }, (_, k) => [...r.slice(8 + k * 4, 12 + k * 4)]); }
  async mapaFn(perfil, fn, sistema = this.sisTela) { const l = []; for (let i = 0; i < PAGS_FN; i++) l.push(...await this.#paginaFn(perfil, sfDe(fn, sistema), i)); l.push([0, 0, 0, 0], [0, 0, 0, 0]); return l; }
  async gravarTeclaFn(perfil, lugar, v, { fn = this.fnTela, sistema = this.sisTela } = {}) {
    const sf = sfDe(fn, sistema); await this.gravar(PATCH, [2, perfil, sf, lugar, 1], v); await this.#assentar();
    return this.conferir('tecla', async () => (await this.#paginaFn(perfil, sf, Math.floor(lugar / POR_PAG)))[lugar % POR_PAG], (x) => igual(x, v));
  }
  // Fn1 de fábrica, Fn2 e Fn3 vazias, no Windows e no Mac
  async restaurarFn(perfil) { for (const x of [0, 1]) { await this.gravar(PATCH, [3, perfil, x]); await this.#assentar(); } if (this.paws.mudadas >> perfil & 0x11) throw new Error('camadas Fn: o teclado não confirmou'); }
  // as seis camadas do perfil, na ordem de sfDe. As quatro primeiras ficam num setor da memória e as da Fn3 em outro: uma gravação para cada
  async gravarCamadas(perfil, fns) {
    const quais = this.semMac ? [0, 1, 4] : [0, 1, 2, 3, 4, 5], salva = (sf) => (this.semMac ? sf === 4 : sf === 3 || sf === 5); // sem o conjunto Mac, as três moram juntas
    for (const sf of quais) { for (let i = 0; i < PAGS_FN; i++) await this.gravar(PATCH, [1, perfil, sf, i, salva(sf) && i === PAGS_FN - 1 ? 1 : 0], Uint8Array.from(fns[sf].slice(i * POR_PAG, (i + 1) * POR_PAG).flat())); if (salva(sf)) await this.#assentar(); }
    for (const sf of quais) { const m = await this.mapaFn(perfil, sf > 3 ? 2 : sf & 1, sf > 3 ? sf & 1 : sf >> 1); if (m.some((v, k) => k < LUGARES && !igual(v, fns[sf][k]))) throw new Error('camadas Fn: o teclado não confirmou'); }
  }
  // cor do Caps Lock ligado, por perfil: [1 = usa a cor, 0 = branco de fábrica, r, g, b]
  async lerCaps(perfil) { if (!(this.paws?.recursos2 & COR_CAPS)) return null; const r = await this.pedir(PATCH, [12, perfil], { dados: new Uint8Array(56).fill(MARCA), serve: (x) => x[0] === PATCH && x[1] === 12 && x[2] === perfil }); return [...r.slice(8, 12)]; }
  async gravarCaps(perfil, c) { await this.gravar(PATCH, [13, perfil], Uint8Array.from(c)); await this.#assentar(); if (!igual(await this.lerCaps(perfil), c)) throw new Error('cor do Caps Lock: o teclado não confirmou'); }

  // teclas de mouse: DPI do cursor e passos da roda por segundo, para todos os perfis
  get temMouse() { return !!(this.paws?.recursos2 & MOUSE); }
  // só o Pro: no Ultra, o sistema é uma chave física
  get trocaSistema() { return !!(this.paws?.recursos2 & 64); }
  async mudarSistema(s) { await this.gravar(PATCH, [16, s]); return this.conferir('sistema', async () => (await this.opcoes()).sistema, (v) => v === s); }
  async lerMouse() { const r = await this.pedir(PATCH, [14], { dados: new Uint8Array(56).fill(MARCA), serve: (x) => x[0] === PATCH && x[1] === 14 }); return { dpi: r[8] | r[9] << 8, roda: r[10] }; }
  async gravarMouse({ dpi, roda }) { await this.gravar(PATCH, [15], Uint8Array.from([dpi & 255, dpi >> 8, roda])); await this.#assentar(); const r = await this.lerMouse(); if (r.dpi !== dpi || r.roda !== roda) throw new Error('mouse: o teclado não confirmou'); }

  // opções por tecla (v2): lista de 127 registros de 8 bytes; null = firmware sem elas
  async lerOpcoes(perfil) {
    if (!(this.paws?.recursos & OPCOES)) return null;
    const l = []; for (let i = 0; i < PAGS_OP; i++) { const r = await this.pedir(PATCH, [5, perfil, 0xff, i], { dados: new Uint8Array(56).fill(MARCA), serve: (x) => [PATCH, 5, perfil, 0xff, i].every((v, k) => x[k] === v) }); for (let k = 0; k < 7; k++) l.push([...r.slice(8 + k * 8, 16 + k * 8)]); }
    return l.slice(0, REGISTROS);
  }
  // l = [[registro, 8 bytes]]; só o último manda salvar
  async gravarOpcoes(perfil, l) {
    for (let i = 0; i < l.length; i++) await this.gravar(PATCH, [6, perfil, l[i][0], 0, i === l.length - 1 ? 1 : 0], Uint8Array.from(l[i][1]));
    await this.#assentar(); const m = await this.lerOpcoes(perfil);
    if (l.some(([k, r]) => !igual(m[k], r))) throw new Error('opções: o teclado não confirmou');
  }

  // ---- luz por perfil, cores ao vivo e avisos de troca (v3) ----
  get #imagem() { return this.paws?.recursos2 & LUZ_PROPRIA && this.paws.blocoLuz <= 4 ? this.paws.blocoLuz : 0; } // o bloco de luz em uso: 0 = a comum, 1 a 4 = a do perfil
  async usarLuzPropria(perfil, on) { await this.gravar(PATCH, [8, perfil, on ? 1 : 0]); await this.#assentar(); if (!!(this.paws.luzes >> perfil & 1) !== on) throw new Error('luz própria: o teclado não confirmou'); await dorme(60); await this.lerPatch(); }
  // [r, g, b] por lugar de tecla; null = parou no meio
  async coresAoVivo(segue = () => true) {
    const l = {}, onde = LUGAR_LED[this.info.id], n = this.trafego.length;
    try {
      for (let i = 0; i < 4; i++) {
        if (!segue()) return null;
        const r = await this.pedir(PATCH, [7, i], { dados: new Uint8Array(56).fill(MARCA), serve: (x) => x[0] === PATCH && x[1] === 7 && x[2] === i });
        for (let k = 0; k < 18 && i * 18 + k < LEDS; k++) l[onde[i * 18 + k]] = [...r.slice(8 + k * 3, 11 + k * 3)];
      }
      return l;
    } finally { this.trafego.length = Math.min(n, this.trafego.length); } // não ocupa o Log
  }
  async lerAviso(i) { const r = await this.pedir(PATCH, [9, i], { dados: new Uint8Array(56).fill(MARCA), serve: (x) => x[0] === PATCH && x[1] === 9 && x[2] === i }); return [...r.slice(8, 40)]; }
  async gravarAviso(i, r, salvar = true) { await this.gravar(PATCH, [10, i, 0, 0, salvar ? 1 : 0], Uint8Array.from(r)); if (salvar) await this.conferirAviso(i, r); }
  async conferirAviso(i, r) { await this.#assentar(); if (!igual(await this.lerAviso(i), r)) throw new Error('aviso: o teclado não confirmou'); }
  tocarAviso(i) { return this.gravar(PATCH, [11, i]); }

  // ---- teclas: 128 lugares; cada um [tipo, x, y, z] ----
  async #pagina(perfil, sub, fn, i) {
    const y = this.sub === 'yc500', r = await this.pedir(fn ? FN : LER[this.sub].mapa, y ? [fn ? perfil : this.mapaDe(perfil, sub), i] : fn ? [this.fnSistema, this.fnPerfil ?? perfil, 0xff, i] : [perfil, 0xff, i, sub], { eco: false });
    return Array.from({ length: 16 }, (_, k) => [...r.slice(k * 4, k * 4 + 4)]);
  }
  async mapa(perfil, { sub = 0, fn = false } = {}) { if (fn && this.paws) return this.mapaFn(perfil, this.fnTela); const l = []; for (let i = 0; i < PAGINAS; i++) l.push(...await this.#pagina(perfil, sub, fn, i)); return l; }
  // FUN60 comum (2299), até o firmware 302 (saiu mais novo? conferir: docs/firmwares-qmk.md): a Fn do Mac vai parar em cima dos macros 5 e 6 e não fica salva. Defeito do firmware oficial, visto no simulador
  get fnEstraga() { return this.info?.id === 2299 && this.revisao <= 0x302 && this.fnSistema === 1; }
  async gravarTecla(perfil, lugar, v, { sub = 0, fn = false } = {}) {
    if (fn && this.paws) return this.gravarTeclaFn(perfil, lugar, v);
    if (fn && this.fnEstraga) throw new Error('neste modelo, gravar a camada Fn do Mac apagaria macros');
    const y = this.sub === 'yc500', G = POR[this.sub], certo = (x) => igual(x, v), ler = async () => (await this.#pagina(perfil, sub, fn, lugar >> 4))[lugar & 15];
    if (!(y && this.emLote)) {
      await this.gravar(fn ? G.fn : G.tecla, y ? [fn ? perfil : this.mapaDe(perfil, sub), lugar] : fn ? [this.fnSistema, this.fnPerfil ?? perfil, lugar] : [perfil, lugar, 0, 0, 1, sub], v);
      try { return await this.conferir('tecla', ler, certo); } catch (e) { if (!y || this.quatro) throw e; }
    }
    // alguns yc500 não têm a gravação de uma tecla só: vai a camada inteira
    const m = await this.mapa(perfil, { fn }); m[lugar] = v; const b = Uint8Array.from(m.flat());
    for (let i = 0; i < 9; i++) await this.gravar(fn ? G.loteFn : G.lote, [perfil, 0xf8, 1, i], b.slice(i * 56, i * 56 + 56));
    const r = await this.conferir('tecla', ler, certo); this.emLote = true; return r;
  }

  // ---- macros ----
  // gen2: a maioria dos firmwares magnéticos grava o macro n em n x 256, mas lê [n, página] em n x 512: devolve outro macro (visto em 58 firmwares oficiais, 24/12/2026).
  // A página (64 bytes) conta a partir do macro 0, então [0, 4n + página] acha o macro certo tanto neles quanto nos que já vieram consertados.
  // Se o firmware só olhar a página de 0 a 3, a página 4 repete a 0 e não é o macro 1: aí vale o pedido comum. Os não magnéticos gravam e leem em n x 512: pedido comum
  async #macroCorrido() {
    if (this.sub !== 'gen2') return false;
    if (this.corrido != null) return this.corrido;
    if (!this.magnetico) return (this.corrido = false);
    const p = async (...a) => this.pedir(MACRO, a, { eco: false }), zero = await p(0, 0), um = await p(1, 0), quatro = await p(0, 4);
    if (igual(quatro, zero) && igual(quatro, um)) return true; // tudo igual (vazio): ainda não dá para saber
    return (this.corrido = !igual(quatro, zero) || igual(quatro, um));
  }
  async macro(n, corrido, curto = false) { // curto: macro vazio já se vê na primeira página
    const c = corrido ?? await this.#macroCorrido(), b = [];
    for (let i = 0; i < 4 && !(curto && i && ((!b[2] && !b[3]) || b.slice(0, 8).every((x) => x === 255))); i++) b.push(...await this.pedir(MACRO, c ? [0, n * 4 + i] : [n, i], { eco: false }));
    return b;
  }
  async lerMacro(n) { const m = lerMacro(await this.macro(n, undefined, true)), l = this.lidos ?? this.parte; if (l) l[n] = m; return JSON.parse(JSON.stringify(m)); }
  // todos, uma vez só: para a tela Caracteres achar os vazios e os que escrevem um caractere
  async lerMacros() {
    if (this.lidos) return this.lidos;
    return this.lendoMacros ??= (async () => { // uma leitura só, mesmo que duas telas peçam. O que for gravado no meio não é pisado
      const l = this.parte = [];
      try { for (let i = 0; i < MACROS; i++) if (!l[i]) { const m = lerMacro(await this.macro(i, undefined, true)); l[i] ??= m; } return this.lidos = l; } finally { this.parte = this.lendoMacros = null; }
    })();
  }
  async gravarMacro(n, m) {
    const l = this.lidos ?? this.parte; if (l) l[n] = m ? JSON.parse(JSON.stringify(m)) : { vezes: 1, acoes: [] };
    const b = m ? montarMacro(m) : new Uint8Array(MACRO_BYTES); let fim = b.length; while (fim > 1 && !b[fim - 1]) fim--;
    fim = Math.min(b.length, fim + 4); // os quatro zeros do fim vão junto: o firmware só garante dois, e o resto do macro anterior continuaria
    const pags = Math.ceil(fim / 56);
    for (let i = 0; i < pags; i++) await this.gravar(POR[this.sub].macro, [n, i, 56, i === pags - 1 ? 1 : 0], b.slice(i * 56, i * 56 + 56));
    const certo = (r) => igual(r.slice(0, fim), [...b.slice(0, fim)]), c = await this.#macroCorrido();
    try { await this.conferir('macro', () => this.macro(n, c), certo); } catch (e) { // o outro jeito de ler mostra o que gravamos? Então é o deste firmware
      if (this.sub !== 'gen2' || !certo(await this.macro(n, !c))) throw e;
      this.corrido = !c;
    }
  }

  // ---- ajustes gerais ----
  async debounce() { return (await this.pedir(LER[this.sub].debounce))[this.sub === 'yc500' ? 2 : 1]; }
  async mudarDebounce(n) { await this.gravar(POR[this.sub].debounce, this.sub === 'yc500' ? [0, n] : [n]); return this.conferir('debounce', () => this.debounce(), (v) => v === n); }
  // segundos: repouso Bluetooth, repouso 2.4G, sono profundo Bluetooth, sono profundo 2.4G
  // gen2: vai com MARCA nos tempos; sem ela, os quatro em zero voltariam iguais ao pedido e pareceriam falta de resposta
  async repouso() { const y = this.sub === 'yc500', r = await this.pedir(LER[this.sub].repouso, [], y ? {} : { dados: new Uint8Array(8).fill(MARCA) }), i = this.sub === 'yc500' ? 1 : 8; return [0, 1, 2, 3].map((k) => r[i + 2 * k] | (r[i + 2 * k + 1] << 8)); }
  async mudarRepouso(l) { await this.gravar(POR[this.sub].repouso, [], Uint8Array.from(l.flatMap((v) => [v & 255, v >> 8]))); return this.conferir('repouso', () => this.repouso(), (v) => igual(v, l)); }
  // null = este teclado não tem
  async autoSistema() { const r = await this.pedir(AUTO, this.sub === 'gen2' ? [MARCA] : []); return r[1] === MARCA ? null : r[1] === 1; }
  async mudarAutoSistema(on) { await this.gravar(POR.auto, [on ? 1 : 0]); return this.conferir('sistema automático', () => this.autoSistema(), (v) => v === on); }
  // yc500: um bit por opção. gen2: um byte por opção, e o teclado diz também qual Fn está em uso (sistema e número)
  async opcoes() {
    const y = this.sub === 'yc500', r = await this.pedir(LER[this.sub].opcoes, y ? [] : [0, 0, MARCA, MARCA, MARCA, MARCA]);
    if (this.sub === 'yc500') return { winLock: !!(r[2] & 1), wasd: !!(r[2] & 8), bits: r[2], fn: r[3], energia: r[4] };
    if (r[1] < 4 && r[2] < 8) { this.fnSistema = r[1]; this.fnPerfil = r[2]; }
    const nao = Object.entries({ semQuerer: 3, estavel: 4, wasd: 5, winLock: 6 }).filter(([, i]) => r[i] === MARCA).map(([n]) => n); // o que este firmware não tem
    return { nao, sistema: r[1], fn: r[2], semQuerer: r[3] === 1, estavel: r[4] > 5 ? 0 : r[4] * 25, wasd: r[5] === 1, winLock: r[6] === 1, altTab: r[7] === 1, altF4: r[8] === 1 };
  }
  // a chave Windows/Mac, sem ocupar o Log
  async sistemaQuieto() { const n = this.trafego.length; try { return (await this.opcoes()).sistema; } catch { return null; } finally { this.trafego.length = Math.min(n, this.trafego.length); } }
  async mudarOpcoes(novo) {
    const o = { ...(await this.opcoes()), ...novo }, G = POR[this.sub].opcoes;
    if (this.sub === 'yc500') await this.gravar(G, [0, ((o.bits & ~9) | (o.winLock ? 1 : 0) | (o.wasd ? 8 : 0)) & 0x7f, o.fn, o.energia]); // o bit 0x80 trava o teclado inteiro: nunca
    else await this.gravar(G, [o.sistema & 3, o.fn & 7, +o.semQuerer, o.estavel / 25, +o.wasd, +o.winLock], [+o.altTab, +o.altF4]);
    return this.conferir('opções', () => this.opcoes(), (v) => Object.keys(novo).every((k) => v[k] === novo[k]));
  }
  async mudarEconomia(on) { const o = await this.opcoes(); await this.gravar(POR.yc500.opcoes, [0, o.bits & 0x7f, o.fn, on ? 1 : 0]); return this.conferir('economia', () => this.opcoes(), (v) => !!v.energia === on); }
  // só gen2: o que o firmware sabe bloquear
  async recursos() { const r = await this.pedir(RECURSOS); return { altTab: r[4] === 1, altF4: r[5] === 1, winLock: r[6] === 1 }; }
  async polling() { return (await this.pedir(LER.gen2.polling))[2]; }
  async mudarPolling(n) { await this.gravar(POR.gen2.polling, [0, n]); return this.conferir('polling', () => this.polling(), (v) => v === n); }
  async padraoFabrica() { this.lidos = null; await this.gravar(POR[this.sub].fabrica); await dorme(5000); }
  // teclado que caiu depois de restaurar: espera voltar e identifica de novo
  async voltar(hid) {
    for (let vez = 0; vez < 20; vez++) {
      try { await this.abrir(); return await this.identificar(); } catch { await this.fechar(); await dorme(500); }
      const c = this.dev.collections[0], d = (await hid.getDevices()).find((x) => x.vendorId === this.dev.vendorId && x.productId === this.dev.productId && x.collections?.some((k) => k.usagePage === c.usagePage && k.usage === c.usage));
      if (d) this.dev = d;
    }
    throw new Error('o teclado não voltou depois de restaurar');
  }

  // ---- magnéticos ----
  async coluna(col) {
    const larga = this.#larga(col), l = [];
    for (let i = 0; i < (larga ? 4 : 2); i++) { const r = await this.pedir(COLUNA, [col, 1, i], { eco: false }); if (larga) for (let k = 0; k < 32; k++) l.push(r[2 * k] | (r[2 * k + 1] << 8)); else l.push(...r); }
    return l;
  }
  async acoesDks(k) { return [...(await this.pedir(COLUNA, [COL.acoes, 0, k], { eco: false })).slice(0, 4)]; }
  // junta os bits de meio passo às colunas do Rapid Trigger, depois de ler tudo
  juntarMeio(col) { if (!this.temMeio || !col[COL.topo]) return; for (const c of [COL.pressionar, COL.soltar]) col[c] = col[c].map((v, k) => (col[COL.topo][k] & MEIO_DE[c] && v ? v - 0.5 : v)); col[COL.topo] = col[COL.topo].map((v) => v & 31); }
  // e separa antes de gravar. Teclado sem a função recebe o passo inteiro de cima
  async #separarMeio(l) {
    const rt = (c) => c in MEIO_DE;
    if (!this.temMeio) return l.map(([c, k, v]) => [c, k, rt(c) ? Math.ceil(v) : v]);
    if (!l.some(([c]) => rt(c) || c === COL.topo)) return l;
    const topo = await this.coluna(COL.topo), novo = new Map(), de = (k) => novo.get(k) ?? topo[k], r = [];
    for (const [c, k, v] of l) {
      if (c === COL.topo) novo.set(k, (de(k) & 0xc0) | v);
      else if (rt(c)) { novo.set(k, v % 1 ? de(k) | MEIO_DE[c] : de(k) & ~MEIO_DE[c]); r.push([c, k, Math.ceil(v)]); } else r.push([c, k, v]);
    }
    return [...[...novo].filter(([k, v]) => v !== topo[k]).map(([k, v]) => [COL.topo, k, v]), ...r];
  }
  emMm(col, v) {
    if (col === COL.topo) return v / 10;
    if (this.sub === 'gen2') return +(v * this.unidade).toFixed(3);
    return Math.max(0, col === COL.morta ? 39 - v : col === COL.inicio ? v + 2 : v + 1) / 10;
  }
  deMm(col, mm) {
    if (col === COL.topo) return Math.round(limite(mm, 0, 2) * 10);
    if (this.temMeio && col in MEIO_DE) return Math.max(0.5, Math.round((mm / this.unidade) * 2) / 2);
    if (this.sub === 'gen2') return Math.round((col === COL.morta ? limite(mm, 0, 3.4) : Math.max(mm, [COL.pressionar, COL.soltar].includes(col) ? Math.min(0.01, this.unidade) : 0.1)) / this.unidade) || (col === COL.morta ? 0 : 1);
    const d = Math.round(mm * 10); return limite(col === COL.morta ? 39 - d : col === COL.inicio ? d - 2 : d - 1, 0, 255);
  }
  // lista de [coluna, lugar, valor]; só o último pacote manda salvar e aplicar. Depois confere cada coluna mexida
  async gravarColunas(l) {
    l = await this.#separarMeio(l.filter(([, k]) => k < LUGARES));
    for (let i = 0; i < l.length; i++) { const [col, k, v] = l[i]; await this.gravar(POR.coluna, [col, 0, k, i === l.length - 1 ? 1 : 0], col === COL.acoes ? v : [v & 255, v >> 8]); }
    for (const col of new Set(l.map((x) => x[0]))) {
      const alvo = new Map(l.filter((x) => x[0] === col).map(([, k, v]) => [k, v]));
      if (col === COL.acoes) for (const [k, v] of alvo) await this.conferir('DKS', () => this.acoesDks(k), (r) => igual(r, v));
      else await this.conferir('acionamento', () => this.coluna(col), (r) => [...alvo].every(([k, v]) => r[k] === v));
    }
  }
  // calibração (gen2), na ordem do site oficial: 2 s com as teclas soltas, depois cada tecla até o fundo. Encerrar salva
  async calibrar() { const G = POR.gen2; await this.gravar(G.minimo, [1]); await dorme(2000); await this.gravar(G.minimo, [0]); await dorme(300); await this.gravar(G.maximo, [1]); await dorme(100); this.calibrando = true; }
  async encerrarCalibracao() { await this.gravar(POR.gen2.maximo, [0]); this.calibrando = false; await dorme(500); }
  async progresso() { return (await this.coluna(COL.calibracao)).map((v) => (v * this.unidade) / 3); } // 1 = chegou ao fundo (3 mm)
  // curso ao vivo: relatório de entrada 5, [1B, curso (2 bytes), lugar], pela interface FFFF/1. Só gen2, só pelo cabo
  get temAoVivo() { return this.sub === 'gen2' && this.magnetico && this.partes.some((d) => d.collections?.some((c) => c.usagePage === 0xffff && c.usage === 1)); }
  async aoVivo(f) {
    await this.pararAoVivo();
    const d = this.partes.find((x) => x.collections?.some((c) => c.usagePage === 0xffff && c.usage === 1));
    if (!d.opened) await d.open();
    const ouvir = (e) => { const b = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength); if (e.reportId === 5 && b[0] === 0x1b) f(b[3], (b[1] | (b[2] << 8)) * this.unidade); };
    d.addEventListener('inputreport', ouvir); this.vivo = { d, ouvir };
    await this.gravar(POR.aoVivo, [1]);
  }
  async pararAoVivo() { const v = this.vivo; if (!v) return; this.vivo = null; v.d.removeEventListener('inputreport', v.ouvir); await this.gravar(POR.aoVivo, [0]); }
}
