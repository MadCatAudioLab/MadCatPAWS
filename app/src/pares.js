// SOCD do firmware modificado v17: a opção "as duas valem no fundo", que o SDK não conhece.
// Dados da tecla (16 bytes): os do SOCD de fábrica (par, códigos, atraso, modo) e, no décimo, 0xA6 = no fundo valem as duas.
import { store } from './store.js';
import { run } from './ui.js';
import { temFuncao, PARES } from './pawsluz.js';

const FUNDO = 0xa6, pacote = (b) => { const p = new Uint8Array(64); p.set(b); return p; };
const mandar = (nome, b) => run(nome, () => store.kb.deviceBase.sendData(pacote(b)));

export async function lerFundo({ row, col }) {
  if (!temFuncao(PARES)) return false;
  const r = await mandar('SOCD: ler', [6, 1, row, col]);
  return r?.[4] === 6 && r[14] === FUNDO;
}
export async function gravarSOCD({ fundo, ...d }) {
  const r = await run('setHigherKeySOCD', () => store.kb.setHigherKeySOCD(d));
  if (r instanceof Error) throw r;
  if (!fundo || !temFuncao(PARES)) return; // sem a opção, só o pacote de fábrica
  for (const k of [{ row: d.row, col: d.col }, { row: d.row2, col: d.col2 }]) {
    const x = await mandar('SOCD: ler', [6, 1, k.row, k.col]);
    if (x?.[4] !== 6) throw new Error('o teclado não confirmou');
    await mandar('SOCD: gravar', [6, 2, k.row, k.col, 6, ...x.slice(5, 14), FUNDO]);
    if (!(await lerFundo(k))) throw new Error('o teclado não confirmou');
  }
}
