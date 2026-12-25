// Modo da Fn: momentary, one-shot ou toggle, uma escolha por camada (pedido do Victor, 25/12/2026). Precisa dos modos da Fn no firmware modificado (v11, MODOSFN no índice 30).
// One-shot e toggle vão nos dados do tap/hold: tocar = 0xF11n (uma vez) ou 0xF12n (trava), segurar = nada. Assim a tecla tem um modo só (v12). Momentary é a Fn comum, sem tap/hold.
// O app nunca põe função no segurar por conta própria (Victor, 25/12/2026): toque de Fn com outra coisa no segurar, só montado pela pessoa em Teclas avançadas > MT.
// Só para a tecla que é só Fn. A Fn no segurar de outra tecla (Caps, Enter) é sempre momentary.
import { h, run, log } from './ui.js';
import { store } from './store.js';
import { gravarMT, lerAvancada, ESPERA } from './taphold.js';
import { mtDe, rotulo } from './rotulo.js';

const FN = 0xf100, TEMPO = 200, BASE = { oneshot: 0xf110, toggle: 0xf120 };
export const camadaFn = (c) => (c >= FN + 1 && c <= FN + 3 ? c - FN : 0);
// 'oneshot' ou 'toggle' + camada, se a tecla for uma Fn com modo
export function modoFn(k) {
  const d = mtDe(k)?.data;
  return d && !d.kcs[1] && !d.duplo ? fnNoToque(d.kcs[0]) : null;
}
export function fnNoToque(t) {
  const n = t & 15;
  if (n < 1 || n > 3) return null;
  return t - n === BASE.oneshot ? { modo: 'oneshot', n } : t - n === BASE.toggle ? { modo: 'toggle', n } : null;
}
const base = (k) => store.layers[0]?.[k.row]?.[k.col], id = (k) => `${k.row}-${k.col}`;
// teclas que são só a Fn n, e as que a trazem no segurar
const puras = (keys, n) => keys.filter((k) => (modoFn(k)?.n === n) || (camadaFn(base(k)) === n && !store.advanced?.has(id(k))));
const noSegurar = (keys, n) => keys.filter((k) => !modoFn(k) && mtDe(k)?.data && [mtDe(k).data.kcs[1], mtDe(k).data.duplo].includes(FN + n));
const noToque = (keys, n) => keys.filter((k) => !modoFn(k) && fnNoToque(mtDe(k)?.data?.kcs?.[0] ?? 0)?.n === n);
// tecla que é só Fn, sem modo: momentary
export const soFn = (k) => camadaFn(base(k)) > 0 && !store.advanced?.has(id(k));
// posição reservada na camada: é a "volta para casa" da Fn que trava ou vale uma vez
export const ehVolta = (k, camada) => camada > 0 && fnNoToque(mtDe(k)?.data?.kcs?.[0] ?? 0)?.n === camada;

export async function tirarModo(k) {
  await run('setHigherKeyNONE', () => store.kb.setHigherKeyNONE({ row: k.row, col: k.col, mode: 'NONE', data: { mode: 0 } }));
  const r = await lerAvancada(k); r?.mode ? store.advanced?.set(id(k), r) : store.advanced?.delete(id(k));
  if (r?.mode) throw new Error('o teclado não confirmou');
}
async function porModo(k, n, modo) {
  const grava = async (layer, keycode) => { await run('setKeyCode', () => store.kb.setKeyCode({ layer, row: k.row, col: k.col, keycode })); if (store.layers[layer]) store.layers[layer][k.row][k.col] = keycode; };
  if (base(k) !== FN + n) await grava(0, FN + n);
  for (let l = 1; l < 4; l++) await grava(l, 1); // com outra função ali, a camada poderia ficar presa
  if (modo === 'momentary') { if (modoFn(k)) await tirarModo(k); return; }
  await gravarMT({ row: k.row, col: k.col, data: { kcs: [BASE[modo] + n, 0], time: TEMPO, duplo: 0, espera: ESPERA, outra: false } });
  store.advanced?.set(id(k), await lerAvancada(k));
}

const MODOS = [
  ['momentary', 'Momentary', (n) => `A camada Fn${n} vale enquanto você segura a tecla.`],
  ['oneshot', 'One-shot', (n) => `Aperte a Fn${n}: só a próxima tecla sai da camada Fn${n}, mesmo que você segure. Desiste em 3 segundos ou com outro toque.`],
  ['toggle', 'Toggle on/off', (n) => `Aperte a Fn${n} para ligar a camada e de novo para voltar. Segurar não muda nada.`],
];
export function quadroModoFn({ keys, n, mudou }) {
  const teclas = puras(keys, n), juntas = noSegurar(keys, n), modos = new Set(teclas.map((k) => modoFn(k)?.modo ?? 'momentary')), atual = modos.size === 1 ? [...modos][0] : teclas.length ? '' : juntas.length ? 'momentary' : '';
  const recado = h('p', { class: 'muted small', role: 'status' }), box = h('fieldset', { class: 'modo-fn', disabled: !teclas.length }, h('legend', {}, `Modo da Fn${n}`));
  const escolher = async (modo) => {
    if (box.disabled || modo === atual) return;
    box.disabled = true; recado.className = 'muted small'; recado.textContent = 'Salvando…';
    try { for (const k of teclas) await porModo(k, n, modo); log(`Fn${n}: ${modo}`); } catch (e) { log(`✗ Modo da Fn${n}:`, String(e?.message || e)); alert('O teclado não confirmou o modo da Fn. Veja o log (clique na versão, embaixo do menu) e tente de novo.'); }
    mudou();
  };
  for (const [m, nome, texto] of MODOS) {
    const i = h('input', { type: 'radio', name: 'modo-fn', checked: m === atual, onChange: () => escolher(m) }), l = h('label', { class: 'com-dica' }, i, h('span', {}, nome));
    l.dica = () => ({ titulo: nome, linhas: [['', texto(n)]] }); box.append(l);
  }
  const toques = noToque(keys, n), nomes = (l) => l.map((k) => rotulo(k)).join(' e ');
  if (!teclas.length && toques.length) recado.textContent = `A Fn${n} está no tap/hold de ${nomes(toques)}. Mude em Teclas avançadas.`;
  else if (!teclas.length) recado.textContent = juntas.length ? `A Fn${n} está no segurar de ${juntas.map((k) => rotulo(k)).join(' e ')}: ali ela é sempre momentary.` : `Nenhuma tecla abre a Fn${n}. Ponha uma em Especial.`;
  else if (juntas.length) recado.textContent = `No segurar de ${juntas.map((k) => rotulo(k)).join(' e ')}, a Fn${n} continua momentary.`;
  return h('div', { class: 'modo-fn-caixa' }, box, recado);
}
