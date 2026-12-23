// Desenho das luzes decorativas (ex.: a luz de baixo do AE64 Pro), igual ao do hub: um quadradinho por LED, 22 por linha.
// A quantidade vem do teclado (getLightingArea), então serve para qualquer modelo.
import { h } from './ui.js';

export function criarFaixa({ cor, pintar }) {
  const caixa = h('div', { class: 'faixa' });
  const el = h('div', { class: 'kb-wrap faixa-wrap' }, caixa, h('p', { class: 'muted small' }, 'Este teclado não informou os LEDs desta luz: dá para usar os efeitos, mas não pintar.'));
  let leds = [];
  caixa.addEventListener('contextmenu', (e) => e.preventDefault());
  return {
    el,
    montar(n) {
      leds = Array.from({ length: n }, (_, i) => h('div', {
        class: 'led', title: `LED ${i + 1}`,
        onMousedown: (e) => { e.preventDefault(); if (e.button === 0 || e.button === 2) pintar(i, e.button === 0); },
        onMouseenter: (e) => { if (e.buttons === 1 || e.buttons === 2) pintar(i, e.buttons === 1); },
      }));
      caixa.replaceChildren(...leds);
      el.classList.toggle('sem-leds', !n);
    },
    recolor() { leds.forEach((l, i) => { l.style.background = cor(i) || ''; }); },
  };
}
