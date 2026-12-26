// lista de switches: o usuário cola a resposta de getAxisListV3 (formato em referencia/docs-upstream/keyboardv2/api/performance.md).
// O servidor exige credencial do site oficial (401), por isso o app não consulta a API.
import { h } from './ui.js';
import { store } from './store.js';
import { builtinSwitches, comVgn, temListaPropria, temListaVgn } from './switchlist.js';
import { NAMES, NAMES_ZH } from './switchnames.js';

// nome comercial em destaque; o original (chinês) fica em `zh`
const comNomes = (list) => list?.map((b) => ({ ...b, items: b.items.map((x) => (NAMES_ZH[x.zh ?? x.name] ?? NAMES[x.axisV2Id] ? { ...x, zh: x.zh ?? x.name, name: NAMES_ZH[x.zh ?? x.name] ?? NAMES[x.axisV2Id] } : x)) })) ?? null;

// marcas em ordem alfabética, "Outras marcas" no fim; dentro do grupo VGN HUB, os switches também (pedido do Victor)
const withNames = (list) => {
  const l = comNomes(list), az = (a, b) => a.localeCompare(b, 'pt', { sensitivity: 'base' });
  l?.find((b) => b.brand === 'VGN HUB')?.items.sort((a, b) => az(a.name, b.name));
  return l?.sort((a, b) => (a.brand === 'Outras marcas') - (b.brand === 'Outras marcas') || az(a.brand, b.brand)) ?? null;
};

const cacheKey = () => `switches-${store.dev.vendorId}-${store.dev.productId}`;

// resposta da API -> [{ brand, items: [{ name, color, axisV2Id, axisRangeMax, axisCoefficient }] }]
export function parseSwitches(json) {
  const brands = [json, json?.data, json?.data?.list, json?.data?.data].find(Array.isArray);
  if (!brands) throw new Error('formato de lista desconhecido');
  // a API repete switches no grupo "other": agrupa pela marca de cada item e descarta repetidos
  const groups = new Map(), seen = new Set();
  for (const b of brands) for (const s of b.list || []) {
    const params = (s.aixsDetail || s.axisDetail || []).filter((d) => +d.axis_id && +d.axis_range_max && +d.axis_coefficient);
    params.forEach((d, i) => {
      if (seen.has(+d.axis_id)) return;
      seen.add(+d.axis_id);
      const raw = s.brand || b.type_name_en || b.type_name, brand = !raw || raw === 'other' ? 'Outras marcas' : String(raw);
      if (!groups.has(brand)) groups.set(brand, []);
      groups.get(brand).push({
        name: String(s.axis_name_en || s.axis_name) + (params.length > 1 ? ` (${i + 1})` : ''),
        color: /^#[0-9a-f]{6}$/i.test(s.axis_color) ? s.axis_color : null,
        axisV2Id: +d.axis_id, axisRangeMax: +d.axis_range_max, axisCoefficient: +d.axis_coefficient,
      });
    });
  }
  const out = [...groups].map(([brand, items]) => ({ brand, items })).sort((x, y) => (x.brand === 'Outras marcas') - (y.brand === 'Outras marcas') || x.brand.localeCompare(y.brand));
  if (!out.length) throw new Error('a lista veio vazia');
  return out;
}

const remember = (list) => { try { localStorage.setItem(cacheKey(), JSON.stringify(list)); } catch {} return withNames(comVgn(list)); };
// lista colada pelo usuário; sem ela, a que vem com o app
export function savedSwitches() {
  let list = null;
  try { list = JSON.parse(localStorage.getItem(cacheKey())); } catch {}
  return withNames(comVgn(list ?? builtinSwitches(store.dev.vendorId, store.dev.productId)));
}


export const ehVgn = () => temListaVgn(store.dev.vendorId, store.dev.productId);
// true: o que aparece é a lista do MK60 num outro modelo
export function listaEmprestada() { try { if (localStorage.getItem(cacheKey())) return false; } catch {} return !temListaPropria(store.dev.vendorId, store.dev.productId); }

// nomes dados pelo usuário aos switches lidos do teclado: { axisV2Id: { name, axisV2Id, axisRangeMax, axisCoefficient } }
const namesKey = () => `switch-names-${store.dev.vendorId}-${store.dev.productId}`;
export function savedNames() { try { return JSON.parse(localStorage.getItem(namesKey())) || {}; } catch { return {}; } }
export function saveName(sw, name) {
  const all = savedNames();
  if (name) all[sw.axisV2Id] = { name, axisV2Id: sw.axisV2Id, axisRangeMax: sw.axisRangeMax, axisCoefficient: sw.axisCoefficient };
  else delete all[sw.axisV2Id];
  try { localStorage.setItem(namesKey(), JSON.stringify(all)); } catch {}
  return all;
}

// janela para colar a resposta copiada do site oficial; devolve a lista ou null
export function pasteSwitches() {
  return new Promise((resolve) => {
    let result = null;
    const text = h('textarea', { rows: 8, placeholder: 'Cole a resposta aqui', 'aria-label': 'Resposta copiada' });
    const err = h('p', { class: 'warn', hidden: true });
    const use = () => {
      try { result = remember(parseSwitches(JSON.parse(text.value))); dlg.close(); } catch (e) {
        err.hidden = false;
        err.textContent = e instanceof SyntaxError ? 'O texto não é uma lista legível. Confira se copiou a resposta inteira.' : `Lista não aceita: ${e.message}.`;
      }
    };
    const dlg = h('dialog', { class: 'dlg sw-paste' }, h('h3', {}, 'Colar lista de switches'),
      h('ol', { class: 'muted' }, ['Desconecte o teclado aqui e abra o site oficial em outra aba.', 'Aperte F12, abra a aba Network e digite getAxisList no filtro.', 'Conecte o teclado lá e abra a tela de switches (Axis).', 'Clique com o botão direito em getAxisListV3 e escolha Copy > Copy response.', 'Feche o site oficial, reconecte aqui e cole abaixo.'].map((t) => h('li', {}, t))),
      text, err, h('div', { class: 'row tight' }, h('button', { onClick: use }, 'Usar lista'), h('button', { class: 'ghost', onClick: () => dlg.close() }, 'Cancelar')));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(result); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

// a mesma lista, para a família v1 (firmware modificado)
export const listaV2 = () => withNames(comVgn(builtinSwitches(0, 0)));
