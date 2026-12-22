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

// Com o RGB desligado, qual LED acende (Caps e Fn). Índice 8, no byte B: 1 sul, 2 norte, 3 ambos.
const ZONA = 8;
export async function lerZona() {
  const c = await enviar('luz avançada: ler LED', [5, 6, 0, 0, 0, 0, ZONA, 1]);
  return c && c.B >= 1 && c.B <= 3 ? c.B : null; // null: firmware modificado antigo, sem esta opção
}
export async function gravarZona(z) {
  const c = await enviar('luz avançada: gravar LED', [5, 6, z, 0, 0, 0, ZONA, 0]);
  if (!c || c.B !== z) throw new Error('o teclado não confirmou o LED');
  log(`Luz avançada: LED com RGB desligado = ${['sul', 'norte', 'ambos'][z - 1]} (salvo no teclado)`);
  return z;
}
