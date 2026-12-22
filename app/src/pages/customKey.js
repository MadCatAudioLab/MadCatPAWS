// Teclas (customKey) — mesma organização da tela /customKey oficial:
// camadas (Principal, Fn1..Fn3) | teclado | Restaurar / WIN / MAC
// embaixo: categorias + seletor de teclas com busca.
import { h, run, log } from '../ui.js';
import { createKeyboard, keyName, combine, isCombine, MODS } from '../keyboard.js';
import { keyMap, keysByType } from '../keymap.js';
import { fullKeyboard } from '../keypicker.js';
import { loadLayer, loadAdvanced } from '../store.js';
import { PRESETS, aplicarPreset } from '../presets.js';
import { icon } from '../icons.js';

export const LAYERS = ['Camada principal', 'Camada Fn1', 'Camada Fn2', 'Camada Fn3'];
const FN_KEYS = [61696, 61697, 61698, 61699];
const CATS = [
  ['basic', 'Básico'],
  ['special', 'Especial'],
  ['media', 'Mídia'],
  ['light', 'Iluminação'],
  ['control', 'Controle'],
  ['mouse', 'Mouse'],
  ['macro', 'Macro'],
  ['combine', 'Combine'],
];

export default {
  id: 'customKey',
  title: 'Teclas',
  async mount(root, { store }) {
    const { kb } = store;
    let layer = 0;
    let target = null; // tecla física selecionada
    let cat = 'basic';
    let system = 'WIN';
    let mods = 1, comboKey = 0; // aba Combine
    try { system = (await run('getSystemType', () => kb.getSystemType())).key || 'WIN'; } catch {}

    const codeAt = (k) => store.layers[layer]?.[k.row]?.[k.col];
    const board = createKeyboard({
      label: (k) => { const c = codeAt(k); return c === 1 ? '△' : keyName(c); },
      onClick: (k) => {
        target = k; board.setActive(k);
        const c = codeAt(k);
        if (cat === 'combine' && isCombine(c)) { mods = (c >> 8) & 15; comboKey = c & 0xff; renderPicker(); }
      },
    });

    const layerBtns = LAYERS.map((t, i) => h('button', { class: 'ghost side-btn' + (i === 0 ? ' on' : ''), onClick: () => selectLayer(i) }, t));
    const sysBtns = ['WIN', 'MAC'].map((s) => h('button', { class: 'ghost side-btn' + (s === system ? ' on' : ''), onClick: () => setSystem(s) }, s));
    const catBtns = CATS.map(([key, t]) => h('button', { class: 'ghost' + (key === cat ? ' on' : ''), onClick: () => { cat = key; catBtns.forEach((b, i) => b.classList.toggle('on', CATS[i][0] === cat)); renderPicker(); } }, t));
    const search = h('input', { type: 'text', placeholder: 'Buscar tecla', style: { width: '260px' } });
    search.addEventListener('input', () => renderPicker());
    const picker = h('div', { class: 'picker' });

    root.append(
      h('div', { class: 'panel top-panel' },
        h('div', { class: 'left' }, layerBtns),
        board.el,
        h('div', { class: 'right' },
          ...Object.keys(PRESETS).map((id) => h('button', { class: 'ghost side-btn', title: PRESETS[id].desc, onClick: () => applyPreset(id) }, icon('Keyboard'), PRESETS[id].nome)),
          h('button', { class: 'ghost side-btn', onClick: restore }, icon('RotateCcw'), 'Restaurar'),
          sysBtns,
        ),
      ),
      h('div', { class: 'panel bottom-panel' },
        h('div', { class: 'subtabs' }, catBtns),
        h('div', { class: 'content' },
          h('div', { class: 'picker-head' }, h('h3', {}, 'Todas as teclas'), search),
          picker,
        ),
      ),
    );
    renderPicker();

    async function selectLayer(i) {
      layer = i;
      layerBtns.forEach((b, j) => b.classList.toggle('on', j === i));
      if (!store.layers[i]) await loadLayer(i);
      board.refresh();
    }

    async function assign(code) {
      if (!target) return log('Selecione primeiro uma tecla no teclado de cima.');
      const { row, col } = target;
      await run('setKeyCode', () => kb.setKeyCode({ layer, row, col, keycode: code }));
      store.layers[layer][row][col] = code;
      // teclas Fn: camadas acima ficam "transparentes" (1), como no webdriver oficial
      if (FN_KEYS.includes(code)) {
        for (let l = layer + 1; l < 4; l++) {
          await run('setKeyCode', () => kb.setKeyCode({ layer: l, row, col, keycode: 1 }));
          if (store.layers[l]) store.layers[l][row][col] = 1;
        }
      }
      log(`Camada ${layer}, tecla ${row}-${col} = ${keyName(code)}`);
      board.refresh();
    }

    async function applyPreset(id) {
      const p = PRESETS[id];
      if (!confirm(`Carregar o preset "${p.nome}"?\n\n${p.desc}\n\nIsto substitui a camada principal e a Fn1. Exporte seu perfil antes se quiser poder voltar.`)) return;
      try {
        await aplicarPreset(id, (s) => log('Preset:', s));
        store.layers = {};
        await loadLayer(0);
        await selectLayer(0);
        log(`Preset "${p.nome}" carregado. Teste a digitação.`);
      } catch (e) { log('Preset interrompido:', String(e?.message || e)); alert('Não foi possível aplicar o preset por completo. Veja o log e tente de novo.'); }
    }

    async function restore() {
      if (!confirm('Restaurar o layout padrão de todas as camadas?')) return;
      await run('GFSRestore', () => kb.GFSRestore('Layout'));
      store.layers = {};
      await loadLayer(0);
      await selectLayer(layer);
    }

    async function setSystem(s) {
      await run('setSystemType', () => kb.setSystemType(s));
      system = s;
      sysBtns.forEach((b) => b.classList.toggle('on', b.textContent === s));
      store.layers = {};
      await loadLayer(0);
      await selectLayer(layer);
    }

    // modificadores + uma tecla, gravados como um único keycode
    function renderCombine() {
      picker.append(
        h('div', { class: 'row tight combine' },
          MODS.map(([bit, n]) => h('button', { class: 'ghost' + (mods & bit ? ' on' : ''), onClick: () => { mods ^= bit; renderPicker(); } }, n)),
          h('span', { class: 'muted' }, '+'), h('span', { class: 'macro-tag' }, comboKey ? keyName(comboKey) : 'Escolha a tecla abaixo'),
          h('button', { disabled: !mods || !comboKey, onClick: applyCombine }, 'Aplicar na tecla')),
        fullKeyboard((c) => { if (c >= 224) { mods ^= 1 << ((c - 224) % 4); } else comboKey = c; renderPicker(); }));
    }
    async function applyCombine() {
      if (!target) return log('Selecione primeiro uma tecla no teclado de cima.');
      const adv = await loadAdvanced();
      if (adv.has(`${target.row}-${target.col}`)) return log('Esta tecla tem uma função avançada. Remova-a em Teclas avançadas antes de usar o Combine.');
      await assign(combine(mods, comboKey));
    }

    function renderPicker() {
      const q = search.value.trim().toLowerCase();
      picker.replaceChildren();
      if (cat === 'basic' && !q) { picker.append(fullKeyboard(assign)); return; }
      if (cat === 'combine' && !q) { renderCombine(); return; }
      const codes = q
        ? Object.keys(keyMap).map(Number).filter((c) => `${keyMap[c].n} ${keyMap[c].c || ''}`.toLowerCase().includes(q))
        : keysByType[cat] || [];
      picker.append(h('div', { class: 'keygrid' }, codes.map((c) =>
        h('button', { class: 'keybtn', title: keyMap[c]?.c || '', onClick: () => assign(c) }, keyName(c)))));
    }
  },
};
