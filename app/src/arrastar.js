// arrastar e soltar com o mouse, a caneta ou o dedo. Um clique simples continua funcionando como antes.
import { escala } from './escala.js';
import { h } from './ui.js';

/**
 * origem: elemento que contém os itens; seletor: o que pode ser arrastado
 * dado(el) -> { texto, cor (opcional: mostra uma bolinha), ...} ou null para não arrastar; alvo: seletor de onde soltar; soltar(dado, elAlvo)
 * pode(dado, elAlvo) -> false se não dá para soltar ali (opcional)
 */
export function arrastavel(origem, { seletor, dado, alvo, soltar, pode = () => true }) {
  origem.addEventListener('pointerdown', (e) => {
    const el = e.target.closest?.(seletor);
    if (e.button !== 0 || !el || !origem.contains(el)) return;
    const d = dado(el);
    if (!d) return;
    const x0 = e.clientX, y0 = e.clientY;
    let fantasma = null, sobre = null;
    const achar = (ev) => { const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.(alvo); return t && t !== el && pode(d, t) ? t : null; };
    const mover = (ev) => {
      if (!fantasma) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
        fantasma = h('div', d.cor ? { class: 'fantasma bolinha', style: { background: d.cor } } : { class: 'fantasma' }, d.texto);
        document.body.append(fantasma);
        document.body.classList.add('arrastando');
      }
      ev.preventDefault();
      fantasma.style.transform = `translate(${ev.clientX / escala + 12}px, ${ev.clientY / escala + 12}px)`;
      const t = achar(ev);
      if (t !== sobre) { sobre?.classList.remove('soltar-aqui'); t?.classList.add('soltar-aqui'); sobre = t; }
    };
    const fim = (ev) => {
      for (const [n, f] of ouvintes) window.removeEventListener(n, f, true);
      sobre?.classList.remove('soltar-aqui');
      document.body.classList.remove('arrastando');
      if (!fantasma) return;
      fantasma.remove();
      // o clique que o navegador gera ao soltar não pode escolher outra coisa
      const engole = (c) => { c.stopPropagation(); c.preventDefault(); };
      window.addEventListener('click', engole, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', engole, true), 0);
      const t = ev.type === 'pointerup' && achar(ev);
      if (t) soltar(d, t);
    };
    const tecla = (ev) => { if (ev.key === 'Escape') fim(ev); };
    const ouvintes = [['pointermove', mover], ['pointerup', fim], ['pointercancel', fim], ['keydown', tecla]];
    for (const [n, f] of ouvintes) window.addEventListener(n, f, true);
  });
}
