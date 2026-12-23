// Família antiga (v1, interface FFA0). Pacote de 64 bytes: 5C, tamanho, comando, soma, dados. A resposta vem com o comando + 0x80.
// Formatos lidos no SDK público @sparklinkplayjoy/sdk-keyboard 1.0.25 (MIT). FALTA PROVAR em um teclado de verdade.
// `podeEnviar` é a lista fechada do que o app manda. As gravações só passam depois da identificação (`liberado`), e cada uma é conferida lendo de volta.
// Nada de firmware aqui: os comandos de gravação de firmware (8 a 14) e de tela (48, 49) nunca passam.
const ORDEM = 0, IDENTIDADE = 1, LUZ = 24, TECLA = 35, CURSO = 41, POSICOES = 43;
const LER = 0, GRAVAR = 1; // primeiro byte dos dados
const PERGUNTAS = { protocolo: 1, windows: 33, precisao: 37, nome: 38, polling: 80, perfil: 112 }; // ordens que só consultam
const TROCAS = { padraoFabrica: 17, usarWindows: 48, usarMac: 49 };
export const MODO = { geral: 0, tecla: 1, rt: 2 };
export const CAMPO = { modo: 8, curso: 4, pressionar: 20, soltar: 21, mortaPressionar: 22, mortaSoltar: 23 }; // e 0 a 3 = camadas
const FF = [255, 255];

export const soma = (tam, cmd, ultimo) => (53 + 0x5c + tam + cmd + ultimo) & 255;
export function montar(cmd, dados) {
  const p = new Uint8Array(64);
  p.set([0x5c, dados.length, cmd, soma(dados.length, cmd, dados.at(-1)), ...dados]);
  return p;
}
export function podeGravar(p) {
  const cmd = p[2], d = p[4];
  if (cmd === ORDEM) return (d === PERGUNTAS.perfil && p[5] < 4) || (d === TROCAS.padraoFabrica && p[5] === 255) || ([TROCAS.usarWindows, TROCAS.usarMac].includes(d) && p[5] === 1);
  if (d !== GRAVAR) return false;
  if (cmd === TECLA) return p[1] === 5 && p[5] > 0 && [0, 1, 2, 3, ...Object.values(CAMPO)].includes(p[6]); // uma tecla e um campo por vez
  return cmd === LUZ && (p[1] === 43 || p[1] === 44);
}
export function podeEnviar(p) {
  const cmd = p[2], d = p[4];
  if (cmd === IDENTIDADE) return true;
  if (cmd === ORDEM) return Object.values(PERGUNTAS).includes(d) && p[5] === 255; // com outro argumento, 80 e 112 trocariam o ajuste
  return [LUZ, TECLA, CURSO, POSICOES].includes(cmd) && d === LER;
}
// confere cabeçalho, tamanho, comando e soma; devolve só os dados
export function abrirResposta(r, cmd) {
  const n = r[1];
  if (r.length < 5 || r[0] !== 0x5c || n < 1 || n > 60 || r.length < n + 4) throw new Error('resposta fora do formato');
  if (r[2] !== (cmd | 0x80)) throw new Error('o teclado recusou o comando');
  const d = r.slice(4, 4 + n);
  if (r[3] !== soma(n, r[2], d[n - 1])) throw new Error('a soma de verificação não bate');
  return d;
}

const texto = (b) => new TextDecoder().decode(b).replace(/[^\x20-\x7e]/g, '').trim();
const u16 = (d, i) => d[i] | (d[i + 1] << 8);

export class TecladoV1 {
  constructor(dev) { this.dev = dev; this.fila = Promise.resolve(); this.trafego = []; }
  async abrir() { if (!this.dev.opened) await this.dev.open(); }
  async fechar() { try { await this.dev.close(); } catch {} }

  // um comando por vez; espera só a resposta deste comando, os outros avisos passam
  pedir(cmd, dados, ms = 1000) {
    const p = montar(cmd, dados);
    if (!podeEnviar(p) && !(this.liberado && podeGravar(p))) return Promise.reject(new Error('comando bloqueado'));
    const r = this.fila.then(() => new Promise((ok, falha) => {
      const fim = (f, v) => { clearTimeout(t); this.dev.removeEventListener('inputreport', ouvir); f(v); };
      const ouvir = (e) => {
        const b = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
        if (b[0] === 0x5c && (b[2] === (cmd | 0x80) || (b[2] === 255 && b[1] === 2 && b[5] === cmd))) fim(ok, b.slice());
      };
      const t = setTimeout(() => fim(falha, new Error('sem resposta')), ms);
      this.dev.addEventListener('inputreport', ouvir);
      this.dev.sendReport(0, p).catch((e) => fim(falha, e));
    })).then((b) => { this.trafego.push([p, b]); return abrirResposta(b, cmd); });
    this.fila = r.catch(() => {});
    return r;
  }

  async identificar() {
    const d = await this.pedir(IDENTIDADE, [1, 2, 3, 4, ...FF]);
    if (d.length < 36 || d[0] !== 0) throw new Error('identificação incompleta');
    const versao = texto(d.slice(26, 37));
    this.info = { placa: new DataView(d.buffer, d.byteOffset).getUint32(1, true), layout: d[4], gravando: d[7] === 255, serie: texto(d.slice(9, 25)), versao, data: texto(d.slice(43, 54)) };
    this.liberado = !this.info.gravando;
    return this.info;
  }

  async ordem(qual) {
    const d = await this.pedir(ORDEM, [PERGUNTAS[qual], ...FF]);
    if (d[1] !== PERGUNTAS[qual]) throw new Error('resposta de outra pergunta');
    return d;
  }
  async nome() { return texto((await this.ordem('nome')).slice(2, 34)); }
  async protocolo() { const d = await this.ordem('protocolo'); return `${d[3] & 15}.${d[2] >> 4}.${d[2] & 15}`; }
  async perfil() { return (await this.ordem('perfil'))[2]; }
  async polling() { return ['8 kHz', '4 kHz', '2 kHz', '1 kHz', '500 Hz', '250 Hz', '125 Hz'][(await this.ordem('polling'))[2]] ?? null; }
  async sistema() { return ['Mac', 'Windows'][(await this.ordem('windows'))[2]] ?? null; }
  async precisao() { const d = await this.ordem('precisao'); return { passo: d[2] / 1000, min: u16(d, 3) / 1000, max: u16(d, 5) / 1000 }; }

  // [{ tecla, linha, coluna }]: a tecla é endereçada pelo código de fábrica dela, não por linha e coluna
  async posicoes() {
    const out = [];
    for (const l of [0, 2, 4]) {
      const d = await this.pedir(POSICOES, [LER, l, l + 1]);
      for (const ini of [1, 23]) for (let c = 0; c < 21; c++) { const tecla = d[ini + 1 + c]; if (tecla) out.push({ tecla, linha: d[ini], coluna: c }); }
    }
    return out;
  }

  // um campo de várias teclas: Map(tecla -> valor de 16 bits). 14 por pacote; o que não voltar é pedido sozinho
  async campo(teclas, campo) {
    const out = new Map();
    const pede = async (lote) => {
      const d = await this.pedir(TECLA, [LER, ...lote.flatMap((t) => [t, campo, 0, 0])]);
      for (let i = 1; i + 3 < d.length; i += 4) if (d[i + 1] === campo && lote.includes(d[i])) out.set(d[i], u16(d, i + 2));
    };
    for (let i = 0; i < teclas.length; i += 14) await pede(teclas.slice(i, i + 14)).catch(() => {});
    for (const t of teclas) if (!out.has(t)) await pede([t]).catch(() => {});
    return out;
  }

  async cursoGeral() { const d = await this.pedir(CURSO, [LER, ...Array(14).fill(0)]); return { curso: u16(d, 3) / 1000, mortaPressionar: u16(d, 5) / 1000, mortaSoltar: u16(d, 7) / 1000 }; }
  async luz() {
    const d = await this.pedir(LUZ, [LER, ...Array(14).fill(0)]);
    if (d.length < 41) throw new Error('resposta incompleta');
    return { ligada: !!(d[37] & 1), brilho: d[38], modo: d[39], velocidade: d[40], cru: d };
  }

  // ---- gravações ----
  // grava um campo de uma tecla e confere lendo de volta
  async gravar(tecla, campo, valor) {
    await this.pedir(TECLA, [GRAVAR, tecla, campo, valor & 255, valor >> 8]);
    const lido = (await this.campo([tecla], campo)).get(tecla);
    if (lido !== valor) throw new Error('o teclado não confirmou');
    return lido;
  }
  async trocarPerfil(i) {
    await this.pedir(ORDEM, [PERGUNTAS.perfil, i, ...FF]);
    if (await this.perfil() !== i) throw new Error('o teclado não confirmou');
  }
  async trocarSistema(mac) {
    await this.pedir(ORDEM, [mac ? TROCAS.usarMac : TROCAS.usarWindows, 1, ...FF]);
    if (await this.sistema() !== (mac ? 'Mac' : 'Windows')) throw new Error('o teclado não confirmou');
  }
  // parte sempre do que está no teclado: cores, repouso e o resto voltam iguais
  async mudarLuz({ ligada, brilho, modo, velocidade }) {
    const { cru } = await this.luz();
    const [a, b, c] = (await this.protocolo().catch(() => '1.0.0')).split('.').map(Number), comDinamica = a * 1e4 + b * 100 + c >= 10009;
    const d = Array(comDinamica ? 44 : 43).fill(0);
    d[0] = GRAVAR;
    for (let i = 0; i < 7; i++) { const o = 5 + i * 4; d[o] = cru[o]; d[o + 1] = cru[o + 1]; d[o + 2] = cru[o + 2]; d[o + 3] = 255; }
    for (let i = 37; i < d.length; i++) d[i] = cru[i] ?? 0;
    d[37] = (cru[37] & 0x12) | ((ligada ?? !!(cru[37] & 1)) ? 1 : 0);
    if (brilho != null) d[38] = brilho;
    if (modo != null) { d[39] = modo; if (modo > 0 && modo <= 20) d[42] = 0; }
    if (velocidade != null) d[40] = velocidade;
    await this.pedir(LUZ, d);
    const l = await this.luz();
    if ([37, 38, 39, 40].some((i) => (i === 37 ? (l.cru[i] ^ d[i]) & 1 : l.cru[i] !== d[i]))) throw new Error('o teclado não confirmou');
    return l;
  }
  padraoFabrica() { return this.pedir(ORDEM, [TROCAS.padraoFabrica, ...FF], 5000); }
}
