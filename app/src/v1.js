// Família antiga (v1, interface FFA0). Pacote de 64 bytes: 5C, tamanho, comando, soma, dados. A resposta vem com o comando + 0x80.
// Formatos lidos no SDK público @sparklinkplayjoy/sdk-keyboard 1.0.25 (MIT). Conferidos rodando o firmware 1.1.1 do WIN 60 HE MAX num simulador; FALTA PROVAR em um teclado de verdade.
// O teclado salva sozinho, cerca de 0,5 s depois da última mudança.
// `podeEnviar` é a lista fechada do que o app manda. As gravações só passam depois da identificação (`liberado`), e cada uma é conferida lendo de volta.
// Nada de firmware aqui: os comandos de gravação de firmware (8 a 14) e de tela (48, 49) nunca passam.
import { modeloV1, temPatchV1 } from './v1modelos.js';
const ORDEM = 0, IDENTIDADE = 1, VIVO = 18, LUZ = 24, MACRO = 32, MACRO_MODO = 33, TECLA = 35, CURSO = 41, COR = 42, POSICOES = 43, PAWS = 60, LEDS = 62; // PAWS só existe no firmware modificado; o original responde com recusa
// funções avançadas: número do modo (4 bits de baixo do campo 8) e comando. O próprio comando liga o modo
export const AV = { DKS: 1, MPT: 2, MT: 3, TGL: 4, END: 5, MACRO: 6, SOCD: 8, RS: 9 };
const CMD_AV = { DKS: 38, MPT: 39, MT: 36, TGL: 37, END: 40, SOCD: 44, RS: 45 };
export const POR_TECLA = 21; // modo de luz com uma cor em cada tecla
export const MACRO_ACOES = 84; // por tecla
// Combine desta família: 0x6000 | modificadores << 8 | tecla (Ctrl 1, Shift 2, Alt 4, Win 8), lido no firmware
export const combineV1 = (mods, tecla) => 0x6000 | (mods << 8) | tecla;
export const ehCombineV1 = (c) => c >> 12 === 6;
const LER = 0, GRAVAR = 1; // primeiro byte dos dados
const PERGUNTAS = { protocolo: 1, windows: 33, precisao: 37, nome: 38, polling: 80, perfil: 112, travaWin: 32, switches: 118 };
const QUANTO_DE_COR = 68, NOME_PERFIL = 70; // protocolo 1.0.9 (firmware 1.1.4): % de vermelho, verde e azul; nome de cada perfil, guardado no teclado (até 49 bytes) // ordens que só consultam
const TROCAS = { iniciarCalibracao: 12, encerrarCalibracao: 13, padraoFabrica: 17, usarWindows: 48, usarMac: 49 };
export const MODO = { geral: 0, tecla: 1, rt: 2, rtNormal: 3 }; // rt = Rapid Trigger contínuo. rtNormal só existe no patch a partir da v8; para o firmware original, 3 é uma tecla com curso próprio, sem RT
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
  if (cmd === ORDEM && d === QUANTO_DE_COR) return p[1] === 4 && p[5] <= 100 && p[6] <= 100 && p[7] <= 100;
  if (cmd === ORDEM && d === NOME_PERFIL) return p[5] === 1 && p[6] < 4 && p[7] > 0 && p[7] < 50;
  if (cmd === ORDEM) return (d === PERGUNTAS.perfil && p[5] < 4) || (d === PERGUNTAS.travaWin && p[5] === 1) || (d === PERGUNTAS.polling && p[5] < 7) || ([TROCAS.padraoFabrica, TROCAS.iniciarCalibracao, TROCAS.encerrarCalibracao].includes(d) && p[5] === 255) || ([TROCAS.usarWindows, TROCAS.usarMac].includes(d) && [1, 255].includes(p[5]));
  if (cmd === PAWS) return d === 1 || d === 3;
  if (d !== GRAVAR) return false;
  if (cmd === TECLA) return p[1] === 5 && p[5] > 0 && ([0, 1, 2, 3, 7, ...Object.values(CAMPO)].includes(p[6]) || (p[6] === 25 && p[7] < 16 && !p[8])); // uma tecla e um campo por vez
  return (cmd === LUZ && (p[1] === 43 || p[1] === 44)) || [MACRO, MACRO_MODO, CURSO, COR, ...Object.values(CMD_AV)].includes(cmd);
}
export function podeEnviar(p) {
  const cmd = p[2], d = p[4];
  if (cmd === IDENTIDADE) return true;
  if (cmd === ORDEM && d === QUANTO_DE_COR) return p[5] === 255 && p[6] === 255 && p[7] === 255; // acima de 100 ele só responde
  if (cmd === ORDEM && d === NOME_PERFIL) return p[5] === 0 && p[6] < 4;
  if (cmd === ORDEM) return Object.values(PERGUNTAS).includes(d) && p[5] === 255; // com outro argumento, 80 e 112 trocariam o ajuste
  if (cmd === PAWS) return d === 0 || d === 2;
  if (cmd === LEDS) return d < 61; // só lê
  return (cmd === VIVO && [2, 3, 6].includes(d)) || ([LUZ, TECLA, CURSO, POSICOES, MACRO, MACRO_MODO, COR, ...Object.values(CMD_AV)].includes(cmd) && d === LER);
}
// confere cabeçalho, tamanho, comando e soma; devolve só os dados
export function abrirResposta(r, cmd, max = 60) {
  const n = r[1];
  if (r.length < 5 || r[0] !== 0x5c || n < 1 || n > max || r.length < n + 4) throw new Error('resposta fora do formato');
  if (r[2] !== (cmd | 0x80)) throw new Error('o teclado recusou o comando');
  const d = r.slice(4, 4 + n);
  if (r[3] !== soma(n, r[2], d[n - 1])) throw new Error('a soma de verificação não bate');
  return d;
}

const texto = (b) => new TextDecoder().decode(b).replace(/[^\x20-\x7e]/g, '').trim();
const u16 = (d, i) => d[i] | (d[i + 1] << 8), par = (v) => [v & 255, (v >> 8) & 255];
const dorme = (ms) => new Promise((ok) => setTimeout(ok, ms));

export class TecladoV1 {
  constructor(dev) { this.dev = dev; this.fila = Promise.resolve(); this.trafego = []; }
  // teclado que reiniciou (polling, padrão de fábrica): espera voltar e identifica de novo
  async voltar(hid) {
    const { vendorId, productId, collections } = this.dev, pagina = collections[0].usagePage;
    await this.fechar();
    for (let vez = 0; vez < 25; vez++) {
      await dorme(400);
      const d = (await hid.getDevices()).find((x) => x.vendorId === vendorId && x.productId === productId && x.collections?.some((c) => c.usagePage === pagina && c.usage === 1));
      if (!d) continue;
      this.dev = d; this.fila = Promise.resolve();
      try { await this.abrir(); await this.identificar(); return true; } catch { await this.fechar(); }
    }
    throw new Error('o teclado não voltou depois de reiniciar');
  }
  async abrir() { if (!this.dev.opened) await this.dev.open(); }
  async fechar() { try { await this.dev.close(); } catch {} }

  // um comando por vez; espera só a resposta deste comando, os outros avisos passam
  pedir(cmd, dados, ms = 1000, { longa = false, quieta = longa } = {}) { // quieta: leitura contínua, fora da cópia do tráfego
    const p = montar(cmd, dados);
    if (!podeEnviar(p) && !(this.liberado && podeGravar(p))) return Promise.reject(new Error('comando bloqueado'));
    if (!podeEnviar(p)) this.mudou = Date.now();
    let longo = null, tem = 0;
    const r = this.fila.then(() => new Promise((ok, falha) => {
      const fim = (f, v) => { clearTimeout(t); this.dev.removeEventListener('inputreport', ouvir); f(v); };
      const ouvir = (e) => {
        const b = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
        if (longo) { longo.set(b.subarray(0, longo.length - tem), tem); tem += b.length; if (tem >= longo.length) fim(ok, longo); return; } // continuação: vem sem cabeçalho
        if (longa && b[0] === 0x5c && b[2] === (cmd | 0x80) && b[1] + 4 > b.length) { longo = new Uint8Array(b[1] + 4); longo.set(b); tem = b.length; return; }
        if (b[0] === 0x5c && (b[2] === (cmd | 0x80) || (b[2] === 255 && b[1] === 2 && b[5] === cmd))) fim(ok, b.slice());
      };
      const t = setTimeout(() => fim(falha, new Error('sem resposta')), ms);
      this.dev.addEventListener('inputreport', ouvir);
      this.dev.sendReport(0, p).catch((e) => fim(falha, e));
    })).then((b) => { if (!quieta) { this.trafego.push([p, b]); if (this.trafego.length > 400) this.trafego.shift(); } return abrirResposta(b, cmd, longa ? 252 : 60); });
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

  async ordem(qual, quieta = false) {
    const d = await this.pedir(ORDEM, [PERGUNTAS[qual], ...FF], 1000, { quieta });
    if (d[1] !== PERGUNTAS[qual]) throw new Error('resposta de outra pergunta');
    return d;
  }
  async nome() { return texto((await this.ordem('nome')).slice(2, 34)); }
  async protocolo() { const d = await this.ordem('protocolo'), v = [d[3] & 15, d[2] >> 4, d[2] & 15]; this.versao = v[0] * 1e4 + v[1] * 100 + v[2]; return v.join('.'); }
  async desde(v) { if (this.versao == null) await this.protocolo().catch(() => { this.versao = 0; }); return this.versao >= v; }
  async perfil(quieta) { return (await this.ordem('perfil', quieta))[2]; }
  async polling() { return ['8 kHz', '4 kHz', '2 kHz', '1 kHz', '500 Hz', '250 Hz', '125 Hz'][(await this.ordem('polling'))[2]] ?? null; }
  async sistema() { return ['Mac', 'Windows'][(await this.ordem('windows'))[2]] ?? null; }
  async precisao() { const d = await this.ordem('precisao'); return { passo: d[2] / 1000, min: u16(d, 3) / 1000, max: u16(d, 5) / 1000 }; }

  // números dos switches que o teclado aceita, na ordem em que ele os guarda
  async switchesAceitos() { const d = await this.ordem('switches'), l = []; for (let i = 2; i + 1 < d.length && l.length < 8; i += 2) { const n = (d[i] << 8) | d[i + 1]; if (!n || n === 65535) break; l.push(n); } return l; } // aqui o byte alto vem primeiro
  async gravarSwitch(tecla, i, quantos) { if (!(i >= 0 && i < quantos)) throw new Error('switch fora da lista do teclado'); const v = await this.gravar(tecla, 25, i); if (v !== i) throw new Error('o teclado não confirmou'); return v; }

  // [{ tecla, linha, coluna }]: a tecla é endereçada pelo código de fábrica dela, não por linha e coluna
  async posicoes() {
    const out = [];
    for (const l of [0, 2, 4]) {
      let d; try { d = await this.pedir(POSICOES, [LER, l, l + 1]); } catch (e) { this.semLinhas = true; if (l === 4 && !out.length) throw e; continue; } // uma parte sem resposta não esconde as outras
      for (const ini of [1, 23]) for (let c = 0; c < 21; c++) { const tecla = d[ini + 1 + c]; if (tecla) out.push({ tecla, linha: d[ini], coluna: c }); }
    }
    return out;
  }

  // um campo de várias teclas: Map(tecla -> valor de 16 bits). 14 por pacote; o que não voltar é pedido sozinho.
  // Teclado calado neste campo: desiste depois de um lote e duas teclas sem resposta. Tecla por tecla, com 1 s de espera, a tela ficava minutos em "Lendo…"
  async campo(teclas, campo) {
    const out = new Map(); let calado = 0;
    const pede = async (lote, ms) => {
      const d = await this.pedir(TECLA, [LER, ...lote.flatMap((t) => [t, campo, 0, 0])], ms);
      calado = 0;
      for (let i = 1; i + 3 < d.length; i += 4) if (d[i + 1] === campo && lote.includes(d[i])) out.set(d[i], u16(d, i + 2));
    };
    const falha = (e) => { if (e?.message === 'sem resposta') calado++; };
    for (let i = 0; i < teclas.length && !calado; i += 14) await pede(teclas.slice(i, i + 14)).catch(falha);
    calado = 0;
    for (const t of teclas) if (!out.has(t) && calado < 2) await pede([t], 400).catch(falha);
    return out;
  }

  async cursoGeral() { const d = await this.pedir(CURSO, [LER, ...Array(14).fill(0)]); return { curso: u16(d, 3) / 1000, mortaPressionar: u16(d, 5) / 1000, mortaSoltar: u16(d, 7) / 1000 }; }
  async luz() {
    const d = await this.pedir(LUZ, [LER, ...Array(14).fill(0)]);
    if (d.length < 41) throw new Error('resposta incompleta');
    return { ligada: !!(d[37] & 1), brilho: d[38], modo: d[39], velocidade: d[40], repouso: d[41], sentido: !!(d[37] & 2), fixa: d[42], dinamica: d.length > 44 ? (d[43] < 8 ? d[43] : 0) : null, cores: Array.from({ length: 7 }, (_, i) => ({ B: d[5 + i * 4], G: d[6 + i * 4], R: d[7 + i * 4] })), cru: d };
  }

  // ---- firmware modificado MadCatPAWS (WIN 60 e WIN 68 HE MAX). Dados: [0 lê | 1 grava, índice, 4 bytes] ou [2 lê | 3 grava, posição, tempo e opções, toque duplo] ----
  async verPaws() {
    this.paws = null;
    if (!temPatchV1(this)) return null;
    try { const d = await this.pedir(PAWS, [0, 0x40, 0, 0, 0, 0]); if (d[6] === 0x4d) this.paws = { versao: d[2], funcoes: d[3] | (d[4] << 8) }; } catch {}
    return this.paws;
  }
  // reconhece o nosso firmware e serve ao relato: pergunta a versão, sem ligar nada (no firmware de fábrica é o único comando nosso). null = sem resposta
  async versaoPatch() {
    if (!temPatchV1(this)) return null;
    for (let vez = 0; vez < 2; vez++) try { const d = await this.pedir(PAWS, [0, 0x40, 0, 0, 0, 0]); return d[6] === 0x4d ? d[2] : 0; } catch (e) { if (!/sem resposta/.test(e?.message)) return null; } // uma resposta perdida não pode esconder as funções
    return null;
  }
  async pawsPedir(op, i, b = [0, 0, 0, 0]) { const d = await this.pedir(PAWS, [op, i, ...b]); if (d[0] !== op || d[1] !== i || d[6] !== 0x4d) throw new Error('o teclado recusou o comando'); return [...d.slice(2, 6)]; }
  ajuste(i) { return this.pawsPedir(0, i); }
  async mudarAjuste(i, b) { await this.pawsPedir(1, i, b); const v = await this.ajuste(i); if (v.some((x, k) => x !== b[k])) throw new Error('o teclado não confirmou'); return v; }
  // trava da tecla Windows: qualquer argumento diferente de FF inverte
  async travaWin() { return !!(await this.ordem('travaWin'))[2]; }
  async soltarTravaWin() { await this.pedir(ORDEM, [PERGUNTAS.travaWin, 1, ...FF]).catch(() => {}); if (await this.travaWin()) throw new Error('a trava da tecla Windows continua ligada'); }
  testarLuz() { return this.pawsPedir(0, 0x41); }
  posicao(tecla) { const p = this.lugares.find((x) => x.tecla === tecla); return p.linha * 21 + p.coluna; }

  // ---- gravações ----
  // grava um campo de uma tecla e confere lendo de volta
  async gravar(tecla, campo, valor) {
    await this.pedir(TECLA, [GRAVAR, tecla, campo, valor & 255, valor >> 8]);
    const lido = (await this.campo([tecla], campo)).get(tecla);
    if (lido !== valor) throw new Error('o teclado não confirmou');
    return lido;
  }
  async trocarPerfil(i) {
    // o teclado salva 0,5 s depois da última mudança; trocar de perfil antes disso a jogaria fora
    const falta = (this.mudou ?? 0) + 700 - Date.now(); if (falta > 0) await new Promise((r) => setTimeout(r, falta));
    await this.pedir(ORDEM, [PERGUNTAS.perfil, i, ...FF]);
    if (await this.perfil() !== i) throw new Error('o teclado não confirmou');
  }
  async trocarSistema(mac) {
    for (const arg of [FF, [1, ...FF]]) { // primeiro como o hub oficial manda (visto em 24/12/2026); depois a forma do SDK
      await this.pedir(ORDEM, [mac ? TROCAS.usarMac : TROCAS.usarWindows, ...arg]).catch(() => {});
      if (await this.sistema() === (mac ? 'Mac' : 'Windows')) return;
    }
    throw new Error('o teclado não confirmou');
  }
  // parte sempre do que está no teclado: cores, repouso e o resto voltam iguais
  async mudarLuz({ ligada, brilho, modo, velocidade, cores, fixa, sentido, repouso, dinamica }) { // dinamica (1.1.4): 0 = as cores do efeito; 1 a 7 = só essa das sete guardadas
    const { cru } = await this.luz();
    const comDinamica = await this.desde(10009);
    const d = Array(comDinamica ? 44 : 43).fill(0);
    d[0] = GRAVAR;
    for (let i = 0; i < 7; i++) { const o = 5 + i * 4; d[o] = cru[o]; d[o + 1] = cru[o + 1]; d[o + 2] = cru[o + 2]; d[o + 3] = 255; }
    cores?.forEach(({ R, G, B }, i) => { d.splice(5 + i * 4, 3, B, G, R); });
    for (let i = 37; i < d.length; i++) d[i] = cru[i] ?? 0;
    d[37] = (cru[37] & 0x10) | ((sentido ?? !!(cru[37] & 2)) ? 2 : 0) | ((ligada ?? !!(cru[37] & 1)) ? 1 : 0);
    if (brilho != null) d[38] = brilho;
    if (modo != null) { d[39] = modo; if (modo > 0 && modo <= 20) d[42] = 0; }
    if (velocidade != null) d[40] = velocidade;
    if (repouso != null) d[41] = repouso;
    if (fixa != null) d[42] = fixa;
    if (dinamica != null && comDinamica) d[43] = dinamica;
    await this.pedir(LUZ, d);
    const l = await this.luz();
    if (comDinamica && l.dinamica != null && l.dinamica !== (d[43] & 7)) throw new Error('o teclado não confirmou');
    if ([37, 38, 39, 40].some((i) => (i === 37 ? (l.cru[i] ^ d[i]) & 1 : l.cru[i] !== d[i]))) throw new Error('o teclado não confirmou');
    return l;
  }
  // ---- novidades da 1.1.4 ----
  async quantoDeCor(novo) { // [R, G, B] em %
    if (!await this.desde(10009)) return null;
    if (novo) await this.pedir(ORDEM, [QUANTO_DE_COR, ...novo]);
    const d = await this.pedir(ORDEM, [QUANTO_DE_COR, 255, 255, 255]);
    if (d[1] !== QUANTO_DE_COR || d.length < 5) throw new Error('resposta de outra pergunta');
    const v = [...d.slice(2, 5)];
    if (novo && v.some((x, i) => x !== novo[i])) throw new Error('o teclado não confirmou');
    return v;
  }
  async nomePerfil(i, novo) {
    if (!await this.desde(10009)) return null;
    if (novo != null) { let b = new TextEncoder().encode(novo || ' '); while (b.length > 49) b = new TextEncoder().encode(novo = [...novo].slice(0, -1).join('')); await this.pedir(ORDEM, [NOME_PERFIL, 1, i, b.length, ...b]); }
    const d = await this.pedir(ORDEM, [NOME_PERFIL, 0, i, 0]);
    if (d[1] !== NOME_PERFIL || d[3] !== i) throw new Error('resposta de outra pergunta');
    const b = d.slice(5), fim = b.findIndex((x) => !x || x === 255), v = new TextDecoder().decode(fim < 0 ? b : b.slice(0, fim)).replace(/[\x00-\x1f\ufffd]/g, '').trim();
    if (novo != null && v !== novo.trim()) throw new Error('o teclado não confirmou');
    return v;
  }

  // os dois reiniciam o teclado: quem chama usa voltar() depois
  padraoFabrica() { return this.pedir(ORDEM, [TROCAS.padraoFabrica, ...FF], 5000); }
  async trocarPolling(i) { await this.pedir(ORDEM, [PERGUNTAS.polling, i, ...FF]); }

  // aceita só o curso (número) ou { curso, mortaPressionar, mortaSoltar }: o que faltar fica como está
  async mudarCursoGeral(novo) {
    const g = { ...await this.cursoGeral(), ...(typeof novo === 'number' ? { curso: novo } : novo) }, um = (v) => par(Math.round(v * 1000));
    await this.pedir(CURSO, [GRAVAR, 0, 0, ...um(g.curso), ...um(g.mortaPressionar), ...um(g.mortaSoltar), ...Array(6).fill(0)]);
    const lido = await this.cursoGeral();
    if (['curso', 'mortaPressionar', 'mortaSoltar'].some((k) => Math.abs(lido[k] - g[k]) > 0.0005)) throw new Error('o teclado não confirmou');
    return lido;
  }

  // ---- cor de cada tecla (vale no modo POR_TECLA) ----
  async cores(teclas) {
    const out = new Map();
    for (let i = 0; i < teclas.length; i += 14) {
      const lote = teclas.slice(i, i + 14), d = await this.pedir(COR, [LER, ...lote.flatMap((t) => [t, 0, 0, 0])]);
      for (let k = 1; k + 3 < d.length; k += 4) if (lote.includes(d[k])) out.set(d[k], { R: d[k + 1], G: d[k + 2], B: d[k + 3] });
    }
    return out;
  }
  async pintar(teclas, cor) { // cor: uma para todas, ou Map(tecla -> cor)
    const de = (t) => (cor instanceof Map ? cor.get(t) : cor);
    teclas = teclas.filter(de);
    for (let i = 0; i < teclas.length; i += 14) await this.pedir(COR, [GRAVAR, ...teclas.slice(i, i + 14).flatMap((t) => [t, de(t).R, de(t).G, de(t).B])]);
    await this.pedir(COR, [GRAVAR, 254, 254, 254, 254]); // salvar
    const lido = await this.cores(teclas);
    if (teclas.some((t) => ['R', 'G', 'B'].some((c) => lido.get(t)?.[c] !== de(t)[c]))) throw new Error('o teclado não confirmou');
    return lido;
  }

  // ---- o que os LEDs estão mostrando agora (firmware modificado, a partir da v6) ----
  // 61 LEDs em zigue-zague: fileiras 1, 3 e 5 da direita para a esquerda. O valor vem já com o brilho (63 no máximo): aqui ele é desfeito, para a cor não escurecer na tela
  async leds() {
    const cru = []; let brilho = 4;
    const total = modeloV1(this).leds;
    for (let i = 0; i < total; i += 18) { const d = await this.pedir(LEDS, [i, 0], 1000, { quieta: true }); if (d.length !== 58 || d[0] !== i) throw new Error('resposta incompleta'); brilho = Math.min(4, d[2]); cru.push(...d.slice(3, 57)); }
    const x = (v) => (brilho ? Math.min(255, Math.round((v * 255 * 4) / (63 * brilho))) : 0);
    return Array.from({ length: total }, (_, i) => ({ R: x(cru[i * 3]), G: x(cru[i * 3 + 1]), B: x(cru[i * 3 + 2]) }));
  }

  // o quadro inteiro numa resposta só (firmware modificado, a partir da v9): número do quadro, hora em que foi aos LEDs (ms do teclado, 16 bits) e há quantos ms. cores = null: o teclado ainda não tem cópia deste quadro
  async quadro() {
    const total = modeloV1(this).leds, d = await this.pedir(LEDS, [0, 0], 1000, { quieta: true, longa: true });
    if (d.length < 7 + total * 3) throw new Error('resposta incompleta');
    const n = d[0], brilho = Math.min(4, d[2]), hora = d[3] | (d[4] << 8), idade = d[5];
    const x = (v) => (brilho ? Math.min(255, Math.round((v * 255 * 4) / (63 * brilho))) : 0);
    return { n, hora, idade, cores: idade === 255 ? null : Array.from({ length: total }, (_, i) => ({ R: x(d[6 + i * 3]), G: x(d[7 + i * 3]), B: x(d[8 + i * 3]) })) };
  }

  // ---- curso ao vivo e calibração. Tabelas de 6 fileiras por 21 colunas ----
  async tabela(tipo) {
    const out = [];
    for (const parte of tipo === 3 ? [1] : [1, 2]) {
      const d = await this.pedir(VIVO, [tipo, parte, ...FF], 1000, { longa: true });
      if (d.length < 128) throw new Error('resposta incompleta');
      if (tipo === 3) for (let l = 0; l < 6; l++) out.push([...d.slice(2 + l * 21, 23 + l * 21)]);
      else for (let l = 0; l < 3; l++) out.push(Array.from({ length: 21 }, (_, c) => u16(d, 2 + (l * 21 + c) * 2)));
    }
    return out;
  }
  cursos() { return this.tabela(2); } // µm
  estados() { return this.tabela(3); } // 0 = solta
  fundos() { return this.tabela(6); } // o valor de fundo de cada tecla, da calibração
  iniciarCalibracao() { return this.pedir(ORDEM, [TROCAS.iniciarCalibracao, ...FF]); }
  encerrarCalibracao() { return this.pedir(ORDEM, [TROCAS.encerrarCalibracao, ...FF]); }

  // ---- funções avançadas ----
  async lerAvancada(tecla, tipo) {
    if (tipo === 'MACRO') return this.lerMacro(tecla);
    const d = await this.pedir(CMD_AV[tipo], [LER, tecla, 0, 0, 0, 0, 0, 0]), k = (n, o = 2) => Array.from({ length: n }, (_, i) => u16(d, o + i * 2));
    if (tipo === 'MT') {
      const f = { teclas: k(2), tempo: d[6] * 10 };
      if (!this.paws) return f;
      const x = await this.pawsPedir(2, this.posicao(tecla)), espera = (x[1] & 127) * 10;
      return { ...f, duplo: espera ? u16(x, 2) : 0, espera, outra: !!(x[1] >> 7) };
    }
    if (tipo === 'TGL') return { teclas: k(1), tempo: d[4] * 10 };
    if (tipo === 'END') return { teclas: k(1), atraso: await this.desde(10007) ? u16(d, 4) : 0 };
    if (tipo === 'MPT') return { teclas: k(3), pontos: k(3, 8).map((v) => v / 1000) };
    if (tipo === 'DKS') { const f = await this.campo([tecla], 7); return { teclas: k(4), fases: [...d.slice(10, 14)], pontos: [u16(d, 14) / 1000, (f.get(tecla) ?? 0) / 1000] }; }
    if (tipo === 'SOCD' && d[1]) return { par: [d[1], d[2]], teclas: k(2, 3), modo: d[8], atraso: await this.desde(10007) ? u16(d, 9) : 0 };
    if (tipo === 'SOCD') { // com curso próprio ou RT na tecla, o comando volta vazio (medido na 1.1.1): lê os campos. Posição = fileira << 5 | coluna
      const f = await Promise.all([9, 10, 11, 12].map(async (c) => (await this.campo([tecla], c)).get(tecla) ?? 0));
      this.lugares ??= await this.posicoes();
      const de = (b) => this.lugares.find((p) => p.linha === b >> 5 && p.coluna === (b & 31))?.tecla ?? 0;
      return { par: [de(f[0] >> 8), de(f[0] & 255)], teclas: [f[1], f[2]], modo: f[3] & 255, atraso: 0 };
    }
    return { par: [d[1], d[2]] }; // RS
  }
  async gravarAvancada(tecla, tipo, f) {
    const k = (f.teclas ?? []).flatMap(par), um = (v) => par(Math.round(v * 1000)), [a, b] = f.par ?? [];
    if (tipo === 'MACRO') return this.gravarMacro(tecla, f);
    const dados = {
      MT: () => [tecla, ...k, f.tempo / 10], TGL: () => [tecla, ...k, f.tempo / 10], END: () => [tecla, ...k, ...(this.versao >= 10007 ? par(f.atraso) : [])],
      MPT: () => [tecla, ...k, ...f.pontos.flatMap(um)], DKS: () => [tecla, ...k, ...f.fases, ...f.pontos.flatMap(um)],
      SOCD: () => [a, b, ...k, 1, f.modo, ...(this.versao >= 10007 ? par(f.atraso) : [])], RS: () => [a, b, b, a],
    }[tipo];
    await this.desde(0);
    if (tipo === 'MT') {
      f = { ...f, duplo: f.duplo || 0, outra: !!f.outra }; f.espera = f.duplo ? f.espera || 100 : 0;
      if (!this.paws && (f.duplo || f.outra || f.teclas.some((c) => c >> 12 === 15))) throw new Error('este MT precisa do firmware modificado');
    }
    const d = dados();
    await this.pedir(CMD_AV[tipo], [GRAVAR, ...d]);
    if (tipo === 'MT' && this.paws) await this.pawsPedir(3, this.posicao(tecla), [f.tempo / 10, f.espera / 10 | (f.outra ? 128 : 0), ...par(f.duplo)]);
    if (tipo === 'DKS') await this.gravar(tecla, 7, Math.round(f.pontos[1] * 1000)); // o comando só guarda o primeiro ponto (medido na 1.1.1)
    const lido = await this.lerAvancada(tecla, tipo), modos = await this.campo(f.par ?? [tecla], CAMPO.modo);
    const igual = (x, y) => (Array.isArray(x) ? x.every((v, i) => igual(v, y?.[i])) : Math.abs(x - y) < 0.0005);
    if (Object.keys(lido).some((c) => c !== 'atraso' && !igual(lido[c], f[c])) || [...modos.values()].some((m) => (m & 15) !== AV[tipo])) throw new Error('o teclado não confirmou');
  }
  // tira a função, e a da outra tecla quando é um par; o modo de acionamento fica
  async tirarAvancada(tecla, tipo) {
    const teclas = ['SOCD', 'RS'].includes(tipo) ? [...new Set([tecla, ...(await this.lerAvancada(tecla, tipo)).par])] : [tecla];
    const modos = await this.campo(teclas, CAMPO.modo);
    for (const [t, m] of modos) if ((m & 15) === AV[tipo]) await this.gravar(t, CAMPO.modo, m & 0xf0);
    return teclas;
  }

  // ---- macros: um por tecla, com até 84 ações ----
  // As ações vão para uma área de passagem (MACRO) e o MACRO_MODO copia essa área para a tecla. O teclado não devolve as ações de uma
  // tecla depois: só o modo, as repetições e quantas são. Quem quiser mostrar o conteúdo precisa guardar uma cópia.
  async lerMacro(tecla) {
    const d = await this.pedir(MACRO_MODO, [LER, tecla]), n = (await this.campo([tecla], 11)).get(tecla) ?? 0; // o comando devolve 0 no lugar de n (medido na 1.1.1)
    return { n: d[4] || n, modo: d[5], vezes: u16(d, 6), intervalo: d[8] | (d[9] << 8) | (d[10] << 16) };
  }
  async gravarMacro(tecla, { acoes, modo, vezes, intervalo }) {
    if (!acoes.length || acoes.length > MACRO_ACOES) throw new Error(`um macro tem de 1 a ${MACRO_ACOES} ações`);
    const bytes = (l) => l.flatMap((a) => [...par(a.tecla), ...par(a.tempo), 0, a.aperta ? 1 : 8]);
    for (let i = 0; i < acoes.length; i += 9) {
      const lote = acoes.slice(i, i + 9), b = bytes(lote);
      await this.pedir(MACRO, [GRAVAR, i, 1, lote.length, ...b]);
      const d = await this.pedir(MACRO, [LER, i, 1, lote.length]);
      if (d[0] !== 0 || b.some((v, k) => d[4 + k] !== v)) throw new Error('o teclado recusou o macro');
    }
    const atual = (await this.campo([tecla], CAMPO.modo)).get(tecla) ?? 0;
    await this.gravar(tecla, CAMPO.modo, (atual & 0xf0) | AV.MACRO);
    await this.pedir(MACRO_MODO, [GRAVAR, tecla, 0, 1, acoes.length, modo, ...par(vezes), ...par(intervalo), 0]);
    for (let vez = 0; vez < 8; vez++) { // o teclado aplica esta parte um instante depois
      const m = await this.lerMacro(tecla);
      if (m.n === acoes.length && m.modo === modo && m.vezes === vezes) return;
      await dorme(150);
    }
    throw new Error('o teclado não confirmou');
  }
}
