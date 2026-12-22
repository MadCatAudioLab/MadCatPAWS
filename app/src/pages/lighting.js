// Iluminação — mesma organização da tela /lighting oficial:
// teclado no topo (pintura por tecla com a "Cor personalizada"), abas de área,
// e três cartões: Cor personalizada | Modo de luz | Ajustes (liga/desliga, brilho, velocidade, presets).
import { h, run, log, slider, toggle, debounce, rgbToHex, hexToRgb } from '../ui.js';
import { colorWheel } from '../colorwheel.js';
import { createKeyboard, keyName } from '../keyboard.js';

const AREA_NAMES = ['Keyboard', 'Decorate1', 'Decorate2', 'Decorate3', 'Decorate4', 'Decorate5'];

export default {
  id: 'lighting',
  title: 'Iluminação RGB',
  async mount(root, { store }) {
    const { kb } = store;
    const layer0 = store.layers[0];

    let areas = [];
    try { areas = (await run('getLightingArea', () => kb.getLightingArea())).areas || []; } catch {}
    if (!areas.length) areas = [{ index: 0, count: 20 }];
    let lamp = 'SingleLighting';
    try { if ((await run('getDoubleLighting', () => kb.getDoubleLighting()))?.doubleLighting) lamp = 'DoubleLighting'; } catch {}

    const state = { areaIdx: 0, base: null, palette: [], sat: { R: 100, G: 100, B: 100 }, brush: '#ffffff', custom: [] };
    const area = () => AREA_NAMES[state.areaIdx] || 'Keyboard';
    const lampFor = () => (area() === 'Keyboard' ? lamp : 'SingleLighting');

    // ---- teclado com cores por tecla ----
    try { state.custom = await run('getLightingCustom', () => kb.getLightingCustom()); } catch { state.custom = []; }
    const cell = (k) => state.custom?.[k.row]?.[k.col];
    const board = createKeyboard({
      label: (k) => keyName(layer0?.[k.row]?.[k.col]),
      color: (k) => { const c = cell(k); return c?.isCustom ? rgbToHex(c) : null; },
      onClick: (k, e) => paint(k, e.button !== 2),
      onDrag: (k) => paint(k, true),
      onRightClick: (k) => paint(k, false),
    });
    const saveCustom = debounce(() => run('setLightingCustom', () => kb.setLightingCustom({ area: 'Keyboard', protocol: 'Custom', data: state.custom })), 150);
    function paint(k, on) {
      const c = cell(k);
      if (!c) return;
      Object.assign(c, on ? { ...hexToRgb(state.brush), isCustom: true } : { isCustom: false });
      board.refresh();
      saveCustom();
    }

    // ---- cartão 1: cor personalizada ----
    const pick = colorWheel({ value: state.brush, onInput: (hex) => setBrush(hex) });
    const inR = h('input', { type: 'number', min: 0, max: 255, class: 'num' });
    const inG = h('input', { type: 'number', min: 0, max: 255, class: 'num' });
    const inB = h('input', { type: 'number', min: 0, max: 255, class: 'num' });
    const inHex = h('input', { type: 'text', maxlength: 7, style: { width: '120px' } });
    const byte = (i) => Math.max(0, Math.min(255, Math.round(+i.value) || 0));
    const setBrush = (hex) => {
      state.brush = hex;
      const { R, G, B } = hexToRgb(hex);
      pick.set(hex); inR.value = R; inG.value = G; inB.value = B; inHex.value = hex;
    };
    [inR, inG, inB].forEach((i) => i.addEventListener('change', () => setBrush(rgbToHex({ R: byte(inR), G: byte(inG), B: byte(inB) }))));
    inHex.addEventListener('change', () => /^#?[0-9a-f]{6}$/i.test(inHex.value) && setBrush('#' + inHex.value.replace('#', '').toLowerCase()));
    setBrush(state.brush);
    const clearAll = () => {
      state.custom.forEach((row) => row.forEach((c) => (c.isCustom = false)));
      board.refresh();
      saveCustom();
    };

    // ---- cartão 2: modos ----
    const modeGrid = h('div', { class: 'modes' });

    // ---- cartão 3: ajustes ----
    const swOpen = toggle({ label: 'Luz ligada', onChange: (v) => setBase({ open: v ? 'Open' : 'Close' }) });
    const swUp = toggle({ label: 'Luz superior', onChange: () => setDouble() });
    const swDown = toggle({ label: 'Luz inferior', onChange: () => setDouble() });
    const sLum = slider({ label: 'Brilho', onChange: (v) => setBase({ luminance: v }) });
    const sSpeed = slider({ label: 'Velocidade', onChange: (v) => setBase({ speed: v }) });
    const presets = h('div', { class: 'presets' });
    const sats = ['R', 'G', 'B'].map((ch) => slider({ label: ch, onChange: (v) => setSat(ch, v) }));
    const tabs = h('div', { class: 'area-tabs' },
      areas.map((a, i) => h('button', { class: 'ghost', 'data-i': i, onClick: () => selectArea(i) }, i === 0 ? 'Teclado principal' : `Decorativa ${i}`)),
    );

    root.append(
      h('div', { class: 'panel top-panel' }, h('div', { class: 'left' }), board.el, h('div', { class: 'right' })),
      h('div', { class: 'panel' },
        h('div', { class: 'center', style: { marginBottom: '16px' } }, tabs),
        h('div', { class: 'cards light-cards' },
          h('div', { class: 'card' },
            h('h3', {}, 'Cor personalizada'),
            pick,
            h('div', { class: 'rgbrow' }, h('span', {}, 'RGB'), h('b', { style: { color: '#f55' } }, 'R'), inR, h('b', { style: { color: '#5d5' } }, 'G'), inG, h('b', { style: { color: '#59f' } }, 'B'), inB),
            h('div', { class: 'rgbrow' }, h('span', {}, 'HEX'), inHex),
            h('p', { class: 'muted small' }, 'Clique/arraste nas teclas para pintar; botão direito apaga.'),
            h('button', { class: 'ghost', onClick: clearAll }, 'Limpar'),
          ),
          h('div', { class: 'card' }, h('h3', {}, 'Modo de luz'), modeGrid),
          h('div', { class: 'card' },
            h('h3', {}, 'Ajustes'),
            lamp === 'DoubleLighting' ? h('div', { class: 'row' }, swUp, swDown) : swOpen,
            sLum, sSpeed,
            presets,
            h('details', {}, h('summary', {}, 'Saturação'), sats),
          ),
        ),
      ),
    );

    // ---- comandos ----
    async function setBase(patch) {
      if (!state.base) return;
      Object.assign(state.base, patch);
      const { open, mode, luminance, speed, direction, selectStaticColor } = state.base;
      await run('setLightingBase', () => kb.setLightingBase({ area: area(), config: 'Base', lamp: lampFor(), data: { open, mode, luminance, speed, direction, selectStaticColor } }, lampFor()));
      render();
    }
    function setDouble() {
      const up = swUp.querySelector('input').checked, down = swDown.querySelector('input').checked;
      return setBase({ open: up && down ? 'Open' : up ? 'OpenUp' : down ? 'OpenDown' : 'Close' });
    }
    async function setPaletteColor(i, hex) {
      state.palette[i] = hex;
      await run('setLightingPalette', () => kb.setLightingPalette({ area: area(), config: 'Palette', data: { staticColors: state.palette.map(hexToRgb) } }));
      await setBase({ selectStaticColor: i });
    }
    async function setSat(ch, v) {
      state.sat[ch] = v;
      await run('setLightingColorCorrection', () => kb.setLightingColorCorrection({ area: area(), config: 'ColorCorrection', data: state.sat }));
    }
    async function selectArea(i) {
      state.areaIdx = i;
      try { state.base = await run('getLightingBase', () => kb.getLightingBase({ area: area(), config: 'Base' }, lampFor())); } catch { state.base = null; }
      try { state.palette = ((await run('getLightingPalette', () => kb.getLightingPalette({ area: area(), config: 'Palette' })))?.staticColors || []).map(rgbToHex); } catch { state.palette = []; }
      try { const c = await run('getLightingColorCorrection', () => kb.getLightingColorCorrection({ area: area(), config: 'ColorCorrection' })); state.sat = { R: c.R, G: c.G, B: c.B }; } catch {}
      render();
    }
    function render() {
      tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.i === state.areaIdx));
      const b = state.base;
      if (!b) return;
      const count = areas[state.areaIdx]?.count || 20;
      modeGrid.replaceChildren(...Array.from({ length: count }, (_, m) =>
        h('button', { class: 'mode' + (b.mode === m ? ' on' : ''), onClick: () => setBase({ mode: m }) }, `L${m + 1}`)));
      swOpen.set(b.open !== 'Close');
      swUp.set(b.open === 'Open' || b.open === 'OpenUp');
      swDown.set(b.open === 'Open' || b.open === 'OpenDown');
      sLum.set(b.luminance);
      sSpeed.set(b.speed);
      presets.replaceChildren(...state.palette.map((hex, i) => {
        const p = h('input', { type: 'color', value: hex, onChange: (e) => setPaletteColor(i, e.target.value) });
        return h('div', { class: 'preset' + (b.selectStaticColor === i ? ' on' : ''), onClick: (e) => { if (e.target !== p) setBase({ selectStaticColor: i }); } },
          i === 0 ? h('span', { class: 'rainbow' }) : p, h('span', {}, `Preset ${i + 1}`));
      }));
      sats.forEach((s, i) => s.set(state.sat['RGB'[i]]));
    }
    await selectArea(0);

    // acompanha mudanças feitas no próprio teclado (Fn + teclas de luz)
    const onEvent = (ev) => {
      if (ev.type === 'lightingBase' && ev.data?.area === area()) { state.base = { ...state.base, ...ev.data }; render(); }
      if (ev.type === 'lightingPalette' && ev.data?.staticColors) { state.palette = ev.data.staticColors.map(rgbToHex); render(); }
    };
    store.listeners.add(onEvent);
    return () => store.listeners.delete(onEvent);
  },
};
