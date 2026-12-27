// FUN60 com o firmware MadCatPAWS: as predefinições do MK60 (presets.js) com os códigos do qmk.top. Só aparecem na lista; nada é carregado sem o clique (Victor, 27/12/2026).
// As posições seguem o que está escrito nas teclas: a Fn2 vai na própria tecla Fn. No Ultra, conexão e bateria continuam no mesmo lugar, agora na Fn2: sem isso, não haveria como trocar para o Bluetooth.
import { h, log } from './ui.js';
import { icon } from './icons.js';
import { PRESETS, ORDEM } from './presets.js';
import { LUGARES, sfDe } from './v3.js';
import { FABRICAS } from './v3fun60.js';
import { atalho, codigoFn, ehFn, fnDe } from './v3funcoes.js';
import { lerForm, porV3, tipoV3, tirarV3 } from './v3avancadas.js';
import { lerFns } from './v3paws.js';

const RATO = { 0x4100: [240, 0], 0x4200: [241, 0], 0x4300: [242, 0], 0x4400: [244, 0], 0x4500: [243, 0], 0x4600: [246, 251], 0x4700: [246, 5], 0x4800: [247, 251], 0x4900: [247, 5], 0x4a01: [245, 1], 0x4b01: [245, 255] };
export function deMk60(c, mac = false) {
  if (c <= 1) return [0, 0, 0, 0]; // sem função ou transparente: vale a principal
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
export const CAPS = 3, MT_CAPS = PRESETS.qwerty.mt[0].data, MT_FORM = () => ({ teclas: [deMk60(MT_CAPS.kcs[0]), deMk60(MT_CAPS.kcs[1])], tempo: MT_CAPS.time, duplo: [0, 0, 0, 0], outra: MT_CAPS.outra, espera: MT_CAPS.espera });
// o Caps está como as predefinições o deixam: Restaurar tira junto
export const ehCapsDaPredefinicao = (t, d) => { if (tipoV3(d, CAPS) !== 'MT') return false; const f = lerForm(t, d, CAPS); return f.teclas[0][2] === 57 && !f.teclas[0][0] && fnDe(f.teclas[1])?.n === 1 && f.tempo === MT_CAPS.time && !f.duplo?.some(Boolean); };

export function montarPreset(id, modelo) {
  const p = PRESETS[id], de = (l, mac) => new Map(l.map(([r, c, v]) => [lugarDe(modelo, r, c), deMk60(v, mac)])), cheia = (m) => Array.from({ length: 128 }, (_, k) => m.get(k) ?? [0, 0, 0, 0]);
  const fica = FABRICAS[modelo][1][0].flatMap((v, k) => (v[0] === 14 || (modelo !== 2304 && v[0] === 10 && v[1] === 8) ? [[k, v]] : []));
  return { base: de(p.base), fns: [false, true].flatMap((mac) => [cheia(de(p.fn1, mac)), cheia(new Map([...fica, ...de(p.fn2, mac)]))]) };
}
async function aplicar(t, d, id) {
  const { base, fns } = montarPreset(id, t.info.id);
  if ([...base.keys()].some((k) => k < 0 || k >= LUGARES)) throw new Error('este teclado tem outra disposição de teclas');
  if (tipoV3(d, CAPS)) await tirarV3(t, d, CAPS);
  for (const [k, v] of base) if ([undefined, 'SOCD'].includes(tipoV3(d, k)) && d.base[k].some((x, i) => x !== v[i])) d.base[k] = await t.gravarTecla(d.perfil, k, v); // MT, DKS e TGL: o mapa principal é parte da função
  await porV3(t, d, [CAPS], 'MT', MT_FORM());
  const todas = []; todas[sfDe(2, 0)] = await t.mapaFn(d.perfil, 2, 0); todas[sfDe(2, 1)] = await t.mapaFn(d.perfil, 2, 1); fns.forEach((m, i) => { todas[i] = m; }); // a Fn3 fica como está
  await t.gravarCamadas(d.perfil, todas); d.fns = await lerFns(t, d.perfil); d.fn = d.fns[t.fnTela];
  log(`Predefinição "${PRESETS[id].nome}" aplicada.`);
}
const TEXTO = { 'colemak-dh': 'Letras em Colemak-DH.', qwerty: 'Letras em QWERTY.' };
export function painelPresetsV3({ t, d, mudar, redesenhar }) {
  return h('div', { class: 'content-av' }, h('div', { class: 'presets-teclas' }, ORDEM.map((id) => [id, PRESETS[id]]).map(([id, p]) => h('div', { class: 'card' }, h('h3', {}, p.nome),
    h('p', { class: 'muted small' }, TEXTO[id]), h('p', { class: 'muted small' }, 'Fn1, segurando o Caps: setas em IJKL, navegação, mouse e Ctrl+Z/X/C/V. Tocar o Caps continua sendo Caps Lock.'),
    h('p', { class: 'muted small' }, 'Fn2, na tecla Fn: perfis em 1 a 4, liga ou desliga a luz, volume e mídia.'), t.info.id === 2304 ? null : h('p', { class: 'muted small' }, 'Bluetooth, 2.4 GHz, cabo e bateria ficam nas mesmas teclas, na Fn2.'),
    h('div', { class: 'row' }, h('button', { 'data-preset': id, onClick: () => confirm(`Substituir as teclas do perfil ${d.perfil + 1} (principal, Fn1 e Fn2) pela predefinição ${p.nome}?`) && mudar(`predefinição ${p.nome}`, async () => { await aplicar(t, d, id); redesenhar(); }) }, icon('Keyboard', 16), 'Carregar'))))),
  h('p', { class: 'muted small' }, 'Vale para o perfil em uso. Luz, curso, a Fn3 e as outras teclas avançadas não mudam. Exporte o perfil antes se quiser poder voltar.'));
}
