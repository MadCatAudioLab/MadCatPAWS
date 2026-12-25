// nome do app com as duas patinhas ao lado (pedido do Victor); cada uma é a patinha do MadCatEQ
import { h } from './ui.js';

const PATA = '<ellipse cx="5.2" cy="10.2" rx="2" ry="2.6" transform="rotate(-20 5.2 10.2)"/><ellipse cx="9.3" cy="5.9" rx="2.1" ry="2.8" transform="rotate(-8 9.3 5.9)"/><ellipse cx="14.7" cy="5.9" rx="2.1" ry="2.8" transform="rotate(8 14.7 5.9)"/><ellipse cx="18.8" cy="10.2" rx="2" ry="2.6" transform="rotate(20 18.8 10.2)"/><path d="M12 11.2c-2.9 0-6.3 3.9-6.3 6.6 0 1.9 1.4 2.9 3.1 2.9 1.3 0 2.1-.6 3.2-.6s1.9.6 3.2.6c1.7 0 3.1-1 3.1-2.9 0-2.7-3.4-6.6-6.3-6.6z"/>';
export function marca(classe = '') {
  const el = h('div', { class: `brand ${classe}`.trim() }, 'MadCat', h('span', {}, 'PAWS'));
  el.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><g transform="translate(-.4 9.2) rotate(-14 7.2 7.2) scale(.62)">${PATA}</g><g transform="translate(10 -.6) rotate(14 7.2 7.2) scale(.62)">${PATA}</g></svg>`);
  return el;
}
