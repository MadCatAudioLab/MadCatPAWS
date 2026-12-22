// seletor de cor: anel externo = matiz; disco interno = saturação (→) e brilho (↑)
import { h } from './ui.js';

const SIZE = 220, C = SIZE / 2, R_OUT = 108, R_IN = 88, R_DISC = 78;
const snap = (v) => (v > 0.96 ? 1 : v < 0.04 ? 0 : v); // facilita cor pura, branco e preto
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function hsvToRgb(H, S, V) {
  const f = (n) => { const k = (n + H / 60) % 6; return Math.round(255 * (V - V * S * Math.max(0, Math.min(k, 4 - k, 1)))); };
  return [f(5), f(3), f(1)];
}
export function rgbToHsv(r, g, b) {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const H = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [H * 60, max ? d / max : 0, max / 255];
}
// quadrado [-1,1]² <-> disco unitário (mapeamento elíptico): todo o plano saturação/brilho cabe no círculo
const toDisc = (x, y) => [x * Math.sqrt(1 - (y * y) / 2), y * Math.sqrt(1 - (x * x) / 2)];
const root = (v) => Math.sqrt(Math.max(0, v));
function toSquare(u, v) {
  const q = 2 * Math.SQRT2, a = 2 + u * u - v * v, b = 2 - u * u + v * v;
  return [clamp((root(a + q * u) - root(a - q * u)) / 2, -1, 1), clamp((root(b + q * v) - root(b - q * v)) / 2, -1, 1)];
}

export function colorWheel({ value = '#ffffff', onInput }) {
  let H = 0, S = 0, V = 1, drawnHue = -1;
  const cv = h('canvas', { width: SIZE, height: SIZE, class: 'cw-disc' });
  const ctx = cv.getContext('2d');
  const hue = h('span', { class: 'cw-dot', tabindex: 0, role: 'slider', 'aria-label': 'Matiz', 'aria-valuemin': 0, 'aria-valuemax': 359 });
  const sv = h('span', { class: 'cw-dot', tabindex: 0, role: 'slider', 'aria-label': 'Saturação e brilho', 'aria-valuemin': 0, 'aria-valuemax': 100 });
  const el = h('div', { class: 'cw' }, h('div', { class: 'cw-ring' }), cv, hue, sv);

  function drawDisc() {
    if (drawnHue === H) return;
    drawnHue = H;
    const img = ctx.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const dx = x + 0.5 - C, dy = y + 0.5 - C, d = Math.hypot(dx, dy);
      if (d > R_DISC + 1) continue;
      const k = Math.max(d, R_DISC), [sx, sy] = toSquare(dx / k, -dy / k);
      const [r, g, b] = hsvToRgb(H, (sx + 1) / 2, (sy + 1) / 2);
      img.data.set([r, g, b, 255 * clamp(R_DISC + 1 - d)], (y * SIZE + x) * 4);
    }
    ctx.putImageData(img, 0, 0);
  }
  const place = (dot, x, y, rgb) => Object.assign(dot.style, { left: `${(x / SIZE) * 100}%`, top: `${(y / SIZE) * 100}%`, background: `rgb(${rgb})` });
  function render() {
    drawDisc();
    const a = (H - 90) * Math.PI / 180, rm = (R_OUT + R_IN) / 2;
    place(hue, C + rm * Math.cos(a), C + rm * Math.sin(a), hsvToRgb(H, 1, 1));
    const [u, v] = toDisc(S * 2 - 1, V * 2 - 1);
    place(sv, C + u * R_DISC, C - v * R_DISC, hsvToRgb(H, S, V));
    hue.setAttribute('aria-valuenow', Math.round(H) % 360);
    sv.setAttribute('aria-valuenow', Math.round(S * 100));
    sv.setAttribute('aria-valuetext', `Saturação ${Math.round(S * 100)}%, brilho ${Math.round(V * 100)}%`);
  }
  const hex = () => '#' + hsvToRgb(H, S, V).map((n) => n.toString(16).padStart(2, '0')).join('');
  const emit = () => { render(); onInput(hex()); };

  let part = null;
  const move = (e) => {
    const r = el.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * SIZE - C, y = ((e.clientY - r.top) / r.height) * SIZE - C, d = Math.hypot(x, y);
    if (part === 'hue') H = (Math.atan2(y, x) * 180 / Math.PI + 450) % 360;
    else { const k = Math.max(d, R_DISC), [sx, sy] = toSquare(x / k, -y / k); S = snap((sx + 1) / 2); V = snap((sy + 1) / 2); }
    emit();
  };
  el.addEventListener('pointerdown', (e) => {
    const r = el.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) * (SIZE / r.width);
    if (d > R_OUT + 6) return;
    e.preventDefault();
    part = d > (R_IN + R_DISC) / 2 ? 'hue' : 'sv';
    (part === 'hue' ? hue : sv).focus({ preventScroll: true });
    el.setPointerCapture(e.pointerId);
    move(e);
  });
  el.addEventListener('pointermove', (e) => part && move(e));
  for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, () => (part = null));
  const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  el.addEventListener('keydown', (e) => {
    const s = STEP[e.key];
    if (!s) return;
    e.preventDefault();
    const n = e.shiftKey ? 10 : 1;
    if (e.target === hue) H = (H + (s[0] + s[1]) * n + 360) % 360;
    else { S = clamp(S + s[0] * n / 100); V = clamp(V + s[1] * n / 100); }
    emit();
  });

  // cor vinda dos campos RGB/HEX: não altera o valor digitado, só posiciona os marcadores
  el.set = (v) => {
    if (v.toLowerCase() === hex()) return;
    const [nh, ns, nv] = rgbToHsv(...[1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)));
    if (ns && nv) H = nh; // cinza e preto não têm matiz: mantém o atual
    if (nv) S = ns;
    V = nv;
    render();
  };
  el.set(value);
  render();
  return el;
}
