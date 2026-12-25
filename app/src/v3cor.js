// Terceira família: a roda de cores dos outros teclados, com RGB, HEX e uma paleta pronta.
// O teclado leva um tempo para gravar e a tela é refeita depois: arrastando, `ao` só é chamado ao soltar; `aoMover`, a cada passo.
import { h, rgbToHex, hexToRgb } from './ui.js';
import { colorWheel } from './colorwheel.js';

const PALETA = [['Vermelho', '#ff0000'], ['Laranja', '#ff6600'], ['Amarelo', '#ffff00'], ['Verde', '#00ff00'], ['Ciano', '#00ffff'], ['Azul', '#0000ff'], ['Magenta', '#ff00ff'], ['Branco', '#ffffff']];

export function rodaV3({ valor, ao, aoMover }) {
  let hex = valor.toLowerCase(), enviado = hex, arrastando = false, espera = 0;
  const num = () => h('input', { type: 'number', min: 0, max: 255, class: 'num', onChange: () => por(rgbToHex({ R: byte(r), G: byte(g), B: byte(b) }), true) });
  const byte = (i) => Math.max(0, Math.min(255, Math.round(+i.value) || 0)), r = num(), g = num(), b = num();
  const campo = h('input', { type: 'text', maxlength: 7, class: 'num v3-hex', 'aria-label': 'HEX', onChange: () => (/^#?[0-9a-f]{6}$/i.test(campo.value) ? por('#' + campo.value.replace('#', ''), true) : mostrar()) });
  const roda = colorWheel({ value: hex, onInput: (v) => { por(v); if (!arrastando) { clearTimeout(espera); espera = setTimeout(enviar, 500); } } }); // pelas setas do computador
  const cores = PALETA.map(([nome, v]) => h('button', { class: 'v3-amostra', title: nome, 'aria-label': nome, 'data-hex': v, style: { background: v }, onClick: () => por(v, true) }));
  const enviar = () => { clearTimeout(espera); if (roda.isConnected && hex !== enviado) { enviado = hex; ao?.(hex); } };
  function mostrar() {
    const c = hexToRgb(hex); r.value = c.R; g.value = c.G; b.value = c.B; campo.value = hex;
    cores.forEach((e) => e.classList.toggle('on', e.dataset.hex === hex));
  }
  function por(v, ja) { hex = v.toLowerCase(); roda.set(hex); mostrar(); aoMover?.(hex); if (ja) enviar(); }
  roda.addEventListener('pointerdown', () => { arrastando = true; }, true);
  for (const ev of ['pointerup', 'pointercancel']) roda.addEventListener(ev, () => { arrastando = false; enviar(); });
  mostrar();
  const letra = (l, cor) => h('b', { style: { color: cor } }, l);
  return h('div', { class: 'v3-roda' }, roda, h('div', { class: 'v3-coluna' },
    h('div', { class: 'v3-rgb' }, letra('R', 'var(--vermelho)'), r, letra('G', 'var(--verde)'), g, letra('B', 'var(--letra-b)'), b, h('span', { class: 'small' }, 'HEX'), campo),
    h('div', { class: 'v3-paleta' }, cores)));
}
