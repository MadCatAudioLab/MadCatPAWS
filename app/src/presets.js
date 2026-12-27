// Presets de digitação: carregam uma disposição + camada Fn de uma vez na tela Teclas.
// Códigos retirados do perfil ColemakDH exportado do MK60 pelo Victor (o arquivo de 23/12/2026, com a Fn2). Funciona com o firmware oficial; com o modificado, leva também o MT do Caps.
import { store, physicalKeys, loadLayer, loadAdvanced } from './store.js';
import { run, log } from './ui.js';
import { gravarMT, lerAvancada } from './taphold.js';
import { madcat } from './chave.js';
import { TAPHOLD } from './pawsluz.js';

// [row, col, keycode]. base = camada principal (fn0); fn1 = camada Fn1 (ao segurar o Caps); fn2 = camada Fn2 (última tecla).
export const PRESETS = {
  'colemak-dh': {
    nome: 'Colemak-DH',
    desc: 'Letras em Colemak-DH, Caps vira Fn1 (setas em IJKL, navegação, mouse e Ctrl+Z/X/C/V). Fn2, na última tecla: perfis em 1 a 4, liga ou desliga a luz, volume e mídia.',
    base: [[1,0,53],[1,1,30],[1,2,31],[1,3,32],[1,4,33],[1,5,34],[1,6,35],[1,7,36],[1,8,37],[1,9,38],[1,10,39],[1,11,45],[1,12,46],[1,13,42],[2,0,43],[2,1,20],[2,2,26],[2,3,9],[2,4,19],[2,5,5],[2,6,13],[2,7,15],[2,8,24],[2,9,28],[2,10,51],[2,11,47],[2,12,48],[2,13,49],[3,0,61697],[3,1,4],[3,2,21],[3,3,22],[3,4,23],[3,5,10],[3,6,16],[3,7,17],[3,8,8],[3,9,12],[3,10,18],[3,11,52],[3,13,40],[4,0,225],[4,2,27],[4,3,6],[4,4,7],[4,5,25],[4,6,29],[4,7,14],[4,8,11],[4,9,54],[4,10,55],[4,11,56],[4,13,229],[5,0,224],[5,1,227],[5,2,226],[5,6,44],[5,10,230],[5,11,101],[5,12,228],[5,13,61698]],
    fn1: [[1,1,58],[1,2,59],[1,3,60],[1,4,61],[1,5,62],[1,6,63],[1,7,64],[1,8,65],[1,9,66],[1,10,67],[1,11,68],[1,12,69],[1,13,72],[2,1,41],[2,2,18945],[2,3,17664],[2,4,17408],[2,5,18432],[2,6,75],[2,7,74],[2,8,82],[2,9,77],[2,10,76],[2,11,41],[2,12,73],[2,13,8594],[3,1,226],[3,2,19201],[3,3,225],[3,4,224],[3,5,18688],[3,6,78],[3,7,80],[3,8,81],[3,9,79],[3,10,42],[3,11,101],[3,13,70],[4,2,4381],[4,3,4379],[4,4,4358],[4,5,4377],[4,6,16640],[4,7,17152],[4,8,16896],[4,9,17920],[4,10,18176],[5,6,40],[5,10,57]],
    fn2: [[1,1,61957],[1,2,61958],[1,3,61959],[1,4,61960],[2,13,62215],[4,9,8426],[4,10,8425],[4,11,8418],[5,10,8374],[5,11,8397],[5,12,8373]],
    // só com o tap/hold do firmware modificado e a chave MadCat ligada; sem ele, a tecla fica com a função da base (Fn1)
    mt: [{ row: 3, col: 0, data: { kcs: [57, 61697], time: 100, duplo: 0, espera: 100, outra: true } }],
    descMt: 'Tocar o Caps continua sendo Caps Lock; segurar abre a Fn1.',
  },
};

// QWERTY com as mesmas Fn1, Fn2 e Caps do Colemak-DH (pedido do Victor): só as letras e o ; mudam de lugar.
const QWERTY = { 2: [20, 26, 8, 21, 23, 28, 24, 12, 18, 19], 3: [4, 22, 7, 9, 10, 11, 13, 14, 15, 51], 4: [null, 29, 27, 6, 25, 5, 17, 16] }; // por linha, a partir da coluna 1
PRESETS.qwerty = {
  ...PRESETS['colemak-dh'],
  nome: 'QWERTY',
  desc: PRESETS['colemak-dh'].desc.replace('Letras em Colemak-DH', 'Letras em QWERTY'),
  base: PRESETS['colemak-dh'].base.map(([r, c, k]) => [r, c, QWERTY[r]?.[c - 1] ?? k]),
};

export const ORDEM = ['qwerty', 'colemak-dh']; // como aparecem na aba: QWERTY à esquerda (Victor, 27/12/2026)
export const descPreset = (id) => [PRESETS[id].desc, madcat(TAPHOLD) && PRESETS[id].descMt].filter(Boolean).join('\n');

// grava a base (camada 0), a Fn1 e a Fn2 no teclado; as duas Fn ficam limpas nas teclas que o preset não usa. A Fn3 não é tocada.
export async function aplicarPreset(id, onStep) {
  const p = PRESETS[id];
  if (!p) throw new Error('preset desconhecido');
  const kb = store.kb;
  const grava = async (layer, row, col, code) => {
    await run('setKeyCode', () => kb.setKeyCode({ layer, row, col, keycode: code }));
    if (store.layers[layer]) store.layers[layer][row][col] = code;
  };

  onStep?.('Camada principal');
  for (const [row, col, code] of p.base) await grava(0, row, col, code);

  for (const [layer, teclas] of [[1, p.fn1], [2, p.fn2]]) {
    onStep?.(`Camada Fn${layer}`);
    const mapa = new Map(teclas.map(([r, c, v]) => [`${r}-${c}`, v]));
    for (const { row, col } of physicalKeys()) await grava(layer, row, col, mapa.get(`${row}-${col}`) ?? 1); // 1 = transparente (cai na camada de baixo)
  }

  if (madcat(TAPHOLD)) for (const x of p.mt ?? []) {
    onStep?.('Tap/hold');
    const id = `${x.row}-${x.col}`, velha = store.advanced?.get(id)?.data;
    if (velha?.row2 != null) { // era um par (SOCD ou RS): a outra metade não pode ficar sozinha
      await run('setHigherKeyNONE', () => kb.setHigherKeyNONE({ row: velha.row2, col: velha.col2, mode: 'NONE', data: { mode: 0 } }));
      store.advanced.delete(`${velha.row2}-${velha.col2}`);
    }
    await gravarMT(structuredClone(x));
    const r = await lerAvancada({ row: x.row, col: x.col });
    if (r?.mode) store.advanced?.set(id, r);
  }

  log(`Preset "${p.nome}" aplicado (${p.base.length} teclas na base, ${p.fn1.length} na Fn1, ${p.fn2.length} na Fn2).`);
}

// Teclas de fábrica, nas 4 camadas do perfil em uso. O firmware só tem "restaurar tudo" (02 01 com tipo 0; os outros tipos ele recusa
// com FF): por isso o app lê o mapa de fábrica do próprio teclado (03 06) e grava as teclas que estão diferentes.
export async function restaurarTeclas(system) {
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

  // o tap/hold que as predefinições põem no Caps faz parte delas; as funções avançadas que a pessoa criou ficam
  for (const { row, col, data } of Object.values(PRESETS).flatMap((p) => p.mt ?? [])) {
    const x = await lerAvancada({ row, col });
    if (x?.mode !== 3 || data.kcs.some((c, i) => x.data?.kcs?.[i] !== c)) continue;
    await run('setHigherKeyNONE', () => kb.setHigherKeyNONE({ row, col, mode: 'NONE', data: { mode: 0 } }));
  }
  await loadAdvanced(true);
  const faltou = await diferentes();
  if (faltou.length) throw new Error(`${faltou.length} teclas não mudaram`);
  log(`Teclas de fábrica restauradas (${mudar.length} alteradas).`);
}
