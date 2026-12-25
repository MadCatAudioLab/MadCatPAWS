// desenho do teclado a partir do layout físico informado pelo próprio teclado
import { h } from './ui.js';
import { physicalKeys } from './store.js';
import { keyMap } from './keymap.js';

// Combine: 0x1000 | modificadores << 8 | tecla (ver docs/protocolo-hid.md)
export const MODS = [[1, 'Ctrl'], [2, 'Shift'], [4, 'Alt'], [8, 'Win']];
export const combine = (mods, key) => 0x1000 | (mods << 8) | key;
export const isCombine = (code) => code >= 0x1000 && code < 0x2000 && !keyMap[code];
export const keyName = (code) => {
  if (code == null || code < 0) return '';
  if (keyMap[code]) return keyMap[code].n;
  if (code > 0xf110 && code < 0xf124 && (code & 15) > 0 && (code & 15) < 4) return `Fn${code & 15} ${code < 0xf120 ? 'one-shot' : 'toggle'}`; // toque de uma Fn com modo (modofn.js)
  if (!isCombine(code)) return `0x${code.toString(16)}`;
  const names = MODS.filter(([bit]) => (code >> 8) & bit).map(([, n]) => n);
  if (code & 0xff) names.push(keyName(code & 0xff));
  return names.join('+');
};

/**
 * opts:
 *  label(key) -> texto da tecla
 *  badge(key) -> texto pequeno no canto (ex.: curso)
 *  color(key) -> cor de fundo (iluminação)
 *  info(key) -> { topo, pe, classe } textos em cima e embaixo da tecla (calibração), ou null
 *  cantos(key) -> [cima à direita, baixo à esquerda, baixo à direita], números do acionamento (Performance)
 *  classe(key) -> classes extras da tecla, separadas por espaço
 *  dica(key) -> { titulo, linhas } do balão que aparece com o mouse parado (balao.js)
 *  selectable: permite seleção múltipla (clique/arrastar)
 *  arrasta() -> true quando arrastar move a função da tecla (arrastar.js), em vez de selecionar várias
 *  onSelect(selectedKeys)
 *  onClick(key)
 */
export function createKeyboard(opts = {}) {
  const U = opts.unit || 56;
  const keys = physicalKeys();
  const W = Math.max(...keys.map((k) => k.x + k.w)), H = Math.max(...keys.map((k) => k.y + k.h));
  const board = h('div', { class: 'kb', style: { width: `${W * U}px`, height: `${H * U}px` } });
  const selected = new Set();
  const els = new Map(), partes = new Map(); // tecla -> elemento; tecla -> textos dela
  const escreve = (el, t) => { t = String(t); if (el && el.dito !== t) el.textContent = el.dito = t; };
  let dragging = false;

  const id = (k) => `${k.row}-${k.col}`;
  const emit = () => opts.onSelect?.(keys.filter((k) => selected.has(id(k))));
  const toggle = (k, force) => {
    const i = id(k);
    const on = force ?? !selected.has(i);
    on ? selected.add(i) : selected.delete(i);
    els.get(i).classList.toggle('sel', on);
  };

  for (const k of keys) {
    const el = h('div', {
      class: 'key' + (k.ratio === 12 ? ' redonda' : ''), // 12 = knob nos Sparklink v2
      style: { left: `${k.x * U}px`, top: `${k.y * U}px`, width: `${k.w * U - 4}px`, height: `${k.h * U - 4}px` },
    }, h('span', { class: 'lbl' }), h('span', { class: 'badge' }), opts.info ? [h('span', { class: 'topo' }), h('span', { class: 'pe' })] : null,
      opts.cantos ? ['c1', 'c2', 'c3'].map((c) => h('span', { class: `canto ${c}` })) : null);
    el.dataset.rc = id(k);
    if (opts.dica) el.dica = () => opts.dica(k);
    el.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (opts.selectable) { dragging = !selected.has(id(k)); toggle(k, dragging); emit(); }
      opts.onClick?.(k, e);
    });
    el.addEventListener('mouseenter', (e) => {
      if (opts.selectable && e.buttons === 1 && !opts.arrasta?.()) { toggle(k, dragging); emit(); }
      if (e.buttons === 1) opts.onDrag?.(k, e);
    });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); opts.onRightClick?.(k); });
    els.set(id(k), el);
    partes.set(id(k), { lbl: el.querySelector('.lbl'), badge: el.querySelector('.badge'), topo: el.querySelector('.topo'), pe: el.querySelector('.pe'), cantos: [...el.querySelectorAll('.canto')], classe: '', fundo: '' });
    board.append(el);
  }

  // dois números longos embaixo (ex.: RT de 0,001 mm) não cabem lado a lado: diminui a letra só nessa tecla
  function encolher(p, largura) {
    const [, a, b] = p.cantos.map((e) => e.dito || ''), em = [...a + b].reduce((s, x) => s + (/\d/.test(x) ? 0.63 : 0.3), 0);
    const px = a && b ? Math.min(9, Math.floor((largura - 4 - 2 - 4 - 3) / em * 10) / 10) : 9; // 4 vão entre teclas, 2 borda, 4 margens, 3 entre os números
    if (p.letra === px) return;
    p.letra = px;
    p.cantos.forEach((e, i) => { if (!i) return; e.style.fontSize = px < 9 ? `${px}px` : ''; e.classList.toggle('justo', px < 9); });
  }

  const api = {
    el: h('div', { class: 'kb-wrap' }, board),
    keys,
    // chamado a cada quadro nas leituras ao vivo: só mexe no que mudou
    refresh() {
      for (const k of keys) {
        const p = partes.get(id(k));
        escreve(p.lbl, opts.label ? opts.label(k) : '');
        p.lbl.classList.toggle('car', /^[¡-ÿ€‚-…†-•‘-›™ŒœŠšŽžŸƒ–—]$/.test(p.lbl.textContent)); // º e ª são miúdos demais no tamanho comum
        escreve(p.badge, opts.badge ? opts.badge(k) ?? '' : '');
        if (opts.classe) { const c = opts.classe(k) || ''; if (p.extras !== c) { const l = els.get(id(k)).classList; if (p.extras) l.remove(...p.extras.split(' ')); if (c) l.add(...c.split(' ')); p.extras = c; } }
        if (opts.cantos) { const c = opts.cantos(k); p.cantos.forEach((e, i) => escreve(e, c?.[i] ?? '')); encolher(p, k.w * U); }
        if (opts.info) {
          const i = opts.info(k), c = i?.classe ?? '';
          escreve(p.topo, i?.topo ?? '');
          escreve(p.pe, i?.pe ?? '');
          if (p.classe !== c) els.get(id(k)).dataset.info = p.classe = c;
        }
      }
      api.recolor();
    },
    // só as cores (usado na animação da luz); color(k) devolve '#rrggbb', uma lista de cores ou null
    recolor() {
      for (const k of keys) {
        const c = opts.color?.(k), list = Array.isArray(c) ? c : null, mid = list ? list[list.length >> 1] : c, p = partes.get(id(k));
        const fundo = list ? `linear-gradient(90deg, ${list.join(', ')})` : c || '';
        if (p.fundo === fundo) continue;
        p.fundo = fundo;
        const st = els.get(id(k)).style;
        st.background = fundo;
        st.color = mid ? (lum(mid) > 140 ? '#000' : '#fff') : '';
      }
    },
    selected: () => keys.filter((k) => selected.has(id(k))),
    select(pred) { keys.forEach((k) => toggle(k, !!pred(k))); emit(); },
    setActive(k) { els.forEach((e) => e.classList.remove('active')); if (k) els.get(id(k))?.classList.add('active'); },
  };
  api.refresh();
  return api;
}

function lum(hex) {
  const m = hex.match(/[0-9a-f]{2}/gi);
  if (!m) return 0;
  const [r, g, b] = m.map((x) => parseInt(x, 16));
  return (r * 299 + g * 587 + b * 114) / 1000;
}
