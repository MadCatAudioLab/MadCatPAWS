// FUN60 com o firmware MadCatPAWS: as predefinições do MK60 (presets.js) com os códigos do qmk.top. Só aparecem na lista; nada é carregado sem o clique (Victor, 27/12/2026).
// As posições seguem o que está escrito nas teclas: a Fn3 vai na própria tecla Fn. No Ultra, conexão e bateria continuam no mesmo lugar, agora na Fn2: sem isso, não haveria como trocar para o Bluetooth.
import { h, log } from './ui.js';
import { icon } from './icons.js';
import { PRESETS, ORDEM } from './presets.js';
import { LUGARES } from './v3.js';
import { LAYOUTS, SEM_LETRAS, acharLetras, trocaDe } from './letras.js';
import { FABRICAS } from './v3fun60.js';
import { EM_BRANCO, atalho, codigoFn, ehFn, fnDe } from './v3funcoes.js';
import { lerForm, porV3, tipoV3, tirarV3 } from './v3avancadas.js';
import { lerFns } from './v3paws.js';

const RATO = { 0x4100: [240, 0], 0x4200: [241, 0], 0x4300: [242, 0], 0x4400: [244, 0], 0x4500: [243, 0], 0x4600: [246, 251], 0x4700: [246, 5], 0x4800: [247, 251], 0x4900: [247, 5], 0x4a01: [245, 1], 0x4b01: [245, 255] };
export function deMk60(c, mac = false) {
  if (c <= 1) return [0, 0, 0, 0]; // △
  if (c < 256) return [0, 0, c, 0];
  if (c >= 0xf101 && c <= 0xf103) return codigoFn(c - 0xf100);
  if (c >= 0xf205 && c <= 0xf208) return [8, 0, 4, c - 0xf205];
  if (c === 0xf307) return [10, 9, 0, 0]; // liga e desliga a luz: a 0d 00, do mesmo nome, não faz nada neste firmware
  if (RATO[c]) return [1, 0, ...RATO[c]];
  if (c >> 12 === 1) { const m = c >> 8 & 15; return atalho(mac && m & 1 ? m & ~1 | 8 : m, c & 255); } // no Mac, Command no lugar do Ctrl
  if (c >> 12 === 2) return [3, 0, c & 255, c >> 8 & 15];
  throw new Error(`código sem equivalente: 0x${c.toString(16)}`);
}
// linha e coluna do MK60 -> lugar da tecla (coluna x 6 + fileira). A fileira de baixo muda entre o Pro e o Ultra: acha pelo mapa de fábrica
function lugarDe(id, r, c) {
  if (r < 5) return (r === 4 && c === 13 ? 12 : c) * 6 + r;
  const F = FABRICAS[id][0], u = { 0: 224, 1: 227, 2: 226, 6: 44, 10: 230, 11: 101, 12: 228 }[c];
  return F.findIndex((v) => (c === 13 ? ehFn(v) : v[0] === 0 && v[2] === u));
}
export const CAPS = 3;
const ENTER = 13 * 6 + 3, LUGAR_MT = { 57: CAPS, 40: ENTER };
// tap/hold das predefinições: Caps com Fn1 e Enter com Fn2 no segurar
const MTS = PRESETS.qwerty.mt.filter((x) => !x.modoFn).map(({ data }) => ({ k: LUGAR_MT[data.kcs[0]], camada: data.kcs[1] & 3, form: () => ({ teclas: data.kcs.map((c) => deMk60(c)), tempo: data.time, duplo: [0, 0, 0, 0], outra: data.outra, espera: data.espera }) }));
// os que estão como as predefinições os deixam: Restaurar tira junto
export const mtsDaPredefinicao = (t, d) => MTS.filter(({ k, camada, form }) => { if (tipoV3(d, k) !== 'MT') return false; const f = lerForm(t, d, k); return f.teclas[0].every((x, i) => x === form().teclas[0][i]) && fnDe(f.teclas[1])?.n === camada && !f.duplo?.some(Boolean); }).map((x) => x.k);

export function montarPreset(id, modelo) {
  const p = PRESETS[id], de = (l, mac) => new Map(l.map(([r, c, v]) => [lugarDe(modelo, r, c), deMk60(v, mac)])), [fabrica, fn] = FABRICAS[modelo];
  // sem função = 0a 0b, que este firmware ignora; zeros = △. A tecla que abre a camada fica △ nela
  const cheia = (m, n) => fabrica.map((f, k) => m.get(k) ?? (f.some(Boolean) && !MTS.some((x) => x.k === k && x.camada === n) ? [...EM_BRANCO] : [0, 0, 0, 0]));
  const fica = fn[0].flatMap((v, k) => (v[0] === 14 || (modelo !== 2304 && v[0] === 10 && v[1] === 8) ? [[k, v]] : []));
  const base = de(p.base), ultima = p.mt.find((x) => x.modoFn);
  base.set(lugarDe(modelo, ultima.row, ultima.col), codigoFn(3, 2)); // Fn3 toggle: aqui o modo vai na própria função
  const fn3 = cheia(de(p.fn3), 3);
  return { base, fns: [...[false, true].flatMap((mac) => [cheia(de(p.fn1, mac), 1), cheia(new Map([...fica, ...de(p.fn2, mac)]), 2)]), fn3, fn3.map((x) => [...x])] };
}
async function aplicar(t, d, id) {
  const { base, fns } = montarPreset(id, t.info.id);
  if ([...base.keys()].some((k) => k < 0 || k >= LUGARES)) throw new Error('este teclado tem outra disposição de teclas');
  for (const { k } of MTS) if (tipoV3(d, k)) await tirarV3(t, d, k);
  for (const [k, v] of base) if ([undefined, 'SOCD'].includes(tipoV3(d, k)) && d.base[k].some((x, i) => x !== v[i])) d.base[k] = await t.gravarTecla(d.perfil, k, v); // MT, DKS e TGL: o mapa principal é parte da função
  for (const { k, form } of MTS) await porV3(t, d, [k], 'MT', form());
  await t.gravarCamadas(d.perfil, fns); d.fns = await lerFns(t, d.perfil); d.fn = d.fns[t.fnTela];
  log(`Predefinição "${PRESETS[id].nome}" aplicada.`);
}
// firmware de fábrica: só as letras, na camada principal. O teclado não informa o mapa de fábrica, então a camada Fn não é tocada
async function aplicarCru(t, d, id) {
  const troca = trocaDe(id), fileiras = Array.from({ length: 6 }, (_, f) => d.base.flatMap((v, k) => (k % 6 === f && v[0] === 0 && !v[1] && v[2] && !v[3] ? [{ i: k, code: v[2] }] : [])));
  const onde = acharLetras(fileiras);
  if (!onde) return alert(SEM_LETRAS);
  for (const [k, q] of onde) { const v = [0, 0, troca.get(q), 0]; if ([undefined, 'SOCD'].includes(tipoV3(d, k)) && d.base[k].some((x, i) => x !== v[i])) d.base[k] = await t.gravarTecla(d.perfil, k, v); }
  log(`Predefinição "${LAYOUTS[id].nome}" aplicada, sem as funções do patch.`);
}
export function painelPresetsV3({ t, d, mudar, redesenhar }) {
  const completa = !!t.paws, nota = completa ? 'Vale para o perfil em uso: teclas, camadas Fn1 a Fn3 e tap/hold. Luz e curso não mudam.' : 'Vale para o perfil em uso. Só as letras mudam. A camada Fn, a luz, o curso e as teclas avançadas ficam como estão.';
  return h('div', { class: 'content-av' }, h('div', { class: 'presets-teclas' }, ORDEM.map((id) => h('div', { class: 'card' }, h('h3', {}, PRESETS[id].nome),
    h('p', { class: 'muted small' }, completa ? PRESETS[id].desc.replace('A última tecla liga', 'A tecla Fn liga') : LAYOUTS[id].desc), !completa || t.info.id === 2304 ? null : h('p', { class: 'muted small' }, 'Bluetooth, 2.4 GHz, cabo e bateria ficam nas mesmas teclas, na Fn2.'),
    h('div', { class: 'row' }, h('button', { 'data-preset': id, onClick: () => confirm(`Carregar a predefinição ${PRESETS[id].nome} no perfil ${d.perfil + 1}?\n\n${nota}\n\nExporte seu perfil antes se quiser poder voltar.`) && mudar(`predefinição ${PRESETS[id].nome}`, async () => { await (completa ? aplicar : aplicarCru)(t, d, id); redesenhar(); }) }, icon('Keyboard', 16), 'Carregar'))))),
  h('p', { class: 'muted small' }, nota));
}
