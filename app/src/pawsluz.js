// Luz avançada do firmware modificado (MadCatPAWS) para o MK60.
// Pacote: 05 06 B G R A índice modo (modo 0 grava, 1 lê). Resposta: 05 06 B G R A índice 4D.
// A = 0: não pinta (a sua luz continua). A > 0: pinta, e A é o brilho. Fica salvo no teclado, por perfil.
import { store } from './store.js';
import { run, log } from './ui.js';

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

// Com o RGB desligado, o Caps e a Fn acendem sempre nos dois LEDs (decisão do Victor, 22/12/2026).
// Índice 8, no byte B: 1 sul, 2 norte, 3 ambos. O firmware começa em 1, por perfil: lê e só grava se precisar.
const ZONA = 8, AMBOS = 3;
export async function garantirAmbos() {
  if (store.dev?.vendorId !== 0x1ca6 || store.dev?.productId !== 0x1504 || !store.kb.deviceBase) return;
  try {
    const c = await enviar('luz avançada: ler LED', [5, 6, 0, 0, 0, 0, ZONA, 1]);
    if (!c || (c.B !== 1 && c.B !== 2)) return; // firmware oficial ou antigo, ou já em ambos
    const g = await enviar('luz avançada: gravar LED', [5, 6, AMBOS, 0, 0, 0, ZONA, 0]);
    if (g?.B !== AMBOS) throw new Error('o teclado não confirmou o LED');
    log('Luz avançada: Caps nos dois LEDs com o RGB desligado (salvo no teclado, neste perfil)');
  } catch (e) { log('✗ Luz avançada: ' + (e?.message || e)); }
}
