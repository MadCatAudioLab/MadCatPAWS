// Presets de digitação: carregam uma disposição + camada Fn de uma vez na tela Teclas.
// Códigos retirados do perfil ColemakDH exportado do MK60 (22/12/2026). Funciona com o firmware oficial.
import { store, ROWS, physicalKeys } from './store.js';
import { run, log } from './ui.js';

// [row, col, keycode]. base = camada principal (fn0); fn1 = camada Fn1 (ao segurar o Caps).
export const PRESETS = {
  'colemak-dh': {
    nome: 'Colemak-DH',
    desc: 'Letras em Colemak-DH, Caps vira Fn1 (setas em IJKL, navegação, mouse e Ctrl+Z/X/C/V).',
    base: [[1,0,53],[1,1,30],[1,2,31],[1,3,32],[1,4,33],[1,5,34],[1,6,35],[1,7,36],[1,8,37],[1,9,38],[1,10,39],[1,11,45],[1,12,46],[1,13,42],[2,0,43],[2,1,20],[2,2,26],[2,3,9],[2,4,19],[2,5,5],[2,6,13],[2,7,15],[2,8,24],[2,9,28],[2,10,51],[2,11,47],[2,12,48],[2,13,49],[3,0,61697],[3,1,4],[3,2,21],[3,3,22],[3,4,23],[3,5,10],[3,6,16],[3,7,17],[3,8,8],[3,9,12],[3,10,18],[3,11,52],[3,13,40],[4,0,225],[4,2,27],[4,3,6],[4,4,7],[4,5,25],[4,6,29],[4,7,14],[4,8,11],[4,9,54],[4,10,55],[4,11,56],[4,13,229],[5,0,224],[5,1,227],[5,2,226],[5,6,44],[5,10,230],[5,11,101],[5,12,228],[5,13,61698]],
    fn1: [[1,1,58],[1,2,59],[1,3,60],[1,4,61],[1,5,62],[1,6,63],[1,7,64],[1,8,65],[1,9,66],[1,10,67],[1,11,68],[1,12,69],[1,13,72],[2,1,41],[2,2,18945],[2,3,17664],[2,4,17408],[2,5,18432],[2,6,75],[2,7,74],[2,8,82],[2,9,77],[2,10,76],[2,11,41],[2,12,73],[2,13,8594],[3,1,226],[3,2,19201],[3,3,225],[3,4,224],[3,5,18688],[3,6,78],[3,7,80],[3,8,81],[3,9,79],[3,10,42],[3,11,101],[3,13,70],[4,2,4381],[4,3,4379],[4,4,4358],[4,5,4377],[4,6,16640],[4,7,17152],[4,8,16896],[4,9,17920],[4,10,18176],[5,6,40],[5,10,57]],
  },
};

// grava a base (camada 0) e a Fn1 (camada 1) no teclado; a Fn1 fica limpa nas teclas que o preset não usa.
export async function aplicarPreset(id, onStep) {
  const p = PRESETS[id];
  if (!p) throw new Error('preset desconhecido');
  const kb = store.kb;
  const base = new Map(p.base.map(([r, c, v]) => [`${r}-${c}`, v]));
  const fn1 = new Map(p.fn1.map(([r, c, v]) => [`${r}-${c}`, v]));
  const reais = physicalKeys();

  onStep?.('Camada principal');
  for (const [key, v] of base) {
    const [row, col] = key.split('-').map(Number);
    await run('setKeyCode', () => kb.setKeyCode({ layer: 0, row, col, keycode: v }));
    if (store.layers[0]) store.layers[0][row][col] = v;
  }

  onStep?.('Camada Fn1');
  for (const { row, col } of reais) {
    const code = fn1.get(`${row}-${col}`) ?? 1; // 1 = transparente (cai na camada de baixo)
    await run('setKeyCode', () => kb.setKeyCode({ layer: 1, row, col, keycode: code }));
    if (store.layers[1]) store.layers[1][row][col] = code;
  }

  log(`Preset "${p.nome}" aplicado (${base.size} teclas na base, ${fn1.size} na Fn1).`);
}
