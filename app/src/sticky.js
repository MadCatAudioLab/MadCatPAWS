// Teclas avançadas > Sticky keys (modificador one-shot), firmware modificado v9. Fica no teclado, POR PERFIL, e começa tudo desligado.
// Comportamento inspirado no EPKL, de DreymaR (https://github.com/DreymaR/BigBagKbdTrixPKL): só a ideia, nenhum código dele.
import { h, log, stepper } from './ui.js';
import { store } from './store.js';
import { conflitos, inativar, reativar, inativas, descreve } from './conflitos.js';
import { lerSticky, gravarSticky, STICKY_MS } from './pawsluz.js';

// bit de cada modificador no teclado; nomes iguais aos do desenho das teclas
const MODS = [[1, 'L-Shift'], [5, 'R-Shift'], [0, 'L-Ctrl'], [4, 'R-Ctrl'], [2, 'L-Alt'], [6, 'R-Alt'], [3, 'L-Gui'], [7, 'R-Gui']];

// aoMudar(mods): modificadores que estão gravados no teclado
export function painelSticky(aoMudar = () => {}) {
  let v = null, ocupado = false;
  const perfil = store.currentConfig, nome = store.configs.find((c) => c.key === perfil)?.name ?? 'atual';
  const estado = h('span', { class: 'muted small', role: 'status' }), aviso = h('p', { class: 'warn', hidden: true }), exemplo = h('p', { class: 'muted small' });
  async function mudou(p) {
    if (store.currentConfig !== perfil) return; // trocou de perfil no meio: não grava o ajuste de um no outro
    Object.assign(v, p); estado.textContent = 'Salvando…'; desenhar();
    try { await gravarSticky(v); estado.textContent = 'Salvo no teclado.'; if (store.currentConfig === perfil) aoMudar(v.mods); }
    catch (e) { log('✗ Sticky keys: ' + (e?.message || e)); estado.textContent = 'O teclado não confirmou. Veja o Log (clique na versão, embaixo do menu).'; }
  }
  // liga ou desliga um modificador: o que conflita fica inativo e volta quando deixar de conflitar
  async function alternar(bit) {
    if (ocupado || !v || store.currentConfig !== perfil) return;
    ocupado = true; cartoes.inert = true;
    const mods = v.mods ^ (1 << bit);
    try {
      estado.textContent = 'Verificando conflitos…';
      const c = await conflitos(mods);
      if (c.length && !confirm(`Para habilitar o sticky keys, desative:\n\n${c.map(descreve).join('\n')}\n\nDesativar agora? Quando você desligar o sticky keys neste navegador, voltam como estavam.`)) { estado.textContent = ''; return; }
      if (store.currentConfig !== perfil) return;
      await inativar(c);
      await mudou({ mods });
      if (store.currentConfig === perfil && (await lerSticky())?.mods === mods) await reativar(mods);
    } catch (e) { log('✗ Sticky keys: ' + (e?.message || e)); estado.textContent = 'Não foi possível concluir. Veja o Log (clique na versão, embaixo do menu).'; }
    finally { ocupado = false; desenhar(); if (v && store.currentConfig === perfil) aoMudar(v.mods); } // de novo: funções podem ter saído ou voltado
  }
  const bts = MODS.map(([bit, n]) => h('button', { class: 'mode', 'aria-pressed': 'false', onClick: () => alternar(bit) }, n));
  const sTempo = stepper({ label: 'Tempo para apertar a próxima tecla', min: 100, max: 3000, step: 50, value: STICKY_MS, unit: 'ms', onChange: (x) => mudou({ ms: x }) });
  const btPadrao = h('button', { class: 'ghost', onClick: () => mudou({ ms: STICKY_MS }) }, `Voltar ao padrão (${STICKY_MS} ms)`);
  const cartoes = h('div', { class: 'mouse-cartoes' },
    h('div', { class: 'card' }, h('h3', {}, 'Teclas'), h('div', { class: 'sticky-mods' }, bts), exemplo),
    h('div', { class: 'card' }, h('h3', {}, 'Tempo'), sTempo, btPadrao));
  const jogos = h('p', { class: 'warn small', hidden: true }, 'Atenção nos jogos: depois de um toque, a tecla continua valendo por um instante e pode atrapalhar correr, agachar ou mirar. Deixe tudo desligado no perfil que você usa para jogar.');
  const parados = h('p', { class: 'warn small', hidden: true });
  const el = h('div', { class: 'mouse-painel' },
    h('div', { class: 'picker-head' }, h('h3', {}, 'Sticky keys'), estado),
    h('p', { class: 'muted small' }, `Funciona em qualquer perfil. Cada perfil guarda as próprias teclas e o próprio tempo. Você está ajustando o perfil ${nome}; para ajustar outro, troque de perfil.`), aviso, cartoes, parados, jogos,
    h('p', { class: 'muted small' }, 'Segurar a tecla funciona como sempre. Usar a Fn cancela. O tempo conta desde o aperto. Inspirado no EPKL, de DreymaR.'));

  function desenhar() {
    aviso.hidden = !!v;
    aviso.textContent = 'Isto precisa do firmware modificado v9 gravado no teclado.';
    cartoes.classList.toggle('desligado', !v); cartoes.inert = !v || ocupado;
    const m = v?.mods ?? 0;
    bts.forEach((b, i) => { const on = !!(m & (1 << MODS[i][0])); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    exemplo.textContent = !m ? 'Tudo desligado. Selecione as teclas que serão sticky.'
      : m & 0x22 ? 'Toque no Shift, solte e aperte A: sai A maiúsculo. A letra seguinte volta ao normal.'
        : 'Toque na tecla, solte e aperte outra: as duas valem juntas, uma vez só.';
    const p = inativas();
    parados.hidden = !m || !p.length;
    parados.textContent = `Inativo por causa do sticky keys: ${p.map(descreve).join(', ')}. Para habilitar, desative o sticky keys.`;
    jogos.hidden = !m;
    if (v) sTempo.set(v.ms);
  }
  desenhar(); aviso.hidden = true;
  lerSticky().catch(() => null).then((r) => { v = r; desenhar(); });
  return el;
}
