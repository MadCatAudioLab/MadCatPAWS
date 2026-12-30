// Luz avançada do firmware modificado (MadCatPAWS) para o MK60.
// Pacote: 05 06 B G R A índice modo (modo 0 grava, 1 lê). Resposta: 05 06 B G R A índice 4D.
// A = 0: não pinta (a sua luz continua). A > 0: pinta, e A é o brilho. Fica salvo no teclado, por perfil.
import { store } from './store.js';
import { run, log, hexToRgb, rgbToHex } from './ui.js';

export const CAPS = 0;
export const FN = [1, 2, 3, 4, 5, 6, 7]; // teclado, mouse/mídia/atalhos, camadas e macros, perfis, perfil ativo, luz, vazias
const ASSINATURA = 0x4d;

async function enviar(label, bytes) {
  const pack = new Uint8Array(64);
  pack.set(bytes);
  const r = await run(label, () => store.kb.deviceBase.sendData(pack));
  if (!r || r[0] !== 5 || r[1] !== 6 || r[6] !== bytes[6] || r[7] !== ASSINATURA) return null;
  return { B: r[2], G: r[3], R: r[4], A: r[5] };
}

// devolve as 8 cores, ou null se o firmware for o original
export async function lerCores() {
  if (!ehMk60()) return null;
  const cores = [];
  for (let i = 0; i < 8; i++) {
    const c = await enviar('luz avançada: ler', [5, 6, 0, 0, 0, 0, i, 1]);
    if (!c) return null;
    cores.push(c);
  }
  return cores;
}

export async function gravarCor(i, { R, G, B, A }) {
  const c = await enviar('luz avançada: gravar', [5, 6, B, G, R, A, i, 0]);
  if (!c || c.R !== R || c.G !== G || c.B !== B || c.A !== A) throw new Error('o teclado não confirmou a cor');
  log(`Luz avançada: cor ${i} = R${R} G${G} B${B}, brilho ${A} (salva no teclado)`);
  return c;
}

// Índice 8: byte B = LEDs com o RGB desligado (1 sul, 2 norte, 3 ambos), byte G = efeito sobre as cores pintadas
// (existe no firmware desde a v5, mas ficou fora da tela: o RGB normal é assunto para depois). Aqui fica sempre 0.
// O Caps e a Fn acendem sempre nos dois LEDs (decisão do Victor, 22/12/2026). O firmware começa em 1, por perfil: lê e só grava se precisar.
const ZONA = 8, AMBOS = 3;
export const ehModelo = () => store.dev?.vendorId === 0x1ca6 && store.dev?.productId === 0x1504;
// Em outros modelos, o 05 06 pode mudar a cor do Caps no firmware oficial: só usa se a pessoa disser que gravou um firmware modificado
const chavePaws = () => `paws-${store.dev?.vendorId}-${store.dev?.productId}`;
export const outroModelo = () => !!store.dev && !ehModelo();
export function marcadoPaws(v) {
  try { if (v !== undefined) v ? localStorage.setItem(chavePaws(), '1') : localStorage.removeItem(chavePaws()); return localStorage.getItem(chavePaws()) === '1'; } catch { return false; }
}
const ehMk60 = () => !!store.kb.deviceBase && (ehModelo() || marcadoPaws());
const lerPalavra = (i) => enviar('luz avançada: ler', [5, 6, 0, 0, 0, 0, i, 1]);
async function gravarPalavra(i, b) {
  const c = await enviar('luz avançada: gravar', [5, 6, ...b, i, 0]);
  if (!c || [c.B, c.G, c.R, c.A].some((v, k) => v !== b[k])) throw new Error('o teclado não confirmou');
}
export async function garantirAmbos() {
  if (!ehMk60()) return;
  try {
    const c = await lerPalavra(ZONA);
    if (!c || (c.B === AMBOS && !c.G) || c.B < 1 || c.B > 3) return; // firmware oficial ou antigo, ou já certo
    await gravarPalavra(ZONA, [AMBOS, 0, 0, 0]);
    log('Luz avançada: Caps nos dois LEDs com o RGB desligado (salvo no teclado, neste perfil)');
  } catch (e) { log('✗ Luz avançada: ' + (e?.message || e)); }
}

// ---- luz do perfil: só no firmware modificado v7 ----
// Índices globais, do perfil p: 9+p = cor principal (A = 0 desliga); 13+p = [piscadas | 0x80 se fica aceso, aceso, apagado, suavidade]
// (x10 ms; 127 piscadas = sem parar; suavidade 0 = 150 ms, 255 = nenhuma); 17+3p.. = teclas, bit linha*15+coluna, bits 90 a 94 = fade ao apagar
// (x100 ms; 0 = 400 ms, 31 = nenhum), bit 95 = também a tecla do perfil.
// 31 (do perfil em uso) = [efeito 1 a 20 nas teclas escolhidas, ou 0 = piscadas; duração x100 ms, 0 = manter; velocidade; bit0 arco-íris, bit1 sentido contrário, bit2 (v15) toca o padrão capturado da indicação; o resto continua guardando a configurada à mão].
// 47 (v15, do perfil em uso) = [1 a indicação toca antes da iluminação, 0 junto; x100 ms até a iluminação entrar quando a indicação fica acesa; velocidade do padrão capturado da indicação / 2; 0].
// Índices do perfil em uso: 32, 36, 40 = mais três cores, cada uma seguida das suas teclas. 29 = testar; 30 = versão (a v5 não responde).
export const SEM_PARAR = 127, MAX_CORES = 4, ORDEM = 47;
let gravado = [];
const bytes = ({ R, G, B }, A) => [B, G, R, A];
function mascara(teclas, bit95, fade = 0) {
  const t = [0, 0, 0];
  for (const x of teclas) t[x >> 5] |= 1 << (x & 31);
  t[2] |= fade << 26;
  if (bit95) t[2] |= 1 << 31;
  return t.map((v) => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24]);
}
const teclasDe = (b) => { const s = new Set(); for (let x = 0; x < 90; x++) if (b[x >> 3] & (1 << (x & 7))) s.add(x); return s; };

// Brilho da indicação: o firmware não tem um campo para ele, então as cores vão mais escuras e, na leitura, o canal mais forte diz quanto
const PURAS = ['#ff0000', '#ff6000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#8000ff', '#ff00ff', '#ffffff'];
export const comBrilho = (hex, bri = 100) => { const c = hexToRgb(hex), f = (x) => Math.round(x * bri / 100); return rgbToHex({ R: f(c.R), G: f(c.G), B: f(c.B) }); };
function separarBrilho(cores) {
  const forte = Math.max(...cores.flatMap((c) => Object.values(hexToRgb(c.cor)))); if (!forte) return 100;
  const bri = Math.max(1, Math.round(forte / 2.55));
  for (const c of cores) { const x = hexToRgb(c.cor), f = (v) => Math.min(255, Math.round(v * 255 / forte)); c.cor = PURAS.find((q) => comBrilho(q, bri) === c.cor) ?? rgbToHex({ R: f(x.R), G: f(x.G), B: f(x.B) }); }
  return bri;
}

export async function lerAviso(p) {
  if (!ehMk60()) return null;
  const w = {}, ler = async (i) => { const c = await lerPalavra(i); if (c) w[i] = [c.B, c.G, c.R, c.A]; return !!c; };
  for (const i of [9 + p, 13 + p, 17 + 3 * p, 18 + 3 * p, 19 + 3 * p]) if (!(await ler(i))) return null;
  const versao = (await lerPalavra(30))?.B ?? 5;
  if (versao < 7) return { versao };
  for (let i = 31; i < 44; i++) await ler(i);
  if (temFuncao(INDICA)) await ler(ORDEM);
  gravado = w;
  const hex = (b) => rgbToHex({ B: b[0], G: b[1], R: b[2] }), junta = (i) => [...w[i], ...w[i + 1], ...w[i + 2]];
  const [m, on, off, f] = w[13 + p], b = junta(17 + 3 * p), cores = [{ cor: hex(w[9 + p]), teclas: teclasDe(b) }];
  for (const i of [32, 36, 40]) { const t = teclasDe(junta(i + 1)); if (w[i][3] && t.size) cores.push({ cor: hex(w[i]), teclas: t }); }
  const [efeito, dur, vel, op] = w[31], n = m & 127, fica = !!(m & 128), parado = !efeito && !n && fica; // "sempre aceso" da v5 = L1 mantido
  const bri = separarBrilho(cores);
  return {
    versao, bri, ligado: w[9 + p][3] > 0, cores, tambem: !!(b[11] & 128), on, off, suave: f === 0 ? 15 : f === 255 ? 0 : f, fade: [4, ...Array.from({ length: 30 }, (_, i) => i + 1), 0][(b[11] >> 2) & 31],
    efeito: parado ? 1 : efeito, manter: parado || (efeito ? !dur : n === SEM_PARAR), n: n && n !== SEM_PARAR ? n : 1, fica: fica && n > 0,
    dur: dur || 20, vel: efeito ? vel : 80, arco: !!(op & 1), contra: !!(op & 2),
    cap: temFuncao(INDICA) && !!(op & 4), antes: !!w[ORDEM]?.[0], espera: w[ORDEM]?.[1] || 20, velCap: (w[ORDEM]?.[2] || 25) * 2,
  };
}
export async function gravarAviso(p, a) {
  // a cor principal sem teclas quer dizer "a tecla do perfil": por isso a primeira cor com teclas ocupa o lugar dela
  const com = a.cores.filter((c) => c.teclas.size), [pri, ...mais] = com.length ? com : [a.cores[0]];
  const cap = temFuncao(INDICA) && !!a.cap, pisca = !a.efeito, n = pisca && a.manter ? SEM_PARAR : a.n;
  const manda = [[9 + p, bytes(hexToRgb(comBrilho(pri.cor, a.bri)), a.ligado ? 255 : 0)], [13 + p, [n | (pisca && a.fica && !a.manter ? 128 : 0), a.on, a.off, a.suave || 255]],
    ...mascara(pri.teclas, a.tambem && pri.teclas.size, a.fade || 31).map((b, i) => [17 + 3 * p + i, b]),
    [31, pisca ? [0, 0, 0, cap ? 4 : 0] : [a.efeito, a.manter ? 0 : a.dur, a.vel, (a.arco ? 1 : 0) | (a.contra ? 2 : 0) | (cap ? 4 : 0)]]];
  for (let k = 0; k < 3; k++) {
    const c = mais[k], i = 32 + 4 * k;
    manda.push([i, c ? bytes(hexToRgb(comBrilho(c.cor, a.bri)), 255) : [0, 0, 0, 0]], ...mascara(c?.teclas ?? []).map((b, j) => [i + 1 + j, b]));
  }
  if (temFuncao(INDICA)) manda.push([ORDEM, [a.antes ? 1 : 0, a.espera || 20, Math.round((a.velCap || 50) / 2), 0]]);
  for (const [i, b] of manda) {
    if (gravado[i]?.every((v, k) => v === b[k])) continue;
    await gravarPalavra(i, b);
    gravado[i] = b;
  }
}
// acende agora a luz do perfil em uso, sem gravar nada
export const testarAviso = () => gravarPalavra(29, [1, 0, 0, 0]);

// ---- teclas de mouse: só no firmware modificado v8 ----
// Índice 44, global: [cursor em contagens por segundo (2 bytes); roda em passos por segundo; 0 constante, 1 pela força, 2 acelerando].
// "DPI" = o mesmo que um mouse com esse DPI andando a 1 polegada por segundo.
// O app só usa o Constante. Os modos 1 e 2 existem no firmware, mas saíram da tela na 0.3.24; a 0.3.23 gravava neles o dobro do DPI.
const MOUSE = 44;
export async function lerMouse() {
  if (!ehMk60()) return null;
  const c = await lerPalavra(MOUSE);
  if (!c) return null;
  const n = c.B | (c.G << 8), antigo = c.A !== 0;
  return { dpi: antigo ? Math.max(50, Math.round(n / 2)) : n, roda: c.R, antigo };
}
export const gravarMouse = ({ dpi, roda }) => gravarPalavra(MOUSE, [dpi & 255, dpi >> 8, roda, 0]);

// ---- atalho OnOff (F307): só no firmware modificado v16 ----
// Índice 48, global: byte B = o que entra no ciclo do atalho: 1 só a inferior (sul), 2 só a superior (norte), 4 as duas. Desligar entra sempre; pelo menos um dos três também.
const CICLO = 48;
export const lerAtalho = () => lerPalavra(CICLO).then((c) => (c && c.B >= 1 && c.B <= 7 ? c.B : null));
export const gravarAtalho = (v) => gravarPalavra(CICLO, [v, 0, 0, 0]);

// ---- sticky keys: só no firmware modificado v9 ----
// Índice 45, do perfil em uso: [tempo em ms (2 bytes, 100 a 5000), contado do aperto; bit de cada modificador, na ordem HID (LCtrl, LShift, LAlt, LWin, RCtrl…); 0].
const STICKY = 45;
// versão do firmware modificado (0 = oficial)
// O byte G do índice 30 diz quais funções o firmware tem (bit 0 tap/hold, 1 sticky keys, 2 mouse, 3 luz). G = 0: MK60, que tem todas as da sua versão.
export const TAPHOLD = 1, STICKYKEYS = 2, MOUSEKEYS = 4, LUZ = 8, MODOSFN = 16, PADRAO = 32, PADRAO_RGB = 64, INDICA = 128, ATALHO = 256, PARES = 512; // PARES: v17, SOCD e RS novos, com a opção do fundo (byte R do índice 30, bit 1). // ATALHO: v16, o que o atalho OnOff faz (vem no byte R do índice 30).  MODOSFN: v11, só onde coube no firmware. PADRAO_RGB: v14, o RGB desligado apaga também o padrão capturado. INDICA: v15, brilho e velocidade no padrão capturado, ordem da luz de indicação e o padrão capturado dela
let funcoes = 0;
export const temFuncao = (f) => (funcoes & f) === f;
let respondeu = false; // o teclado respondeu à pergunta da versão? Sem resposta não dá para dizer que o firmware é o oficial
export const firmwareConferido = () => respondeu;
export async function versaoPaws() {
  respondeu = false;
  const c = ehMk60() ? await lerPalavra(30).then((r) => { respondeu = true; return r; }, () => null) : null;
  funcoes = c?.B ? (c.G || 15) | (c.R << 8) : 0;
  return c?.B || 0;
}
export const STICKY_MS = 800; // padrão do EPKL
export async function lerSticky() {
  if (!ehMk60()) return null;
  const c = await lerPalavra(STICKY);
  return c && { ms: c.B | (c.G << 8), mods: c.R };
}
export const gravarSticky = ({ ms, mods }) => gravarPalavra(STICKY, [ms & 255, ms >> 8, mods, 0]);
