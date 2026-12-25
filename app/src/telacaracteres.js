// Quadro "Caracteres" (aprovado pelo Victor por imagem, 25/12/2026): o mesmo em todas as famílias. Quem usa diz onde cada caractere já está e o que fazer com o escolhido.
import { h } from './ui.js';
import { GRUPOS, nomeCaractere } from './altcode.js';

// onde: Map caractere -> nome do macro que o escreve; usar(ch); notas: textos do pé. Os botões levam data-car, para arrastar
export function quadroCaracteres({ onde = new Map(), usar, notas = [] }) {
  const bt = (c) => {
    const el = h('button', { class: 'keybtn' + (onde.has(c) ? ' on' : ''), 'data-car': c, 'aria-label': nomeCaractere(c), onClick: () => usar(c) }, c, onde.has(c) ? h('span', { class: 'car-macro' }, onde.get(c)) : null);
    el.dica = () => ({ titulo: c, linhas: [['', nomeCaractere(c)], ...(onde.has(c) ? [['Macro', onde.get(c)]] : [])] });
    return el;
  };
  const listados = new Set(GRUPOS.flatMap(([, s]) => [...s])), outros = [...onde.keys()].filter((c) => !listados.has(c));
  const campo = h('input', { type: 'text', placeholder: 'Digite ou cole', 'aria-label': 'Outro caractere' });
  const outro = () => { const c = [...campo.value.trim().normalize('NFC')]; if (c.length !== 1) return alert('Digite um caractere só.'); return usar(c[0]); };
  campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') outro(); });
  return h('div', {}, h('div', { class: 'caracteres' }, GRUPOS.map(([n, s]) => h('div', { class: s.length > 10 ? 'larga' : '' }, h('div', { class: 'muted small' }, n), h('div', { class: 'car-linha' }, [...s].map(bt)))),
    h('div', { class: 'larga' }, h('div', { class: 'muted small' }, 'Outro caractere'), h('div', { class: 'car-linha' }, campo, h('button', { class: 'ghost', onClick: outro }, 'Usar na tecla'), outros.map(bt)))),
  h('p', { class: 'muted small center' }, 'Cada caractere usa um macro do teclado; repetir o mesmo em outras teclas não gasta outro. Funciona no Windows, em qualquer idioma, com o Num Lock ligado.'),
  notas.map((n) => h('p', { class: 'muted small center' }, n)));
}
