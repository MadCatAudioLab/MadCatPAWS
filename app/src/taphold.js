// Tap/hold avançado (modo MT) do firmware modificado v10: toque, segurar e toque duplo, com qualquer código.
// Dados da tecla (16 bytes): toque(2) segurar(2) tempo(2) duplo(2) espera(2) opções(1) 0xA5(1) 0(4). Sem o 0xA5, é o MT de fábrica.
// O que o MT de fábrica já faz continua indo pelo SDK, byte a byte como antes (regra do Victor: função nova não quebra a antiga).
import { store } from './store.js';
import { run } from './ui.js';
import { versaoPaws } from './pawsluz.js';
import { lerFundo } from './pares.js';

const LER = [6, 1], GRAVAR = [6, 2]; // 06 01 linha coluna | 06 02 linha coluna modo dados; a resposta repete tudo
const MARCA = 0xa5, OUTRA = 1, u16 = (v) => [v & 255, (v >> 8) & 255];
export const SEGURAR = 120, ESPERA = 100; // ms, padrão escolhido pelo Victor (23/12/2026): contar como segurar; esperar o segundo toque

export const usaV10 = ({ kcs = [], duplo, outra } = {}) => !!(duplo || outra || kcs.some((c) => c >= 0x1000) || (kcs[0] && !kcs[1]));

const pacote = (bytes) => { const p = new Uint8Array(64); p.set(bytes); return p; };
const abre = (r) => (r?.[4] === 3 && r[16] === MARCA ? {
  kcs: [r[5] | (r[6] << 8), r[7] | (r[8] << 8)], time: r[9] | (r[10] << 8), duplo: r[11] | (r[12] << 8), espera: r[13] | (r[14] << 8), outra: !!(r[15] & OUTRA),
} : null);

// no lugar do getHigherKey: o SDK só devolve toque, segurar e tempo
export async function lerAvancada({ row, col }) {
  const r = await run('getHigherKey', () => store.kb.getHigherKey({ row, col }));
  if (r?.mode === 6 && r.data && (await lerFundo({ row, col }))) return { ...r, data: { ...r.data, fundo: true } };
  if (r?.mode !== 3 || !(await versaoPaws())) return r;
  const d = abre(await run('tap/hold: ler', () => store.kb.deviceBase.sendData(pacote([...LER, row, col]))));
  return d ? { ...r, data: d } : r;
}

export async function gravarMT({ row, col, data }) {
  if (!usaV10(data)) return run('setHigherKeyMT', () => store.kb.setHigherKeyMT({ row, col, mode: 'MT', data: { kcs: data.kcs, time: data.time } }));
  if ((await versaoPaws()) < 10) throw new Error('esta combinação precisa do firmware modificado v10');
  const { kcs, time, duplo = 0, espera = ESPERA, outra = false } = data;
  const bytes = [...u16(kcs[0]), ...u16(kcs[1] || 0), ...u16(time), ...u16(duplo), ...u16(espera), outra ? OUTRA : 0, MARCA];
  const r = await run('tap/hold: gravar', () => store.kb.deviceBase.sendData(pacote([...GRAVAR, row, col, 3, ...bytes])));
  // a v10 devolve os dados, mas deixa o modo em 0 na resposta da gravação (recusa = 0xFF): por isso confere lendo de volta
  const igual = (x) => x && bytes.every((b, i) => x[5 + i] === b);
  if (!igual(r) || r[4] === 0xff) throw new Error('o teclado não confirmou');
  const lido = await run('tap/hold: conferir', () => store.kb.deviceBase.sendData(pacote([...LER, row, col])));
  if (!igual(lido) || lido[4] !== 3) throw new Error('o teclado não confirmou');
}
