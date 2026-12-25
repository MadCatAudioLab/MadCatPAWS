// Botão giratório (knob). No mapa do teclado ele são teclas comuns (girar para cada lado e apertar); no desenho, vira um botão redondo só.
// Ao lado do teclado fica a janela do knob, com o que cada movimento faz: aberta por padrão; clicar no knob recolhe e abre (pedido do Victor). Escolher um movimento é escolher aquela "tecla": o remapeamento é o mesmo das outras.
import { icon } from './icons.js';
import { h } from './ui.js';
import { escala } from './escala.js';

const DIREITA = ['RotateCw', 'Girar para a direita'], ESQUERDA = ['RotateCcw', 'Girar para a esquerda'], APERTAR = ['CircleDot', 'Apertar'];
export const REDONDA = 12; // Sparklink v2: o código de largura com que o teclado marca o knob

// qmk.top: as fatias vêm deitadas em v3layouts.json: a de cima é a metade direita do desenho do site, a do meio é o aperto, a de baixo é a metade esquerda. Fatia sozinha continua sendo tecla.
// Sparklink v2: o teclado marca o lugar com REDONDA e não diz o que cada um faz; vários no mesmo ponto são um knob só
export function acharKnobs(keys) {
  const grupos = [], juntar = (lista, perto) => { for (const k of lista) { const g = grupos.at(-1), u = g?.at(-1); if (u && lista.includes(u) && perto(u, k) && g.length < 3) g.push(k); else grupos.push([k]); } };
  const ordem = (a, b) => a.x - b.x || a.y - b.y, caixa = (g, partes) => ({ x: g[0].x, y: g[0].y, w: g[0].w, h: g.at(-1).y + g.at(-1).h - g[0].y, partes: partes.map(([k, icone, nome]) => ({ k, icone, nome })) });
  juntar(keys.filter((x) => x.h < 0.5).sort(ordem), (u, k) => Math.abs(u.x - k.x) < 0.01 && Math.abs(u.y + u.h - k.y) < 0.4);
  const fatias = grupos.splice(0).filter((g) => g.length > 1).map((g) => caixa(g, [[g[0], ...DIREITA], [g.at(-1), ...ESQUERDA], ...(g[2] ? [[g[1], ...APERTAR]] : [])]));
  juntar(keys.filter((x) => x.ratio === REDONDA).sort(ordem), (u, k) => Math.abs(u.x - k.x) < 0.9 && Math.abs(u.y - k.y) < 0.9);
  return [...fatias, ...grupos.map((g) => caixa(g, g.map((k, i) => [k, 'CircleDot', g.length > 1 ? `Função ${i + 1}` : 'Função'])))];
}

/**
 * kb, unidade: o desenho e o tamanho da tecla; topo: o painel do teclado; estado: { qual, recolhido }, para sobreviver a redesenhar a tela
 * funcao(k) -> { texto, herdada }; escolhida(k) -> boolean; escolher(k ou null); pode() -> a tela aberta é de mapear?; preparar() -> vai para uma; preparar.vale() -> dá para ir?
 */
export function montarKnobs({ kb, unidade, topo, estado, funcao, escolhida, escolher, pode = () => true, preparar = Object.assign(() => {}, { vale: () => true }) }) {
  const knobs = acharKnobs(kb.keys), board = kb.el.querySelector('.kb'), painel = h('div', { class: 'knob-painel' }), lado = h('div', { class: 'knob-lado' }, painel);
  const nome = (i) => (knobs.length > 1 ? `Knob ${i + 1}` : 'Knob');
  if (!knobs[estado.qual]) estado.qual = 0;
  const aberto = () => knobs.length > 0 && pode() && !estado.recolhido;

  // aberto: o teclado e a janela ficam juntos, no centro. O teclado desliza até o lugar novo
  function arrumar() {
    if (topo.classList.contains('com-knob') === aberto()) return;
    const visivel = topo.isConnected && kb.el.getClientRects().length, antes = visivel && kb.el.getBoundingClientRect().left, direita = topo.querySelector('.right');
    topo.classList.toggle('com-knob', aberto());
    if (aberto()) { topo.append(lado); if (direita) lado.append(direita); } else { if (direita) topo.append(direita); lado.remove(); }
    const dx = visivel && kb.el.getClientRects().length ? (antes - kb.el.getBoundingClientRect().left) / escala : 0;
    if (Math.abs(dx) > 1) kb.el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
  }
  const abrir = (i) => { estado.qual = i; estado.recolhido = false; atualizar(); };
  const clicar = async (i) => {
    if (!pode()) { await preparar(); return pode() && abrir(i); }
    if (estado.recolhido || estado.qual !== i) return abrir(i);
    estado.recolhido = true; if (knobs[i].partes.some((p) => escolhida(p.k))) escolher(null); atualizar();
  };
  const porCima = (i) => () => { if (document.body.classList.contains('arrastando') && pode() && (estado.recolhido || estado.qual !== i)) abrir(i); }; // arrastando uma função por cima: abre, para soltar no movimento certo

  const botoes = knobs.map((g, i) => {
    for (const p of g.partes) board.querySelector(`[data-rc="${p.k.row}-${p.k.col}"]`).classList.add('do-knob');
    const l = Math.min(g.w, g.h) * unidade - 4;
    const b = h('button', { class: 'knob', type: 'button', 'aria-label': nome(i), style: { left: `${(g.x + g.w / 2) * unidade - 2 - l / 2}px`, top: `${(g.y + g.h / 2) * unidade - 2 - l / 2}px`, width: `${l}px`, height: `${l}px` }, onClick: () => clicar(i), onPointerenter: porCima(i) });
    b.dica = () => ({ titulo: nome(i), linhas: g.partes.map((p) => [p.nome, funcao(p.k).texto]) });
    board.append(b);
    return b;
  });
  // item da lista, abaixo de Combinações: abre a janela já com o primeiro movimento escolhido
  const itens = knobs.map((g, i) => h('button', { class: 'ghost knob-item', onClick: () => { abrir(i); if (!g.partes.some((p) => escolhida(p.k))) escolher(g.partes[0].k); }, onPointerenter: porCima(i) }, h('span', { class: 'knob-bola' }), nome(i)));

  // chamado sempre que a tela, a seleção ou uma função muda
  function atualizar() {
    if (!knobs.length) return;
    const sel = knobs.findIndex((g) => g.partes.some((p) => escolhida(p.k)));
    if (sel >= 0 && pode()) { estado.qual = sel; estado.recolhido = false; }
    botoes.forEach((b, i) => { b.classList.toggle('on', sel === i); b.classList.toggle('parado', !pode() && !preparar.vale()); });
    itens.forEach((b, i) => b.classList.toggle('sel', sel === i));
    if (aberto()) painel.replaceChildren(h('div', { class: 'knob-topo' }, h('span', { class: 'knob-bola' }), h('h3', {}, nome(estado.qual))),
      ...knobs[estado.qual].partes.map((p) => { const f = funcao(p.k); return h('button', { class: 'ghost knob-linha' + (escolhida(p.k) ? ' sel' : ''), 'data-rc': `${p.k.row}-${p.k.col}`, onClick: () => escolher(p.k) }, icon(p.icone, 18), h('span', { class: 'knob-mov' }, p.nome), h('span', { class: 'knob-funcao' + (f.herdada ? ' herdada' : '') }, f.texto)); }));
    arrumar();
  }
  return { painel, itens, atualizar, lugares: knobs.flatMap((g) => g.partes.map((p) => p.k)) };
}
