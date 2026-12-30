// exportar / importar o perfil atual em JSON, no formato aceito pelo SDK (os arquivos servem nos dois sentidos)
import { h, run, log } from './ui.js';
import { modsSticky, conflitos, inativar, descreve, esquecerInativas } from './conflitos.js';
import { lerPaws, gravarPaws } from './arquivopaws.js';
import { temFuncao, PADRAO } from './pawsluz.js';
import { estadoPadrao, ligarPadrao } from './padraoluz.js';
import { usaV10, gravarMT } from './taphold.js';
import { gravarSOCD } from './pares.js';
import { abrirTodos, avisar, entregar, importarTodos, exportarTodos, juntando, FALHA_TODOS } from './saida.js';
import { store, ROWS, COLS, loadAdvanced, loadLayout, physicalKeys } from './store.js';

const SYSTEMS = ['WIN', 'MAC'];
const PERF = ['mode', 'normalPress', 'normalRelease', 'rtFirstTouch', 'rtPress', 'rtRelease', 'pressDeadStroke', 'releaseDeadStroke', 'axis', 'axisV2Id', 'axisRangeMax', 'axisCoefficient'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const grid = (fn) => Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => fn(r, c)));

async function lampOf() { return (await run('getDoubleLighting', () => store.kb.getDoubleLighting()))?.doubleLighting ? 'DoubleLighting' : 'SingleLighting'; }
async function readLayers() {
  const out = [];
  for (let layer = 0; layer < 4; layer++) {
    out[layer] = [];
    for (let row = 0; row < ROWS; row++) out[layer][row] = Array.from((await run('getKeyLayout', () => store.kb.getKeyLayout({ layer, row }))).keyboardLayout);
  }
  return out;
}
async function readMacro(macroId) {
  const m = await run('getMacroMode', () => store.kb.getMacroMode({ macroId }));
  const data = [];
  if (m.valid) for (let offset = 0; offset * 15 < m.actNum; offset++) data.push(...(await run('getMacroData', () => store.kb.getMacroData({ macroId, offset }))).macros);
  return { name: `Macro${macroId}`, macroId, mode: m.mode, valid: !!m.valid, actNum: m.valid ? m.actNum : 0, repNum: m.repNum, data: data.slice(0, m.actNum) };
}
// roda fn com cada sistema (Windows / Mac) e devolve o teclado ao que estava
async function eachSystem(fn) {
  const before = (await run('getSystemType', () => store.kb.getSystemType())).key;
  try {
    for (const s of SYSTEMS) { await run('setSystemType', () => store.kb.setSystemType(s)); await fn(s); }
  } finally { await run('setSystemType', () => store.kb.setSystemType(before)); }
  return before;
}

// a luz de uma área (teclas ou decorativa), como vai no arquivo: v2light[área]
const DECORATIVAS = ['Decorate1', 'Decorate2', 'Decorate3', 'Decorate4', 'Decorate5'];
const baseDaLuz = ({ open, mode, luminance, speed, direction, selectStaticColor }) => ({ open, mode, luminance, speed, direction, selectStaticColor });
async function lerLuz(area, lamp, { rows, cols } = {}) {
  const { kb } = store, ok = (r) => { if (!r || r instanceof Error) throw r || new Error('sem resposta'); return r; };
  const light = await run('getLightingBase', async () => ok(await kb.getLightingBase({ area, config: 'Base' }, lamp)));
  const paletteLight = await run('getLightingPalette', () => kb.getLightingPalette({ area, config: 'Palette' }));
  const custom = () => (area === 'Keyboard' ? run('getLightingCustom', () => kb.getLightingCustom()) : rows && cols ? run('getDecorate1Custom', async () => ok(await kb.getDecorate1Custom({ rows, cols, area }))) : []);
  let customLight;
  if (light.open !== 'Close') customLight = await custom();
  else {
    // apagada, o teclado responde "nada pintado": acende só para ler e apaga de novo
    const por = (open) => run('setLightingBase', () => kb.setLightingBase({ area, config: 'Base', lamp, data: { ...baseDaLuz(light), open } }, lamp));
    try { await por('Open'); await new Promise((r) => setTimeout(r, 250)); customLight = await custom(); } finally { await por('Close'); }
  }
  // um programa no computador (EchoRGB) mandando cores: elas chegam como teclas pintadas e, importadas, ficariam congeladas. Pintura de verdade não muda sozinha
  if (area === 'Keyboard' && customLight?.some((l) => l.some((c) => c?.isCustom))) {
    await new Promise((r) => setTimeout(r, 300)); const outra = await custom();
    if (JSON.stringify(outra) !== JSON.stringify(customLight) && customLight.some((l, r) => l.some((c, i) => c?.isCustom && (c.R !== outra[r]?.[i]?.R || c.G !== outra[r]?.[i]?.G || c.B !== outra[r]?.[i]?.B)))) { customLight = undefined; log('Outro programa está mandando as cores: a pintura das teclas ficou fora do arquivo.'); }
  }
  return { light, area, lamp, customLight, paletteLight };
}

export const toFile = (x) => {
  const d = x?.data, base = { advancedType: x?.mode ?? '', value: 0, dks: null, mpt: null, mt: null, tgl: null, end: null, socd: null, rs: null, macro: null };
  if (x?.mode === 1) base.dks = { type: 'dks', mode: 1, dks: d.kcs, trps: d.trps, db: d.dbs[0], db2: d.dbs[1] };
  if (x?.mode === 2) base.mpt = { type: 'mpt', mode: 2, dks: d.kcs, dbs: d.dbs.map((v) => v / 1000) };
  if (x?.mode === 3) base.mt = { type: 'mt', mode: 3, mt: { delay: d.time, dksAll: d.kcs, ...(usaV10(d) ? { paws: { duplo: d.duplo, espera: d.espera, outra: d.outra } } : {}) } };
  if (x?.mode === 4) base.tgl = { type: 'tgl', mode: 4, tgl: { kc: d.kcs, delay: d.time } };
  if (x?.mode === 5) base.end = { type: 'end', mode: 5, end: { dks: d.kcs, delay: d.delay } };
  if (x?.mode === 6) base.socd = { type: 'socd', mode: 6, socdMode: d.socdMode, socd: { ...d } };
  if (x?.mode === 7) base.rs = { type: 'rs', mode: 7, rs: { ...d } };
  return base;
};
// -> [método do SDK, parâmetros, segunda tecla]
export const fromFile = (a, pos) => {
  const one = (v) => (Array.isArray(v) ? v[0] : v);
  switch (+a?.advancedType) {
    case 1: return ['DKS', { ...pos, mode: 'DKS', data: { kcs: a.dks.dks, trps: a.dks.trps, dbs: [a.dks.db, a.dks.db2] } }];
    case 2: return ['MPT', { ...pos, mode: 'MPT', data: { kcs: a.mpt.dks, dbs: a.mpt.dbs } }];
    case 3: return ['MT', { ...pos, mode: 'MT', data: { kcs: a.mt.mt.dksAll, time: a.mt.mt.delay, ...a.mt.mt.paws } }];
    case 4: return ['TGL', { ...pos, mode: 'TGL', data: { kcs: one(a.tgl.tgl.kc), time: a.tgl.tgl.delay } }];
    case 5: return ['END', { ...pos, mode: 'END', data: { kcs: a.end.end.dks, delay: a.end.end.delay } }];
    case 6: { const d = a.socd.socd; return ['SOCD', { ...pos, row2: d.row2, col2: d.col2, kcs: d.kcs, delay: d.delay, socdMode: a.socd.socdMode ?? d.socdMode ?? 0, ...(d.fundo ? { fundo: true } : {}) }, d]; }
    case 7: { const d = a.rs.rs; return ['RS', { ...pos, mode: 'RS', data: { row2: d.row2, col2: d.col2, kcs: d.kcs, delay: d.delay } }, d]; }
    default: return null;
  }
};

export async function exportConfig() {
  const { kb, dev, info } = store;
  const done = juntando() ? { step: passoTodos, close() {} } : progress('Exportando o perfil'); let tocava = false;
  try {
    const layers = {}, defaults = {};
    const system = await eachSystem(async (s) => { done.step(`Teclas (${s})`); layers[s] = await readLayers(); });
    for (const [i, s] of SYSTEMS.entries()) {
      defaults[s] = [];
      for (let fn = 0; fn < 4; fn++) { defaults[s][fn] = []; for (let row = 0; row < ROWS; row++) { try { defaults[s][fn][row] = Array.from((await run('getDefaultKeyLayout', () => kb.getDefaultKeyLayout({ system: i, fn, row }))).keyCodes); } catch { defaults[s][fn][row] = []; } } }
    }
    done.step('Performance');
    const real = new Set(physicalKeys().map((k) => `${k.row}-${k.col}`)), perf = {};
    for (const p of real) { const [row, col] = p.split('-').map(Number); perf[p] = await run('getPerformance', () => kb.getPerformance({ row, col })); }
    done.step('Teclas avançadas');
    const adv = await loadAdvanced(true);
    done.step('Macros');
    let count = 16;
    try { count = (await run('getMacroSpaceInfo', () => kb.getMacroSpaceInfo())).macroCount || 16; } catch {}
    const v2list = [];
    for (let i = 0; i < count; i++) v2list.push(await readMacro(i));
    done.step('Iluminação');
    tocava = temFuncao(PADRAO) && (await estadoPadrao().catch(() => ({}))).tocando; // tocando, as cores do padrão sairiam como teclas pintadas
    if (tocava) { await ligarPadrao(false); await new Promise((r) => setTimeout(r, 200)); }
    const v2light = { Keyboard: await lerLuz('Keyboard', await lampOf()) }, { customLight } = v2light.Keyboard;
    let areas = [], semLuz = false;
    try { areas = (await run('getLightingArea', () => kb.getLightingArea())).areas || []; } catch {}
    for (const [i, a] of areas.slice(1, 6).entries()) {
      try { v2light[DECORATIVAS[i]] = await lerLuz(DECORATIVAS[i], 'SingleLighting', a); } catch { semLuz = true; } // o resto do perfil sai assim mesmo
    }
    if (tocava) { await ligarPadrao(true); tocava = false; }
    done.step('Funções MadCat');
    const paws = await lerPaws();
    const zero = Object.fromEntries(PERF.map((f) => [f, 0]));
    const keyboards = grid((row, col) => ({
      col, row, keyValue: layers[system][0][row]?.[col] ?? 0, customLight: customLight?.[row]?.[col] ?? { R: 0, G: 0, B: 0, isCustom: false },
      performance: { ...zero, ...perf[`${row}-${col}`] }, advancedKeys: toFile(adv.get(`${row}-${col}`)),
      customKeys: Object.fromEntries(SYSTEMS.map((s) => [s.toLowerCase(), Object.fromEntries([0, 1, 2, 3].map((l) => [`fn${l}`, { keyValue: -1, bindKeyValue: layers[s][l][row]?.[col] ?? 0, defaultKeycode: defaults[s][l][row]?.[col] ?? 0 }]))])),
    }));
    const name = store.configs.find((c) => c.key === store.currentConfig)?.name || 'perfil';
    const file = {
      keyboards, macro: { v2list }, v2light, config: { configName: name },
      system: { isAxisStatus: [...real].some((k) => perf[k]?.axisV2Id) ? 'v2' : 'v1', pid: dev.productId, vid: dev.vendorId, keyboardName: dev.productName, usage: 1, usagePage: 0xffb0, currentKeyboardSystem: system },
      version: 'v2', firmwareVersion: info.appVersion, ...(paws ? { paws: paws.bloco } : {}),
    };
    entregar(JSON.stringify(file), `${name.replace(/[^\p{L}\p{N} ._-]/gu, '') || 'perfil'}.json`);
    if (paws?.faltou.length) avisar('O perfil foi exportado, mas o teclado não informou uma das funções MadCat, que ficou de fora. Veja o log (clique na versão, embaixo do menu).');
    if (semLuz) avisar('O perfil foi exportado, mas o teclado não informou uma das luzes decorativas, que ficou de fora. Veja o log (clique na versão, embaixo do menu).');
  } catch (e) { if (juntando()) throw e; log('Exportação interrompida:', String(e?.message || e)); alert('Não foi possível exportar o perfil. Veja o log (clique na versão, embaixo do menu).'); } finally { if (tocava) await ligarPadrao(true).catch(() => {}); done.close(); }
}

// todos os perfis num .zip: o teclado só entrega o que está em uso, então ativa um por vez e volta ao de antes
let passoTodos = () => {};
async function usar(key) { // currentConfig antes de mandar: a resposta também chega como aviso e recarregaria a tela
  if (key === store.currentConfig) return;
  store.entrou = 0; store.currentConfig = key;
  await run('setConfig', () => store.kb.setConfig(key)); await new Promise((r) => setTimeout(r, 300)); await loadLayout();
}
export async function exportAll(after) {
  const { configs } = store, meu = store.currentConfig, done = progress('Exportando todos os perfis');
  try {
    await exportarTodos({ teclado: store.dev.productName, nomes: configs.map((c) => c.name),
      cada: async (i) => {
        passoTodos = (t) => done.step(`${configs[i].name} (${i + 1}/${configs.length}): ${t}`);
        passoTodos('Ativando o perfil'); await usar(configs[i].key); await exportConfig();
        if (store.currentConfig !== configs[i].key) throw new Error('o perfil foi trocado no teclado durante a leitura');
      },
      voltar: async () => { done.step('Voltando ao seu perfil'); await usar(meu); } });
  } catch (e) { log('Exportação interrompida:', String(e?.message || e)); alert(FALHA_TODOS); } finally { passoTodos = () => {}; done.close(); after?.(); }
}

export async function importAll(after) {
  const { configs } = store, nomes = configs.map((c) => c.name), lista = await abrirTodos({ nomes, conferir: recusa });
  if (!lista) return;
  const meu = store.currentConfig, done = progress('Importando todos os perfis');
  try {
    await importarTodos({ lista, nomes,
      cada: async (i, j) => {
        const step = (t) => done.step(`${nomes[i]} (${lista.findIndex((x) => x.i === i) + 1}/${lista.length}): ${t}`);
        step('Ativando o perfil'); await usar(configs[i].key); await gravarTudo(j, { step });
        if (store.currentConfig !== configs[i].key) throw new Error('o perfil foi trocado no teclado durante a gravação');
      },
      voltar: async () => { done.step('Voltando ao seu perfil'); await usar(meu); } });
  } finally { done.close(); await loadLayout().catch(() => {}); after?.(); }
}

// por que o arquivo não serve neste teclado; null = serve
function recusa(j) {
  if (!Array.isArray(j?.keyboards) || !j.system) return 'Este arquivo não é uma configuração de teclado.';
  if (+j.system.vid !== store.dev.vendorId || +j.system.pid !== store.dev.productId) return `Este arquivo é de outro teclado (${j.system.keyboardName || 'modelo desconhecido'}).`;
  return null;
}
// grava o arquivo no perfil em uso, com as funções MadCat
async function gravarTudo(j, done, gravar = () => write(j, done)) {
  await gravar();
  esquecerInativas(); // eram do perfil que acabou de ser substituído
  if (j.paws) {
    done.step('Funções MadCat');
    const falhou = await gravarPaws(j.paws);
    if (falhou.length) avisar(`O perfil foi importado, menos: ${falhou.join(', ')}. Veja o log (clique na versão, embaixo do menu).`);
  }
  await loadLayout();
  const c = await conflitos(await modsSticky());
  if (c.length) { const nomes = c.map(descreve).join('\n'); await inativar(c); avisar(`Este perfil usa sticky keys, então estas funções do arquivo ficaram inativas:\n\n${nomes}\n\nPara habilitar, desative o sticky keys em Teclas avançadas > Sticky keys.`); }
  log('Configuração importada.');
}

export function importConfig(after) {
  const input = h('input', { type: 'file', accept: '.json,application/json' });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    let j;
    try { j = JSON.parse(await file.text()); } catch { return alert('Este arquivo não é um JSON válido.'); }
    const { vendorId: vid, productId: pid } = store.dev;
    const encrypted = typeof j.data === 'string' && !j.keyboards;
    const erro = encrypted ? null : recusa(j);
    if (erro) return alert(erro);
    const name = store.configs.find((c) => c.key === store.currentConfig)?.name;
    if (!confirm(`Substituir a configuração do perfil "${name}" pelo arquivo "${file.name}"?`)) return;
    const done = progress('Importando a configuração');
    try {
      if (encrypted) await gravarTudo({}, done, async () => {
        done.step('Lendo arquivo criptografado');
        const r = await run('importConfiguration', () => store.kb.importConfiguration(file, [], { vid, pid }));
        if (!r?.success) throw new Error(r?.error || 'arquivo recusado');
      });
      else await gravarTudo(j, done);
    } catch (e) { log('Importação interrompida:', String(e?.message || e)); alert('A importação parou no meio e o perfil pode estar incompleto. Veja o log (clique na versão, embaixo do menu) e importe de novo.'); } finally {
      done.close();
      await loadLayout().catch(() => {});
      after?.();
    }
  });
  input.click();
}

async function write(j, done) {
  const { kb } = store;
  const cells = j.keyboards.flat(), real = new Set(physicalKeys().map((k) => `${k.row}-${k.col}`)), keys = cells.filter((c) => real.has(`${c.row}-${c.col}`));
  done.step('Iluminação');
  for (const l of Object.values(j.v2light || {})) {
    if (!l?.light) continue;
    const { area, open, mode, luminance, speed, direction, selectStaticColor } = l.light, lamp = area === 'Keyboard' ? await lampOf() : 'SingleLighting';
    await run('setLightingBase', () => kb.setLightingBase({ area, config: 'Base', lamp, data: { open, mode, luminance, speed, direction, selectStaticColor } }, lamp));
    if (l.paletteLight?.staticColors?.length) await run('setLightingPalette', () => kb.setLightingPalette({ area, config: 'Palette', data: l.paletteLight }));
    if (l.customLight?.length) await run('setLightingCustom', async () => { const r = await (area === 'Keyboard' ? kb.setLightingCustom : kb.setDecorate1Custom).call(kb, { area, protocol: 'Custom', data: l.customLight }); if (r instanceof Error) throw r; if (Array.isArray(r)) await Promise.all(r); });
  }
  done.step('Macros');
  for (const m of j.macro?.v2list || []) {
    const acts = m.valid ? m.data || [] : [], cur = await readMacro(m.macroId);
    if (cur.mode === m.mode && cur.repNum === m.repNum && same(cur.data, acts)) continue;
    await run('setMacroMode', () => kb.setMacroMode({ macroId: m.macroId, mode: m.mode, valid: acts.length ? 1 : 0, actNum: acts.length, repNum: m.repNum }));
    for (let o = 0; o * 15 < acts.length; o++) await run('setMacroData', () => kb.setMacroData({ macroId: m.macroId, offset: o, actions: acts.slice(o * 15, o * 15 + 15) }));
  }
  done.step('Performance');
  for (const { row, col, performance: p } of keys) {
    if (!p?.normalPress) continue;
    const cur = await run('getPerformance', () => kb.getPerformance({ row, col })), want = { ...cur };
    for (const f of PERF) if (p[f] != null) want[f] = p[f];
    if (j.system.isAxisStatus === 'v1' && cur.axisV2Id) for (const f of ['axis', 'axisV2Id', 'axisRangeMax', 'axisCoefficient']) want[f] = cur[f]; // arquivo de teclado com lista de switches antiga
    if (!PERF.every((f) => want[f] === cur[f])) await run('setPerformance', () => kb.setPerformance({ ...want, calibrate: 0, row, col }));
  }
  await eachSystem(async (s) => {
    done.step(`Teclas (${s})`);
    const cur = await readLayers();
    for (const { row, col, customKeys } of keys) for (let layer = 0; layer < 4; layer++) {
      let code = customKeys?.[s.toLowerCase()]?.[`fn${layer}`]?.bindKeyValue;
      if (code && typeof code === 'object') code = code.keycode;
      if (Number.isInteger(code) && code !== cur[layer][row][col]) await run('setKeyCode', () => kb.setKeyCode({ layer, row, col, keycode: code }));
    }
  });
  if (SYSTEMS.includes(j.system.currentKeyboardSystem)) await run('setSystemType', () => kb.setSystemType(j.system.currentKeyboardSystem));
  done.step('Teclas avançadas');
  const before = await loadAdvanced(true), skip = new Set();
  for (const c of before.values()) await run('setHigherKeyNONE', () => kb.setHigherKeyNONE({ row: c.row, col: c.col, mode: 'NONE', data: { mode: 0 } }));
  for (const { row, col, advancedKeys } of keys) {
    const x = !skip.has(`${row}-${col}`) && fromFile(advancedKeys, { row, col });
    if (!x) continue;
    if (x[2]) skip.add(`${x[2].row2}-${x[2].col2}`); // o par é gravado de uma vez
    if (x[0] === 'MT') { try { await gravarMT(x[1]); } catch (e) { log(`✗ Tap/hold da tecla ${row}-${col} não foi importado: ${e?.message || e}`); } continue; }
    if (x[0] === 'SOCD') { try { await gravarSOCD(x[1]); } catch (e) { log(`✗ SOCD da tecla ${row}-${col} não foi importado: ${e?.message || e}`); } continue; }
    await run(`setHigherKey${x[0]}`, () => kb[`setHigherKey${x[0]}`](x[1]));
  }
}

export function progress(title) {
  const line = h('p', { class: 'muted' }, 'Preparando…');
  const dlg = h('dialog', { class: 'dlg' }, h('h3', {}, title), line, h('p', { class: 'muted small' }, 'Não desconecte o teclado.'));
  dlg.addEventListener('cancel', (e) => e.preventDefault());
  document.body.append(dlg);
  dlg.showModal();
  return { step: (t) => { line.textContent = `${t}…`; }, close: () => dlg.remove() };
}
