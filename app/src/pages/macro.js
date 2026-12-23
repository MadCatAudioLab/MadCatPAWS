// Macro — mesma organização da tela /macro oficial:
// camadas | teclado (atribuir macro a uma tecla)
// embaixo: Lista de macros (M0..M15) | Ajuste do macro (modo) | Gravação
import { rotulo } from '../rotulo.js';
import { h, run, log, toggle } from '../ui.js';
import { createKeyboard, keyName } from '../keyboard.js';
import { loadLayer } from '../store.js';
import { codeToHid } from '../hidcodes.js';
import { LAYERS } from './customKey.js';

const MACRO_BASE = 62720; // M0
const MODES = [
  'Clique: repete N vezes; novo clique: ignorado',
  'Clique: repete N vezes; novo clique: reinicia',
  'Clique: repete N vezes; novo clique: para na hora',
  'Clique: repete N vezes; novo clique: para após o atual',
  'Segurar: repete; soltar: para na hora',
  'Segurar: repete; soltar: para após o atual',
];

export default {
  id: 'macro',
  title: 'Macro',
  async mount(root, { store }) {
    const { kb } = store;
    let layer = 0;
    let target = null;
    let cur = 0;
    let count = 16;
    try { count = (await run('getMacroSpaceInfo', () => kb.getMacroSpaceInfo())).macroCount || 16; } catch {}
    const macros = []; // {mode, repNum, actions:[{status,delay,keyCode}]}

    const codeAt = (k) => store.layers[layer]?.[k.row]?.[k.col];
    const board = createKeyboard({
      label: (k) => rotulo(k, layer),
      onClick: (k) => { target = k; board.setActive(k); },
    });
    const layerBtns = LAYERS.map((t, i) => h('button', { class: 'ghost side-btn' + (i === 0 ? ' on' : ''), onClick: () => selectLayer(i) }, t));

    const list = h('div', { class: 'macro-list' });
    const keySel = h('span', { class: 'macro-tag' });
    const modeBox = h('div', { class: 'grid-btns' });
    const recBox = h('div', { class: 'rec-list' });
    const useDelay = toggle({ label: 'Atraso fixo', value: false, onChange: () => {} });
    const delayIn = h('input', { type: 'number', value: 10, min: 0, max: 32767, class: 'num' });
    const recBtn = h('button', { onClick: toggleRec }, 'Iniciar gravação');

    root.append(
      h('div', { class: 'panel top-panel' }, h('div', { class: 'left' }, layerBtns), board.el,
        h('div', { class: 'right' }, h('button', { class: 'side-btn', onClick: assignToKey }, 'Atribuir macro à tecla'))),
      h('div', { class: 'panel cards macro-cards' },
        h('div', { class: 'card' }, h('h3', {}, 'Lista de macros'), list),
        h('div', { class: 'card' }, h('h3', {}, 'Ajuste do macro'),
          h('div', { class: 'rgbrow' }, 'Macro selecionado', keySel),
          h('p', {}, 'Modo do macro'), modeBox),
        h('div', { class: 'card rec' }, h('h3', {}, 'Gravação do macro'), recBox,
          h('div', { class: 'rec-foot' }, useDelay, delayIn, h('span', { class: 'muted' }, 'ms'), recBtn,
            h('button', { class: 'ghost', onClick: save }, 'Salvar'),
            h('button', { class: 'ghost', onClick: () => { macros[cur].actions = []; renderRec(); } }, 'Limpar'))),
      ),
    );

    // lê todos os macros
    for (let i = 0; i < count; i++) {
      if (!list.isConnected) return; // tela trocada: para de ler
      const m = { mode: 0, repNum: 1, actions: [] };
      try {
        const md = await run('getMacroMode', () => kb.getMacroMode({ macroId: i }));
        m.mode = md.mode; m.repNum = md.repNum || 1;
        for (let off = 0; off < Math.ceil((md.actNum || 0) / 15); off++) {
          const d = await run('getMacroData', () => kb.getMacroData({ macroId: i, offset: off }));
          m.actions.push(...d.macros);
        }
        m.actions = m.actions.slice(0, md.actNum);
      } catch {}
      macros.push(m);
    }
    renderList(); renderMode(); renderRec();

    function renderList() {
      list.replaceChildren(...macros.map((m, i) =>
        h('button', { class: 'mbtn' + (i === cur ? ' on' : '') + (m.actions.length ? ' has' : ''), onClick: () => { cur = i; renderList(); renderMode(); renderRec(); } }, `M${i}`)));
      keySel.textContent = `Macro${cur}`;
    }
    function renderMode() {
      const m = macros[cur];
      modeBox.replaceChildren(...MODES.map((t, i) => {
        const rep = h('input', { type: 'number', min: 1, max: 255, value: m.repNum, class: 'num', onClick: (e) => e.stopPropagation(), onChange: (e) => { m.repNum = Math.max(1, +e.target.value || 1); } });
        return h('div', { class: 'mode-opt' + (m.mode === i ? ' on' : ''), onClick: () => { m.mode = i; renderMode(); } }, h('span', {}, t), m.mode === i && i < 4 ? rep : null);
      }));
    }
    function renderRec() {
      const acts = macros[cur].actions;
      recBox.replaceChildren(acts.length
        ? h('div', { class: 'acts' }, acts.map((a, i) => h('div', { class: 'act' },
            h('span', { class: a.status ? 'down' : 'up' }, a.status ? '↓' : '↑'), h('b', {}, keyName(a.keyCode)),
            h('input', { type: 'number', class: 'num', value: a.delay, onChange: (e) => (a.delay = +e.target.value || 0) }), h('span', { class: 'muted' }, 'ms'),
            h('button', { class: 'icon-btn', onClick: () => { acts.splice(i, 1); renderRec(); } }, '✕'))))
        : h('p', { class: 'muted center' }, 'Clique em "Iniciar gravação" e pressione as teclas no seu teclado.'));
    }

    // gravação pelo navegador
    let recording = false, last = 0;
    const onKey = (e) => {
      const code = codeToHid(e.code);
      if (!code || e.repeat) return;
      e.preventDefault();
      const now = performance.now();
      const acts = macros[cur].actions;
      if (acts.length) acts[acts.length - 1].delay = useDelay.querySelector('input').checked ? +delayIn.value : Math.min(32767, Math.round(now - last));
      acts.push({ status: e.type === 'keydown' ? 1 : 0, delay: +delayIn.value || 10, keyCode: code });
      last = now;
      renderRec();
    };
    function toggleRec() {
      recording = !recording;
      recBtn.textContent = recording ? 'Parar gravação' : 'Iniciar gravação';
      recBtn.classList.toggle('danger', recording);
      if (recording) { last = performance.now(); window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true); }
      else { window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true); }
    }

    async function save() {
      if (recording) toggleRec();
      const m = macros[cur];
      const acts = m.actions;
      for (let off = 0; off < Math.ceil(acts.length / 15); off++) {
        await run('setMacroData', () => kb.setMacroData({ macroId: cur, offset: off, actions: acts.slice(off * 15, off * 15 + 15) }));
      }
      await run('setMacroMode', () => kb.setMacroMode({ macroId: cur, actNum: acts.length, repNum: m.repNum, mode: m.mode, valid: acts.length ? 1 : 0 }));
      log(`Macro M${cur} salvo (${acts.length} ações).`);
      renderList();
    }

    async function assignToKey() {
      if (!target) return log('Selecione uma tecla no teclado de cima.');
      const code = MACRO_BASE + cur;
      await run('setKeyCode', () => kb.setKeyCode({ layer, row: target.row, col: target.col, keycode: code }));
      store.layers[layer][target.row][target.col] = code;
      board.refresh();
      log(`M${cur} atribuído à tecla ${target.row}-${target.col} (camada ${layer}).`);
    }

    async function selectLayer(i) {
      layer = i;
      layerBtns.forEach((b, j) => b.classList.toggle('on', j === i));
      if (!store.layers[i]) await loadLayer(i);
      board.refresh();
    }

    return () => { if (recording) toggleRec(); };
  },
};
