// arrastar e soltar com o mouse, a caneta ou o dedo. Um clique simples continua funcionando como antes.
import { escala } from './escala.js';
import { h } from './ui.js';

/**
 * origem: elemento que contém os itens; seletor: o que pode ser arrastado
 * pincel() -> { dado, soltar(dado, els) } com o ícone vazio ou o △ ligado (pincel.js): apertar já conta, e vale para todas as teclas por onde passar; null = arrasto comum
 * dado(el) -> { texto, cor (opcional: mostra uma bolinha), ...} ou null para não arrastar; alvo: seletor de onde soltar; soltar(dado, elAlvo)
 */
export function arrastavel(origem, { seletor, dado, alvo, soltar, pincel }) {
  origem.addEventListener('pointerdown', (e) => {
    const el = e.target.closest?.(seletor);
    if (e.button !== 0 || !el || !origem.contains(el)) return;
    const pinta = pincel?.();
    if (pinta) return pintar(e, el, alvo, pinta);
    const d = dado(el);
    if (!d) return;
    const x0 = e.clientX, y0 = e.clientY;
    let fantasma = null, sobre = null;
    const achar = (ev) => { const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.(alvo); return t && t !== el ? t : null; };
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

function pintar(e, primeiro, alvo, { dado, soltar }) {
  e.preventDefault(); // sem isto, apertar também selecionaria a tecla
  const els = new Set(); let x = e.clientX, y = e.clientY;
  const poe = (t) => { if (t) { els.add(t); t.classList.add('soltar-aqui'); } };
  poe(primeiro.matches(alvo) ? primeiro : null);
  document.body.classList.add('arrastando');
  const mover = (ev) => { // o mouse rápido pula teclas: confere o caminho inteiro
    const n = Math.max(1, Math.ceil(Math.hypot(ev.clientX - x, ev.clientY - y) / 12));
    for (let i = 1; i <= n; i++) poe(document.elementFromPoint(x + (ev.clientX - x) * i / n, y + (ev.clientY - y) * i / n)?.closest?.(alvo));
    x = ev.clientX; y = ev.clientY;
  };
  const fim = (ev) => {
    for (const [n, f] of ouvintes) window.removeEventListener(n, f, true);
    els.forEach((t) => t.classList.remove('soltar-aqui'));
    document.body.classList.remove('arrastando');
    if (ev.type === 'pointerup' && els.size) soltar(dado, [...els]);
  };
  const tecla = (ev) => { if (ev.key === 'Escape') fim(ev); };
  const ouvintes = [['pointermove', mover], ['pointerup', fim], ['pointercancel', fim], ['keydown', tecla]];
  for (const [n, f] of ouvintes) window.addEventListener(n, f, true);
}
