// lista de switches: API pública descrita em referencia/docs-upstream/keyboardv2/api/performance.md (getAxisListV3)
import { h } from './ui.js';
import { store } from './store.js';

const hex = (n, len) => (Number(n) >>> 0).toString(16).padStart(len, '0');
const cacheKey = () => `switches-${store.dev.vendorId}-${store.dev.productId}`;

export const listUrl = () => 'https://api.sparklinkplayjoy.com/api/v1/getAxisListV3?' + new URLSearchParams({
  board_id: hex(store.info.boardId, 8), vid: hex(store.dev.vendorId, 4), pid: hex(store.dev.productId, 4), t: Date.now(),
});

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

export async function fetchSwitches() {
  const res = await fetch(listUrl(), { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`o servidor respondeu ${res.status}`);
  return remember(parseSwitches(await res.json()));
}

// plano B: arquivo salvo a partir do endereço da lista
export function openSwitchFile() {
  return new Promise((resolve, reject) => {
    const input = h('input', { type: 'file', accept: '.json,.txt,application/json' });
    input.addEventListener('change', async () => { try { resolve(remember(parseSwitches(JSON.parse(await input.files[0].text())))); } catch (e) { reject(e); } });
    input.click();
  });
}
