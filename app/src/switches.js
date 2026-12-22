// lista de switches: o usuário cola a resposta de getAxisListV3 (formato em referencia/docs-upstream/keyboardv2/api/performance.md).
// O servidor exige credencial do site oficial (401), por isso o app não consulta a API.
import { h } from './ui.js';
import { store } from './store.js';

const cacheKey = () => `switches-${store.dev.vendorId}-${store.dev.productId}`;

// resposta da API -> [{ brand, items: [{ name, color, axisV2Id, axisRangeMax, axisCoefficient }] }]
export function parseSwitches(json) {
  const brands = [json, json?.data, json?.data?.list, json?.data?.data].find(Array.isArray);
  if (!brands) throw new Error('formato de lista desconhecido');
  const out = brands.map((b) => ({
    brand: b.type_name_en || b.type_name || 'Outros',
    items: (b.list || []).flatMap((s) => {
      const params = (s.aixsDetail || s.axisDetail || []).filter((d) => +d.axis_id && +d.axis_range_max && +d.axis_coefficient);
      return params.map((d, i) => ({
        name: String(s.axis_name_en || s.axis_name) + (params.length > 1 ? ` (${i + 1})` : ''),
        color: /^#[0-9a-f]{6}$/i.test(s.axis_color) ? s.axis_color : null,
        axisV2Id: +d.axis_id, axisRangeMax: +d.axis_range_max, axisCoefficient: +d.axis_coefficient,
      }));
    }),
  })).filter((b) => b.items.length);
  if (!out.length) throw new Error('a lista veio vazia');
  return out;
}

const remember = (list) => { try { localStorage.setItem(cacheKey(), JSON.stringify(list)); } catch {} return list; };
export function savedSwitches() { try { return JSON.parse(localStorage.getItem(cacheKey())); } catch { return null; } }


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
