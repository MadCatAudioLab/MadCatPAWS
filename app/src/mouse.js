// Teclas > Mouse: velocidade do cursor e da roda feitos pelas TECLAS (firmware modificado v8). Fica no teclado e vale para todos os perfis.
// Não toca no mouse principal nem no Windows: só muda os números que o teclado envia.
import { h, log, stepper } from './ui.js';
import { lerMouse, gravarMouse } from './pawsluz.js';

const DPIS = [400, 800, 1200, 1600, 2400, 3200];
const JEITOS = [['Constante', 'Sempre a mesma velocidade'], ['Pela força', 'Mais fundo, mais rápido: até o dobro do DPI'], ['Acelerando', 'Começa devagar e chega ao dobro do DPI']];

export function painelMouse() {
  let v = null, espera = null;
  const estado = h('span', { class: 'muted small', role: 'status' }), aviso = h('p', { class: 'warn', hidden: true }), tempo = h('p', { class: 'muted small' });
  async function gravar() {
    clearTimeout(espera); espera = null;
    try { await gravarMouse(v); estado.textContent = 'Salvo no teclado.'; }
    catch (e) { log('✗ Mouse: ' + (e?.message || e)); estado.textContent = 'O teclado não confirmou. Veja o Log.'; }
  }
  const mudou = (p) => { Object.assign(v, p); estado.textContent = 'Salvando…'; clearTimeout(espera); espera = setTimeout(gravar, 250); desenhar(); };
  const sDpi = stepper({ label: 'DPI do cursor', min: 50, max: 4000, step: 50, value: 800, onChange: (x) => mudou({ dpi: x }) });
  const sRoda = stepper({ label: 'Rolagem (passos por segundo)', min: 1, max: 60, step: 1, value: 15, onChange: (x) => mudou({ roda: x }) });
  const btDpi = DPIS.map((d) => h('button', { class: 'mode', onClick: () => mudou({ dpi: d }) }, String(d)));
  const btJeito = JEITOS.map(([t, d], i) => h('button', { class: 'ghost tipo', onClick: () => mudou({ jeito: i }) }, h('b', {}, t), h('small', {}, d)));
  const cartoes = h('div', { class: 'mouse-cartoes' },
    h('div', { class: 'card' }, h('h3', {}, 'Cursor'), sDpi, h('div', { class: 'mouse-dpis' }, btDpi), tempo),
    h('div', { class: 'card' }, h('h3', {}, 'Movimento'), h('div', { class: 'tipos' }, btJeito)),
    h('div', { class: 'card' }, h('h3', {}, 'Roda'), sRoda));
  const el = h('div', { class: 'mouse-painel' },
    h('div', { class: 'picker-head' }, h('h3', {}, 'Velocidade das teclas de mouse'), estado), aviso, cartoes,
    h('p', { class: 'muted small' }, 'Vale só para as teclas de mouse deste teclado. O DPI do seu mouse e as configurações do Windows não mudam.'));

  function desenhar() {
    aviso.hidden = !!v;
    aviso.textContent = 'Isto precisa do firmware modificado v8 gravado no teclado.';
    cartoes.classList.toggle('desligado', !v); cartoes.inert = !v;
    if (!v) return;
    sDpi.set(v.dpi); sRoda.set(v.roda);
    btDpi.forEach((b, i) => b.classList.toggle('on', DPIS[i] === v.dpi));
    btJeito.forEach((b, i) => b.classList.toggle('on', i === v.jeito));
    const n = (x) => Math.round(x).toLocaleString('pt-BR'), s = (screen.width * devicePixelRatio / v.dpi).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    tempo.textContent = v.jeito === 1 ? `Tecla no meio do curso: ${n(v.dpi)}. No fundo: ${n(v.dpi * 2)}. De leve, mais devagar.`
      : v.jeito === 2 ? `Começa em ${n(v.dpi * 0.31)}, passa de ${n(v.dpi)} em 0,3 s e chega a ${n(v.dpi * 2)} em 0,7 s.`
      : `Atravessa a tela em cerca de ${s} s, com o ponteiro do Windows na velocidade padrão.`;
  }
  desenhar(); aviso.hidden = true;
  lerMouse().catch(() => null).then((r) => { v = r; desenhar(); });
  return el;
}
