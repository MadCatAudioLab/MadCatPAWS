// Balão que explica a tecla sob o mouse. Um só para a página, na camada de cima do navegador (aparece também sobre as janelas de escolha).
// Teclas do desenho trazem el.dica(); teclas das listas, data-code.
import { h } from './ui.js';
import { escala } from './escala.js';
import { keyName } from './keyboard.js';
import { descricao } from './rotulo.js';

const ESPERA = 250;
const el = h('div', { class: 'balao', role: 'tooltip', popover: 'manual' });
let alvo = null, timer = 0;

function esconder() { clearTimeout(timer); alvo = null; if (el.matches(':popover-open')) el.hidePopover(); }
function mostrar(t) {
  if (!t.isConnected || t !== alvo) return;
  const c = +t.dataset.code, d = t.dica ? t.dica() : { titulo: t.textContent.trim() || keyName(c).trim(), linhas: [['', descricao(c)]] };
  if (!d) return;
  el.replaceChildren(d.titulo ? h('b', {}, d.titulo) : '', ...d.linhas.map(([n, x]) => h('div', {}, n ? h('span', { class: 'balao-nome' }, n) : '', h('span', {}, x))));
  if (!el.isConnected) document.body.append(el);
  if (el.matches(':popover-open')) el.hidePopover();
  el.showPopover();
  const quadro = t.closest('.modo-fn'), r = (quadro ?? t).getBoundingClientRect(), b = el.getBoundingClientRect(), acima = quadro ? -1 : r.top - b.height - 8; // no quadro, embaixo dele: em cima cobriria as opções
  el.style.left = `${Math.max(8, Math.min(innerWidth - b.width - 8, r.left + r.width / 2 - b.width / 2)) / escala}px`;
  el.style.top = `${(acima >= 8 ? acima : r.bottom + 8) / escala}px`;
}
document.addEventListener('mouseover', (e) => {
  const x = e.target.closest?.('.key, .keybtn, .com-dica'), t = x && (x.dica || x.dataset.code) ? x : null;
  if (t === alvo) return;
  esconder();
  if (!t || e.buttons) return;
  alvo = t;
  timer = setTimeout(() => mostrar(t), ESPERA);
});
document.documentElement.addEventListener('mouseleave', esconder);
document.addEventListener('mousedown', esconder, true); // clicar ou arrastar tira o balão da frente
document.addEventListener('scroll', esconder, true);
addEventListener('hashchange', esconder);
