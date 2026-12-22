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
  if (store.dev?.vendorId !== 0x1ca6 || store.dev?.productId !== 0x1504 || !store.kb.deviceBase) return null;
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

// Índice 8: byte B = LEDs com o RGB desligado (1 sul, 2 norte, 3 ambos), byte G = efeito sobre as cores pintadas (v5).
// O Caps e a Fn acendem sempre nos dois LEDs (decisão do Victor, 22/12/2026). O firmware começa em 1, por perfil: lê e só grava se precisar.
const ZONA = 8, AMBOS = 3;
const ehMk60 = () => store.dev?.vendorId === 0x1ca6 && store.dev?.productId === 0x1504 && !!store.kb.deviceBase;
const lerPalavra = (i) => enviar('luz avançada: ler', [5, 6, 0, 0, 0, 0, i, 1]);
async function gravarPalavra(i, b) {
  const c = await enviar('luz avançada: gravar', [5, 6, ...b, i, 0]);
  if (!c || [c.B, c.G, c.R, c.A].some((v, k) => v !== b[k])) throw new Error('o teclado não confirmou');
}
export async function garantirAmbos() {
  if (!ehMk60()) return;
  try {
    const c = await lerPalavra(ZONA);
    if (!c || (c.B !== 1 && c.B !== 2)) return; // firmware oficial ou antigo, ou já em ambos
    await gravarPalavra(ZONA, [AMBOS, c.G, 0, 0]);
    log('Luz avançada: Caps nos dois LEDs com o RGB desligado (salvo no teclado, neste perfil)');
  } catch (e) { log('✗ Luz avançada: ' + (e?.message || e)); }
}

// ---- só no firmware modificado v5 (índices 9 a 29) ----
// efeito sobre as cores pintadas, por perfil: null = firmware sem a função
export async function lerEfeitoNaPintura() {
  if (!ehMk60() || !(await lerPalavra(9))) return null;
  return !!(await lerPalavra(ZONA))?.G;
}
export async function gravarEfeitoNaPintura(on) {
  await gravarPalavra(ZONA, [AMBOS, on ? 1 : 0, 0, 0]);
  log(`Luz avançada: efeito sobre as cores pintadas ${on ? 'ligado' : 'desligado'} (salvo no teclado, neste perfil)`);
}

// Aviso de troca de perfil (vale para o teclado todo, não por perfil). Perfil p: cor em 9+p (A = 0 não acende);
// 13+p = [piscadas | 0x80 se fica aceso, aceso, apagado (x10 ms), 0]; 17+3p.. = teclas, bit linha*15+coluna, bit 95 = também a tecla do perfil.
let gravado = [];
const palavras = (p, a) => {
  const { R, G, B } = hexToRgb(a.cor), t = [0, 0, 0];
  for (const x of a.teclas) t[x >> 5] |= 1 << (x & 31);
  if (a.tambem && a.teclas.size) t[2] |= 1 << 31;
  return [[9 + p, [B, G, R, a.ligado ? 255 : 0]], [13 + p, [a.n | (a.fica ? 128 : 0), a.on, a.off, 0]],
    ...t.map((v, i) => [17 + 3 * p + i, [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24]])];
};
export async function lerAvisos() {
  if (!ehMk60()) return null;
  const w = [];
  for (let i = 9; i < 29; i++) {
    const c = await lerPalavra(i);
    if (!c) return null;
    w[i] = [c.B, c.G, c.R, c.A];
  }
  gravado = w;
  return [0, 1, 2, 3].map((p) => {
    const [B, G, R, A] = w[9 + p], [m, on, off] = w[13 + p], teclas = new Set(), b = w.slice(17 + 3 * p, 20 + 3 * p).flat();
    for (let x = 0; x < 90; x++) if (b[x >> 3] & (1 << (x & 7))) teclas.add(x);
    return { cor: rgbToHex({ R, G, B }), ligado: A > 0, n: m & 127, fica: !!(m & 128), on, off, teclas, tambem: !!(b[11] & 128) };
  });
}
export async function gravarAviso(p, a) {
  for (const [i, b] of palavras(p, a)) {
    if (gravado[i]?.every((v, k) => v === b[k])) continue;
    await gravarPalavra(i, b);
    gravado[i] = b;
  }
}
// acende agora o aviso do perfil em uso, sem gravar nada
export const testarAviso = () => gravarPalavra(29, [1, 0, 0, 0]);
