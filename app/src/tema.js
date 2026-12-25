// Tema claro ou escuro, igual ao do MadCatEQ e com a mesma chave ('mcTheme': 'light' | 'dark'): no mesmo endereço, a escolha vale para os dois.
// Sem escolha, segue o sistema. O index.html aplica o tema antes da primeira pintura; as cores ficam no começo do style.css.
import { h } from './ui.js';
import { icon } from './icons.js';

const R = document.documentElement, mq = matchMedia('(prefers-color-scheme: dark)');
let escolhido = null;
try { const t = localStorage.getItem('mcTheme'); if (t === 'light' || t === 'dark') escolhido = t; } catch {}

export const temaAtual = () => R.dataset.theme;
let cores = {};
// valor de uma cor do tema, para canvas e para as teclas pintadas pelo código
export const cor = (nome) => (cores[nome] ||= getComputedStyle(R).getPropertyValue(`--${nome}`).trim());
export const corCurso = (acionada) => cor(acionada ? 'acionada' : 'curso'); // Travel Test: apertada, ou apertada e acionada

function aplicar() {
  R.dataset.theme = escolhido ?? (mq.matches ? 'dark' : 'light');
  cores = {};
  document.querySelectorAll('.tema button').forEach(marcar);
  dispatchEvent(new Event('mctema'));
}
function marcar(b) { const on = b.dataset.tema === temaAtual(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
export function botoesTema() {
  const botao = (t, nome, ic) => {
    const b = h('button', { 'data-tema': t, title: nome, 'aria-label': nome, onClick: () => { escolhido = t; try { localStorage.setItem('mcTheme', t); } catch {} aplicar(); } }, icon(ic, 16));
    marcar(b);
    return b;
  };
  return h('div', { class: 'tema' }, botao('light', 'Tema claro', 'Sun'), botao('dark', 'Tema escuro', 'Moon'));
}
mq.addEventListener('change', aplicar);
addEventListener('storage', (e) => { if (e.key === 'mcTheme' && (e.newValue === 'light' || e.newValue === 'dark')) { escolhido = e.newValue; aplicar(); } });
aplicar();
