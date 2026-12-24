// VGN FLASH68 (391D:2007 e 391D:2011): o mesmo protocolo do NANO68 (arbiter.js) e as mesmas telas (telafgg.js), com o que é só dele.
// Fonte: o programa oficial (hub.vgnlab.com) com um teclado simulado ligado nele, em 24/12/2026. Só fatos: nenhum código copiado.
// - Quatro perfis no teclado: 04 diz qual vale (primeiro byte) e 0E troca. Cada perfil mora em outro endereço: número do perfil x tamanho do bloco (BLOCO).
// - O programa oficial não pede o mapa de fábrica ao teclado (07): usa o dele. Aqui também: FABRICA, que dá ainda o lugar de cada tecla na memória.
// - Luz: 21 = desligada e, na lateral, 5. Efeitos e switches têm outra lista. Zona morta por tecla. Macros: 16 por perfil, e o terceiro byte da tecla é a repetição.
// Nunca passam: EE (apaga tudo), F2, 10 (não sabemos o que guarda), DE (cor dos LEDs ao vivo) e os comandos 1 e 2, que ele não usa.
import { TecladoArb, deAcao, praAcao } from './arbiter.js';
import { lerMacro, escreverMacro } from './fgg.js';

export const VID_VGN = 0x391d, VGN = new Map([0x2007, 0x2011].map((p) => [p, { nome: 'VGN FLASH68', lateral: true }]));
const BLOCO = { 5: 0x40, 8: 0x800, 0x0a: 0x200, 0x0c: 0x800, 0xa0: 0x400, 0xa2: 0x300, 0xa4: 0x100, 0xa6: 0x80 }, IRMAO = { 6: 5, 9: 8, 0x0b: 0x0a, 0x0d: 0x0c, 0xa1: 0xa0, 0xa3: 0xa2, 0xa5: 0xa4, 0xa7: 0xa6 };
const faixa = (l, de, ate) => Array.from({ length: ate - de + 1 }, (_, i) => [l, de + i, 1]);
const DESENHO_VGN = [
  [...faixa(0, 0, 12), [0, 13, 2], [0, 14, 1]], [[1, 0, 1.5], ...faixa(1, 1, 12), [1, 13, 1.5], [1, 14, 1]], [[2, 0, 1.75], ...faixa(2, 1, 11), [2, 13, 2.25], [2, 14, 1]],
  [[3, 0, 2.25], ...faixa(3, 1, 10), [3, 12, 1.75], [3, 13, 1]], [[4, 0, 1.25], [4, 1, 1.25], [4, 2, 1.25], [4, 6, 6.25], ...faixa(4, 9, 14)]];
// lugar na memória de cada tecla, na ordem do desenho, e a função de fábrica dela (códigos HID; fn = Fn). FN = só o que muda na camada Fn: lugar:3 bytes
const LUGARES = [22, 20, 24, 17, 19, 21, 23, 25, 58, 60, 49, 51, 53, 55, 57, 18, 16, 66, 26, 28, 29, 27, 30, 56, 61, 59, 48, 50, 52, 54, 13, 64, 65, 67, 1, 31, 15, 14, 33, 63, 47, 46, 34, 32, 11, 9, 12, 10, 8, 4, 2, 0, 44, 42, 40, 38, 36, 7, 5, 3, 6, 45, 43, 41, 39, 37, 35];
const FABRICA = '29 1e 1f 20 21 22 23 24 25 26 27 2d 2e 2a 4c 2b 14 1a 8 15 17 1c 18 c 12 13 2f 30 31 4b 39 4 16 7 9 a b d e f 33 34 28 4e e1 1d 1b 6 19 5 11 10 36 37 38 e5 52 e0 e3 e2 2c e6 fn e4 50 51 4f'.split(' ');
const FN = '20:10.0.3a 24:10.0.3b 17:10.0.3c 19:10.0.3d 21:10.0.3e 23:10.0.3f 25:10.0.40 58:10.0.41 60:10.0.42 49:10.0.43 51:10.0.44 53:10.0.45 18:f0.8.0 29:30.b6.0 27:30.cd.0 30:30.b5.0 56:30.e2.0 61:30.ea.0 59:30.e9.0 48:f0.2f.0 50:f0.2e.0 52:f0.35.0 54:10.0.4a 47:f0.3c.0 46:f0.3d.0 32:10.0.4d 8:f0.57.0 2:f0.15.0 0:f0.16.0 44:f0.a0.0 42:f0.1a.0 40:f0.19.0 36:f0.32.0 5:f0.2.0 39:f0.37.0 37:f0.33.0 35:f0.36.0';
export const PADRAO = (() => { // quatro camadas de 128 lugares x 3 bytes. No Mac, Win e Alt trocam de lugar e a Fn abre a camada 3
  const base = (mac) => { const m = Array(0x180).fill(0); LUGARES.forEach((l, k) => { const f = FABRICA[k]; m.splice(l * 3, 3, ...(f === 'fn' ? [0xf0, 0xff, mac ? 3 : 1] : praAcao(parseInt(mac ? { e2: 'e3', e3: 'e2', e6: 'e7' }[f] ?? f : f, 16)))); }); return m; };
  const comFn = (m, mac) => { const r = [...m]; for (const x of FN.split(' ')) { const [l, b] = x.split(':'); if (!mac || +l !== 5) r.splice(l * 3, 3, ...b.split('.').map((y) => parseInt(y, 16))); } return r; };
  return [base(false), comFn(base(false)), base(true), comFn(base(true), true)];
})();

// funções do teclado: código dele -> código das telas (Perfil 1 a 4 e a luz lateral têm outros números no NANO68)
const FUNCOES = { 0x24: 0x7d00, 0x25: 0x7d01, 0x26: 0x7d02, 0x27: 0x7d03, 0x21: 0x7c0e, 0x57: 0x7c0f, 0x15: 0x7c08, 0x16: 0x7c09, 0x19: 0x7c0a, 0x1a: 0x7c0c, 0x1b: 0x7c0d, 0xa0: 0x7c06, 0xa1: 0x7c07, 0x3b: 0x7c10, 0x3e: 0x7c11 }, FUNCAO_DE = Object.fromEntries(Object.entries(FUNCOES).map(([a, b]) => [b, +a]));
const MOUSE = { 1: 0xd1, 2: 0xd2, 4: 0xd3, 8: 0xd4, 16: 0xd5 }, REPETE = [1, 255, 0]; // macro: uma vez, até outro toque, enquanto segura
const daAcao = (e) => { const [a, b, c] = e; return a === 0x70 && b < 16 && REPETE.includes(c) ? 0x7700 + b + 64 * REPETE.indexOf(c) : a === 0x20 && !c && MOUSE[b] ? MOUSE[b] : a === 0x21 && !b && (c === 1 || c === 255) ? (c === 1 ? 0xd9 : 0xda) : a === 0xf0 && !c && FUNCOES[b] ? FUNCOES[b] : a === 0x70 || a === 0x20 || a === 0xf0 && b === 0xa0 ? 0x1000000 | a << 16 | b << 8 | c : deAcao(e); };
const praTeclado = (v) => { const m = Object.keys(MOUSE).find((k) => MOUSE[k] === v); return v >= 0x7700 && v < 0x77c0 && (v & 63) < 16 ? [0x70, v & 63, REPETE[(v - 0x7700) >> 6]] : m ? [0x20, +m, 0] : v === 0xd9 ? [0x21, 0, 1] : v === 0xda ? [0x21, 0, 255] : FUNCAO_DE[v] ? [0xf0, FUNCAO_DE[v], 0] : praAcao(v); };

// número (o do teclado + 1), nome, usa a cor escolhida, tem velocidade
const EFEITOS_VGN = [[0, 'Desligada'], [1, 'Cor por tecla'], [3, 'Cor fixa', 1], ...[['Respiração'], ['Cata-vento', 4], ['Luz corrente', 5], ['Taiji', 6], ['Respiração em espectro', 7], ['Seguindo a corrente', 8], ['Meteoros', 9], ['Radar', 10], ['Onda parada', 11, 0], ['Espectro', 12], ['Micro-ondas', 13], ['Chuva', 14, 0], ['Encontro', 15], ['Estrelas', 16, 0], ['Rotação', 17], ['Só a tecla', 18], ['Cruz ao apertar', 19], ['Ondas ao apertar, uma cor', 20], ['Ondas ao apertar', 21]].map(([n, k = 2, v = 1]) => [k, n, 1, v])];
const LATERAL_VGN = [5, 0, 1, 3, 4, 2]; // ordem das telas: desligada, onda, ciclo, cor fixa, respiração, espectro
const SWITCHES = ['Sky Overlord', 'TTC Flame Yellow', 'TTC Magnetic King', 'TTC Magnetic King RGB', 'TTC Magnetic King 035', 'Magnetic Jade Pro', 'Magnetic Jade Gaming'];
const dois = (v) => [v & 255, v >> 8 & 255], u16 = (b, i) => b[i] | b[i + 1] << 8, dorme = (ms) => new Promise((ok) => setTimeout(ok, ms));

export class TecladoVgn extends TecladoArb {
  marca = 'VGN'; tipo = 'vgn68'; desenho = DESENHO_VGN; nomesCamadas = ['Principal', 'Fn', 'Mac', 'Mac Fn']; perfis = 4; p = 0; de = daAcao; pra = praTeclado; extras = [0x0e]; leituras = [3, 4, ...Object.keys(BLOCO).map(Number)];
  efeitos = EFEITOS_VGN; lateralNomes = ['Desligada', 'Onda', 'Ciclo de cores', 'Cor fixa', 'Respiração', 'Espectro']; tipos = ['SOCD', 'RS', 'MT', 'TGL', 'DKS']; mortaPorTecla = true; mortaMax = 1; dksPontos = [10, 30, 30, 10]; /* décimos de mm; no programa oficial vai de 0,1 a 3,0: com os 3,5 do NANO68 o fundo nunca dispararia */ macroModos = true;
  taxas = [[1, '8K'], [2, '4K'], [3, '2K'], [4, '1K'], [5, '500'], [6, '250'], [7, '125']]; filtros = ['1', '2', '3', '4', '5', '6', '7', '8'];
  fnLista = [0, 0x5221, 0xe003, 0x7d00, 0x7d01, 0x7d02, 0x7d03, 0x7c0e, 0xf002, 0xf004]; luzLista = [0xf02e, 0xf02f, 0xf035, 0xf032, 0xf033, 0xf036, 0xf037, 0xf03c, 0xf03d, 0x7c10, 0x7c11, 0x7c06, 0x7c07, 0x7c08, 0x7c09, 0x7c0a, 0x7c0c, 0x7c0d]; mouseLista = [0xd1, 0xd2, 0xd3, 0xd4, 0xd5, 0xd9, 0xda];
  constructor(dev) { super(dev); this.modelo = VGN.get(dev.productId); this.nome = this.modelo?.nome ?? dev.productName; this.semLuz = false; this.chave = `vgn-luz-${dev.productId}`; }
  // cada perfil tem o seu endereço; 3 (versão), 4 e 0E (perfil) e a calibração não mudam
  pedir(cmd, o = {}) { return super.pedir(cmd, { ...o, end: (o.end ?? 0) + this.p * (BLOCO[IRMAO[cmd] ?? cmd] ?? 0) }); }
  async identificar() {
    if (!this.modelo) throw new Error('modelo fora da lista');
    let b; for (let vez = 0; ; vez++) try { b = await this.pedir(3, { tam: 32 }); break; } catch (e) { if (vez > 1) throw e; }
    if (b.length < 2) throw new Error('resposta desconhecida');
    this.versao = `${b[1].toString(16)}.${b[0].toString(16).padStart(2, '0')}`; this.protocolo = 'FLASH68';
    this.p = await this.perfil(); this.liberado = true; this.info = { modelo: this.nome, versao: this.versao };
  }
  async fechar() { clearInterval(this.ronda); try { if (this.medindo) await this.desligarVivo(); } catch {} this.dev.removeEventListener('inputreport', this.ouvir); try { await this.dev.close(); } catch {} }

  // ---- perfis ----
  async perfil() { const [n] = await this.ler(4, 0, 32); if (!(n < 4)) throw new Error(`perfil desconhecido: ${n}`); return n; }
  async mudarPerfil(n) { if (!(n >= 0 && n < 4)) throw new Error('perfil desconhecido'); await this.pedir(0x0e, { dados: [n], ms: 2000 }); await dorme(100); if ((await this.perfil()) !== n) throw new Error('o teclado não trocou de perfil'); this.p = n; }
  // trocado pela tecla: o teclado não avisa (que saibamos), então o app pergunta de tempos em tempos
  async vigiar() { if (this.medindo || this.vigiando || globalThis.document?.hidden || !this.dev.opened) return; this.vigiando = true; try { const n = await this.perfil(); if (n !== this.p) this.aoMudar?.('perfil', n); } catch {} finally { this.vigiando = false; } }
  async mapa() { this.p = await this.perfil(); clearInterval(this.ronda); this.ronda = setInterval(() => this.vigiar(), 2000); return super.mapa(); }
  padrao = async () => PADRAO; esperado = () => LUGARES.map((l) => this.de(PADRAO[0].slice(l * 3, l * 3 + 3)));

  // ---- curso ----
  limites = async () => { return { min: 0.1, max: Math.min(...this.ordem.map((i) => (this.ficha(i)[0] & 31 ? 3.3 : 3.5))), passo: 0.01, rtMin: 0.01, rtMax: 3.3, rtPasso: 0.01 }; };
  morta = async () => Array.from({ length: 75 }, (_, i) => { const e = this.ficha(i); return { topo: (u16(e, 4) >> 9) / 100, fundo: (u16(e, 6) >> 9) / 100 }; });
  mudarMorta = (l) => this.mudarFichas(l.filter(([i]) => this.pos[i] != null).map(([i, m]) => [i, (e) => { for (const [o, v] of [[4, m.topo], [6, m.fundo]]) [e[o], e[o + 1]] = dois((u16(e, o) & 0x1ff) | Math.max(0, Math.min(100, Math.round(v * 100))) << 9); }]));
  trocas = async () => Array.from({ length: 75 }, (_, i) => (this.pos[i] == null ? null : this.ficha(i)[0] & 31));
  listaTrocas = async () => SWITCHES.map((n, i) => [i, n]);
  mudarTrocas = (l) => this.mudarFichas(l.map(([i, v]) => [i, (e) => { e[0] = (e[0] & 0xe0) | v; }]));

  // ---- ajustes e luz ----
  opcoes = async () => { const v = this.func[6]; return { win: v & 1, alttab: v >> 1 & 1, altf4: v >> 2 & 1, taxa: this.func[4] & 15, filtro: this.func[7] >> 5 }; };
  mudarOpcoes = async (o) => { const taxa = o.taxa !== (this.func[4] & 15); await this.mudarFunc((f) => { f[6] = (f[6] & 0xf8) | o.win | o.alttab << 1 | o.altf4 << 2; f[4] = (f[4] & 0xf0) | o.taxa; f[7] = (f[7] & 31) | o.filtro << 5; }, !taxa); return { ...o }; };
  luzArb = this.luz; luz = async () => { const l = await this.luzArb(); return this.func[8] > 20 ? { ...l, efeito: 0 } : l; };
  async mudarLuz(o) { const l = { ...(await this.luz()), ...o }; await this.mudarFunc((f) => { f[8] = l.efeito ? l.efeito - 1 : 21; f[9] = Math.max(0, Math.min(100, Math.round(l.brilho / 2.1))); f[10] = 4 - Math.max(0, Math.min(4, Math.round((l.veloc - 1) / 63.5))); f[12] = (f[12] & ~1) | (l.cheia ? 1 : 0); f[14] = l.cor.R; f[15] = l.cor.G; f[16] = l.cor.B; }); return this.luz(); }
  lateral = async () => { const f = this.func; return { modo: Math.max(0, LATERAL_VGN.indexOf(f[24])), brilho: f[25], veloc: (4 - Math.min(4, f[26])) * 25, cheia: f[27] & 1, cor: { R: f[29], G: f[30], B: f[31] } }; };
  async mudarLateral(l) { await this.mudarFunc((f) => { f[24] = LATERAL_VGN[l.modo]; f[25] = l.brilho; f[26] = 4 - Math.round(l.veloc / 25); f[27] = l.cheia ? 1 : 0; f[29] = l.cor.R; f[30] = l.cor.G; f[31] = l.cor.B; }); return this.lateral(); }

  // ---- macros: 16 por perfil. Tabela de 32 inícios (0 = vazio), um passo vazio em 40 e os passos a partir de 44 ----
  async macros() {
    const a = await this.ler(0x0c, 0, 0x800);
    return Array.from({ length: 16 }, (_, k) => { const out = []; for (let o = u16(a, k * 2); o >= 0x40 && o + 4 <= 0x800; o += 4) { const [x, y, tp, tecla] = a.slice(o, o + 4); if (tecla) { out.push({ t: tp & 0x40 ? 'aperta' : 'solta', tecla }); if (x | y) out.push({ t: 'espera', ms: Math.min(60000, x | y << 8) }); } if (tp & 0x80) break; } return escreverMacro(out); });
  }
  async mudarMacros(lista) {
    const cab = [...Array(0x40).fill(0), 0, 0, 0x80, 0], corpo = [];
    lista.forEach((m, k) => {
      const ps = []; for (const x of lerMacro(m)) { if (x.t === 'cru' || x.tecla > 255) throw new Error('este macro tem uma ação que este teclado não aceita'); if (x.t === 'espera') { if (ps.length) ps.at(-1)[0] = Math.min(65535, ps.at(-1)[0] + x.ms); } else for (const y of x.t === 'toca' ? ['aperta', 'solta'] : [x.t]) ps.push([x.t === 'toca' ? 10 : 0, y === 'aperta' ? 0x40 : 0, x.tecla]); }
      if (ps.length) [cab[k * 2], cab[k * 2 + 1]] = dois(0x44 + corpo.length);
      ps.forEach(([ms, ap, tecla], j) => corpo.push(...dois(ms), (j === ps.length - 1 ? 0x80 : 0) | ap | (tecla >= 224 ? 1 : 2), tecla));
    });
    if (corpo.length > 0x800 - 0x44) throw new Error('os macros não cabem no teclado');
    await this.gravar(0x0d, 0, [...cab, ...corpo]);
  }
}
