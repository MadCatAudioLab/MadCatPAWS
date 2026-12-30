// Predefinições de digitação. Duas versões de cada (Victor, 29/12/2026):
// - firmware com o patch MadCat (qualquer família): só teclas, camadas Fn1 a Fn3 e MT do perfil ColemakDH que ele exportou do MK60 em 29/12/2026. Não mexe em luz nem em curso.
// - firmware de fábrica: o layout cru. Só as letras mudam; Esc, Caps e as camadas Fn são os originais do teclado (letras.js).
import { store, physicalKeys, loadLayer, loadAdvanced } from './store.js';
import { run, log } from './ui.js';
import { gravarMT, lerAvancada } from './taphold.js';
import { madcat } from './chave.js';
import { TAPHOLD, MODOSFN } from './pawsluz.js';
import { trocaDe, LAYOUTS } from './letras.js';

// [linha, coluna, código] nas posições do MK60. base = camada principal; tecla que não está em fn1, fn2 e fn3 fica VAZIA (0, sem função), não △ (1).
// A última tecla é △ nas três camadas: é a volta do toggle da Fn3.
export const PRESETS = {
  'colemak-dh': {
    nome: 'Colemak-DH',
    desc: 'Letras em Colemak-DH, ` ~ no canto. Segurar o Caps abre a Fn1: setas em IJKL, navegação, mouse, Ctrl+Z/X/C/V e Esc na tecla Q. Segurar o Enter abre a Fn2: perfis em 1 a 4, liga ou desliga a luz, volume e mídia. A última tecla liga e desliga a Fn3, que vem vazia.',
    base: [[1,0,53],[1,1,30],[1,2,31],[1,3,32],[1,4,33],[1,5,34],[1,6,35],[1,7,36],[1,8,37],[1,9,38],[1,10,39],[1,11,45],[1,12,46],[1,13,42],[2,0,43],[2,1,20],[2,2,26],[2,3,9],[2,4,19],[2,5,5],[2,6,13],[2,7,15],[2,8,24],[2,9,28],[2,10,51],[2,11,47],[2,12,48],[2,13,49],[3,0,61697],[3,1,4],[3,2,21],[3,3,22],[3,4,23],[3,5,10],[3,6,16],[3,7,17],[3,8,8],[3,9,12],[3,10,18],[3,11,52],[3,13,40],[4,0,225],[4,2,27],[4,3,6],[4,4,7],[4,5,25],[4,6,29],[4,7,14],[4,8,11],[4,9,54],[4,10,55],[4,11,56],[4,13,229],[5,0,224],[5,1,227],[5,2,226],[5,6,44],[5,10,230],[5,11,101],[5,12,228],[5,13,61699]],
    fn1: [[1,1,58],[1,2,59],[1,3,60],[1,4,61],[1,5,62],[1,6,63],[1,7,64],[1,8,65],[1,9,66],[1,10,67],[1,11,68],[1,12,69],[1,13,72],[2,1,41],[2,2,18945],[2,3,17664],[2,4,17408],[2,5,18432],[2,6,75],[2,7,74],[2,8,82],[2,9,77],[2,10,76],[2,11,41],[2,12,73],[2,13,8594],[3,1,226],[3,2,19201],[3,3,225],[3,4,224],[3,5,18688],[3,6,78],[3,7,80],[3,8,81],[3,9,79],[3,10,42],[3,11,101],[3,13,70],[4,2,4381],[4,3,4379],[4,4,4358],[4,5,4377],[4,6,16640],[4,7,17152],[4,8,16896],[4,9,17920],[4,10,18176],[5,6,40],[5,10,57],[5,13,1]],
    fn2: [[1,1,61957],[1,2,61958],[1,3,61959],[1,4,61960],[2,13,62215],[4,9,8426],[4,10,8425],[4,11,8418],[5,10,8374],[5,11,8397],[5,12,8373],[5,13,1]],
    fn3: [[5,13,1]],
    // tocar, segurar; tempo, espera e "outra tecla" como no perfil dele. 0xF123 = Fn3 toggle no toque (modofn.js), só onde o firmware tem os modos da Fn
    mt: [{ row: 3, col: 0, data: { kcs: [57, 61697], time: 120, duplo: 0, espera: 100, outra: true } }, { row: 3, col: 13, data: { kcs: [40, 61698], time: 150, duplo: 0, espera: 100, outra: true } }, { row: 5, col: 13, modoFn: true, data: { kcs: [61731, 0], time: 200, duplo: 0, espera: 100, outra: false } }],
  },
};
// QWERTY = o mesmo, só com as letras e o ; no lugar deles
const paraQwerty = new Map([...trocaDe('colemak-dh')].map(([q, c]) => [c, q]));
PRESETS.qwerty = {
  ...PRESETS['colemak-dh'],
  nome: 'QWERTY',
  desc: PRESETS['colemak-dh'].desc.replace('Letras em Colemak-DH', 'Letras em QWERTY'),
  base: PRESETS['colemak-dh'].base.map(([r, c, k]) => [r, c, paraQwerty.get(k) ?? k]),
};

export const ORDEM = ['qwerty', 'colemak-dh']; // como aparecem na aba: QWERTY à esquerda (Victor, 27/12/2026)
const cru = () => !madcat(TAPHOLD);
export const descPreset = (id) => (cru() ? LAYOUTS[id].desc : PRESETS[id].desc);
export const avisoPreset = () => (cru() ? 'As teclas voltam às de fábrica nas 4 camadas deste perfil, só com as letras deste layout. A luz, o ponto de atuação e as teclas avançadas que você criou não mudam.' : 'Isto substitui a camada principal, a Fn1, a Fn2 e a Fn3 deste perfil. A luz e o ponto de atuação não mudam.');

// mapa de fábrica das 4 camadas, do próprio teclado (03 06)
async function lerFabrica(system) {
  const kb = store.kb, sys = system === 'MAC' ? 1 : 0, teclas = physicalKeys(), fabrica = [];
  for (let layer = 0; layer < 4; layer++) {
    fabrica[layer] = {};
    for (const row of new Set(teclas.map((k) => k.row))) {
      const x = await run('getDefaultKeyLayout', () => kb.getDefaultKeyLayout({ system: sys, fn: layer, row }));
      if (x?.system !== sys || x.fn !== layer || x.row !== row) throw new Error('o teclado não informou o mapa de fábrica');
      fabrica[layer][row] = Array.from(x.keyCodes);
    }
  }
  // firmware antigo pode responder vazio: sem um mapa que pareça um teclado, não grava nada
  if (teclas.filter((k) => fabrica[0][k.row][k.col] > 1).length < teclas.length * 0.8) throw new Error('o teclado não informou o mapa de fábrica');
  return fabrica;
}

// Onde fica cada tecla da predefinição neste teclado. No de 61 teclas do MK60, a mesma linha e coluna; nos outros, a tecla que faz o mesmo de fábrica
// (a da Fn3 é a tecla Fn do teclado). As teclas a mais ficam como de fábrica na principal e na Fn1, e vazias na Fn2 e na Fn3.
async function montar(p, system) {
  const teclas = physicalKeys(), id = (r, c) => `${r}-${c}`, tem = new Set(teclas.map((k) => id(k.row, k.col)));
  const igual = teclas.length === p.base.length && p.base.every(([r, c]) => tem.has(id(r, c)));
  let onde = (r, c) => id(r, c), fab = null;
  if (!igual) {
    fab = await lerFabrica(system);
    const acha = (f) => { const k = teclas.find((x) => f(fab[0][x.row][x.col])); return k && id(k.row, k.col); }, m = new Map();
    for (const [r, c, v] of PRESETS.qwerty.base) m.set(id(r, c), v === 61699 ? acha((x) => x >= 61697 && x <= 61699) : acha((x) => x === v) ?? (v === 53 ? acha((x) => x === 41) : undefined));
    m.set('3-0', acha((x) => x === 57));
    onde = (r, c) => m.get(id(r, c));
  }
  const postas = new Set(p.base.map(([r, c]) => onde(r, c)));
  const camadas = [p.base, p.fn1, p.fn2, p.fn3].map((l) => new Map(l.map(([r, c, v]) => [onde(r, c), v]).filter(([k]) => k)));
  for (const { row, col } of teclas) for (let l = 0; l < 4; l++) {
    const k = id(row, col);
    if (!camadas[l].has(k)) camadas[l].set(k, fab && l < 2 && !postas.has(k) ? fab[l][row][col] : 0);
  }
  return { camadas, onde, teclas };
}

export async function aplicarPreset(id, onStep, system) {
  const p = PRESETS[id];
  if (!p) throw new Error('preset desconhecido');
  if (cru()) { onStep?.('Teclas de fábrica'); await restaurarTeclas(system, trocaDe(id)); return log(`Predefinição "${p.nome}" aplicada, sem as funções do patch.`); }
  const kb = store.kb, { camadas, onde, teclas } = await montar(p, system);
  const nomes = ['Camada principal', 'Camada Fn1', 'Camada Fn2', 'Camada Fn3'];
  for (let layer = 0; layer < 4; layer++) {
    onStep?.(nomes[layer]);
    for (const { row, col } of teclas) {
      const code = camadas[layer].get(`${row}-${col}`);
      await run('setKeyCode', () => kb.setKeyCode({ layer, row, col, keycode: code }));
      if (store.layers[layer]) store.layers[layer][row][col] = code;
    }
  }
  for (const x of p.mt) {
    const k = onde(x.row, x.col);
    if (!k) continue;
    onStep?.('Tap/hold');
    const [row, col] = k.split('-').map(Number), velha = store.advanced?.get(k);
    if (velha?.data?.row2 != null) { // era um par (SOCD ou RS): a outra metade não pode ficar sozinha
      await run('setHigherKeyNONE', () => kb.setHigherKeyNONE({ row: velha.data.row2, col: velha.data.col2, mode: 'NONE', data: { mode: 0 } }));
      store.advanced.delete(`${velha.data.row2}-${velha.data.col2}`);
    }
    if (x.modoFn && !madcat(MODOSFN)) { // sem os modos da Fn, a tecla é a Fn3 comum
      if (velha?.mode) await run('setHigherKeyNONE', () => kb.setHigherKeyNONE({ row, col, mode: 'NONE', data: { mode: 0 } }));
      store.advanced?.delete(k); continue;
    }
    await gravarMT({ row, col, data: structuredClone(x.data) });
    const r = await lerAvancada({ row, col });
    if (r?.mode) store.advanced?.set(k, r);
  }
  log(`Predefinição "${p.nome}" aplicada (principal, Fn1, Fn2, Fn3 e tap/hold).`);
}

// Teclas de fábrica, nas 4 camadas do perfil em uso. O firmware só tem "restaurar tudo" (02 01 com tipo 0; os outros tipos ele recusa
// com FF): por isso o app lê o mapa de fábrica do próprio teclado (03 06) e grava as teclas que estão diferentes.
// troca: letras de outro layout na camada principal (predefinição crua).
export async function restaurarTeclas(system, troca) {
  const kb = store.kb, teclas = physicalKeys(), fabrica = await lerFabrica(system);
  if (troca) for (const l of Object.values(fabrica[0])) l.forEach((v, i) => { l[i] = troca.get(v) ?? v; });

  const diferentes = async () => {
    const fora = [];
    for (let layer = 0; layer < 4; layer++) {
      const atual = await loadLayer(layer);
      for (const { row, col } of teclas) if (atual[row][col] !== fabrica[layer][row][col]) fora.push({ layer, row, col, keycode: fabrica[layer][row][col] });
    }
    return fora;
  };
  const mudar = await diferentes();
  for (const t of mudar) await run('setKeyCode', () => kb.setKeyCode(t));

  // o tap/hold das predefinições (Caps, Enter e a tecla da Fn3) sai junto; as funções avançadas que a pessoa criou ficam
  const daPredefinicao = new Set(PRESETS.qwerty.mt.map((x) => x.data.kcs.join()));
  for (const { row, col, mode, data } of (await loadAdvanced(true)).values()) {
    if (mode === 3 && !data?.duplo && daPredefinicao.has(data?.kcs?.join())) await run('setHigherKeyNONE', () => kb.setHigherKeyNONE({ row, col, mode: 'NONE', data: { mode: 0 } }));
  }
  await loadAdvanced(true);
  const faltou = await diferentes();
  if (faltou.length) throw new Error(`${faltou.length} teclas não mudaram`);
  log(`Teclas de fábrica ${troca ? 'com as letras da predefinição' : 'restauradas'} (${mudar.length} alteradas).`);
}
