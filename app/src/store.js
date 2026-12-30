// estado compartilhado entre as telas: SDK, dispositivo, layout físico e keycodes
import { run, log } from './ui.js';
import { lerAvancada } from './taphold.js';

export const ROWS = 6;
export const COLS = 21;

// código de largura (ratio) enviado pelo teclado -> largura/altura em unidades de tecla
export const RATIO = {
  0: { w: 0, h: 0 }, 1: { w: 1, h: 1 }, 2: { w: 1.25, h: 1 }, 3: { w: 1.5, h: 1 }, 4: { w: 1.75, h: 1 },
  5: { w: 2, h: 1 }, 6: { w: 2.25, h: 1 }, 7: { w: 2.5, h: 1 }, 8: { w: 2.75, h: 1 }, 9: { w: 6.25, h: 1 },
  10: { w: 1, h: 2 }, 11: { w: 1.5, h: 2 }, 12: { w: 1, h: 1 }, 13: { w: 2, h: 1 }, 14: { w: 1.75, h: 1 },
};

export const store = {
  kb: null,
  dev: null,
  info: {},
  styles: [], // [row][col] = { row(y), col(x), ratio, type }
  layers: {}, // layer -> [row][col] keycode
  advanced: null, // 'linha-coluna' -> { row, col, mode, data } (null = ainda não lido)
  macros: null, // o que há em cada macro (macrosv2.js); null = ainda não lido
  configs: [], // [{ key: 'Config1', name }]
  currentConfig: null,
  entrou: 0, // performance.now() da última troca de perfil feita no teclado; 0 = nenhuma, ou feita pelo app
  gravouPadrao: -1e9, // performance.now() da última gravação do padrão capturado
  abrirAba: null, // aba em que a Performance abre da próxima vez
  passo: 0, // menor passo do curso, em mm (passoCurso); 0 = ainda não perguntado
  listeners: new Set(),
  emit(ev) { for (const f of this.listeners) f(ev); },
};

// passo do curso que o teclado informa (02 0c, em milésimos de mm): MK60 e outros respondem 0,001. Sem resposta ou com número estranho, 0,001, como no hub oficial (que não tem lista por modelo).
export async function passoCurso() {
  if (store.passo) return store.passo;
  let min = 0;
  try { min = Number((await run('getRtPrecision', () => store.kb.getRtPrecision()))?.min); } catch {}
  store.passo = min >= 0.001 && min <= 0.1 ? min : 0.001;
  log(`Passo do curso: ${store.passo} mm${store.passo === min ? '' : ' (o teclado não informou)'}`);
  return store.passo;
}

export async function loadLayout() {
  const { kb } = store;
  const styles = [];
  for (let r = 0; r < ROWS; r++) {
    const s = await run('getKeyLayoutStyle', () => kb.getKeyLayoutStyle({ row: r }));
    styles.push(s.keyLayoutStyle);
  }
  store.styles = styles;
  store.layers = {};
  store.advanced = null;
  store.macros = null;
  await loadLayer(0);
  await loadAdvanced().catch(() => {}); // o desenho de todas as telas mostra o toque do MT; se falhar, quem precisa lê de novo
}

// teclas avançadas gravadas no perfil atual
export async function loadAdvanced(force = false) {
  if (store.advanced && !force) return store.advanced;
  const map = new Map();
  for (const { row, col } of physicalKeys()) {
    const res = await lerAvancada({ row, col });
    if (res?.mode) map.set(`${row}-${col}`, res);
  }
  store.advanced = map;
  return map;
}

export async function loadLayer(layer) {
  const { kb } = store;
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    const res = await run('getKeyLayout', () => kb.getKeyLayout({ layer, row: r }));
    rows.push(Array.from(res?.keyboardLayout || res || []));
  }
  store.layers[layer] = rows;
  return rows;
}

// o que o app tem na memória ainda é o que está no teclado? Só lê
export async function mesmasTeclas() {
  const { kb, layers, advanced } = store;
  for (const l of Object.keys(layers)) for (let r = 0; r < ROWS; r++) {
    const x = await run('getKeyLayout', () => kb.getKeyLayout({ layer: +l, row: r }));
    if (Array.from(x?.keyboardLayout || x || []).some((v, c) => v !== layers[l]?.[r]?.[c])) return false;
  }
  if (advanced) for (const { row, col } of physicalKeys()) {
    const x = await lerAvancada({ row, col });
    if ((x?.mode || '') !== (advanced.get(`${row}-${col}`)?.mode || '')) return false;
  }
  return true;
}

// lista de teclas físicas existentes: [{ row, col, x, y, w, h, ratio }]
export function physicalKeys() {
  const keys = [];
  store.styles.forEach((rowStyles, r) => {
    rowStyles?.forEach((s, c) => {
      const dim = RATIO[s.ratio];
      if (!dim || !dim.w) return;
      keys.push({ row: r, col: c, x: s.col, y: s.row, w: dim.w, h: dim.h, ratio: s.ratio });
    });
  });
  // normaliza para começar em (0,0)
  const minX = Math.min(...keys.map((k) => k.x)), minY = Math.min(...keys.map((k) => k.y));
  keys.forEach((k) => { k.x -= minX; k.y -= minY; });
  return keys;
}

export async function loadConfigs() {
  const { kb } = store;
  try {
    const { list } = await run('getConfigList', () => kb.getConfigList());
    const configs = [];
    for (let i = 0; i < list.length; i++) {
      let name = list[i];
      try { name = (await run('getConfigName', () => kb.getConfigName(i))) || name; } catch {}
      name = String(name).replace(/\0/g, '').trim() || list[i];
      const zh = /^配置([一二三四五六七八])$/.exec(name); // nome de fábrica em chinês (VGN): só o que o app mostra, o teclado não muda
      configs.push({ key: list[i], name: zh ? `Perfil ${'一二三四五六七八'.indexOf(zh[1]) + 1}` : name });
    }
    store.configs = configs;
    store.currentConfig = (await run('getConfig', () => kb.getConfig())).key;
  } catch (e) {
    log('Perfis indisponíveis:', String(e));
  }
}
