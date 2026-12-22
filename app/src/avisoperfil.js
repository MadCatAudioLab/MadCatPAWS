// Iluminação > Avançado > Aviso de perfil: que teclas acendem ao trocar de perfil, em que cor e com quantas piscadas.
// Fica salvo no teclado (firmware modificado v5). Sem tecla escolhida, acende a própria tecla do perfil (0xF205 + perfil).
import { h, run, log, debounce, toggle, stepper, rgbToHex, hexToRgb } from './ui.js';
import { store, loadLayer } from './store.js';
import { keyName } from './keyboard.js';
import { lerAvisos, gravarAviso, testarAviso } from './pawsluz.js';

const CORES = [['Vermelho', '#ff0000'], ['Laranja', '#ff6000'], ['Amarelo', '#ffff00'], ['Verde', '#00ff00'], ['Ciano', '#00ffff'], ['Azul', '#0000ff'], ['Rosa', '#ff00ff'], ['Branco', '#ffffff']];
const CAMADAS = ['camada principal', 'Fn1', 'Fn2', 'Fn3'];
export const TECLA_PERFIL = 0xf205;
const apagada = (hex) => { const c = hexToRgb(hex); return rgbToHex({ R: 28 + (c.R >> 2), G: 28 + (c.G >> 2), B: 32 + (c.B >> 2) }); }; // escolhida, mas na fase apagada
export const abrirNoPerfil = { p: null }; // atalho vindo da tela Teclas

// leds(k): posições (linha*15+coluna) que uma tecla ocupa; redesenhar(): pinta o teclado de cima
export function criarAviso({ board, leds, redesenhar }) {
  const atual = () => Math.max(0, store.configs.findIndex((c) => c.key === store.currentConfig));
  let avisos = null, p = atual(), donas = null, inicio = performance.now(), visivel = false;
  const a = () => avisos[p];

  // ---- gravação: espera parar de mexer e manda só o que mudou ----
  const estado = h('span', { class: 'muted small', role: 'status' });
  const salvar = Array.from({ length: 4 }, (_, i) => debounce(async () => {
    try { await gravarAviso(i, avisos[i]); estado.textContent = 'Salvo no teclado.'; }
    catch (e) { log('✗ Aviso de perfil: ' + (e?.message || e)); estado.textContent = 'O teclado não confirmou. Veja o Log.'; }
  }, 350));
  function mudou(patch) {
    Object.assign(a(), patch);
    estado.textContent = 'Salvando…';
    inicio = performance.now();
    salvar[p]();
    desenhar();
  }

  // ---- controles ----
  const abas = h('div', { class: 'area-tabs aviso-abas' });
  const swLigado = toggle({ label: 'Acender ao entrar neste perfil', onChange: (v) => mudou({ ligado: v }) });
  const livre = h('input', { type: 'color', 'aria-label': 'Outra cor', onInput: (e) => mudou({ cor: e.target.value }) });
  const btCores = CORES.map(([nome, hex]) => h('button', { class: 'cor', title: nome, 'aria-label': nome, 'data-hex': hex, style: { background: hex }, onClick: () => mudou({ cor: hex }) }));
  const sN = stepper({ label: 'Piscadas', min: 0, max: 20, step: 1, value: 1, unit: 'x', onChange: (v) => mudou({ n: v }) });
  const sOn = stepper({ label: 'Tempo aceso', min: 0.05, max: 2.5, step: 0.05, value: 0.5, unit: 's', onChange: (v) => mudou({ on: Math.round(v * 100) }) });
  const sOff = stepper({ label: 'Tempo apagado', min: 0.05, max: 2.5, step: 0.05, value: 0.25, unit: 's', onChange: (v) => mudou({ off: Math.round(v * 100) }) });
  const swFica = toggle({ label: 'Depois, ficar aceso', onChange: (v) => mudou({ fica: v }) });
  const ritmo = h('div', { class: 'ritmo', 'aria-hidden': 'true' }), resumo = h('p', {});
  const onde = h('p', { class: 'small aviso-onde' });
  const swTambem = toggle({ label: 'Acender também a tecla do perfil', onChange: (v) => mudou({ tambem: v }) });
  const btLimpar = h('button', { class: 'ghost', onClick: () => mudou({ teclas: new Set(), tambem: false }) }, 'Usar só a tecla do perfil');
  const btTestar = h('button', { onClick: async () => { inicio = performance.now(); try { await gravarAviso(p, a()); await testarAviso(); } catch (e) { log('✗ Aviso de perfil: ' + (e?.message || e)); } } }, 'Testar no teclado');
  const dicaTeste = h('span', { class: 'muted small' });

  const corpo = h('div', { class: 'aviso-grade' },
    h('section', {}, h('h4', {}, 'Cor'), swLigado, h('div', { class: 'cores' }, btCores, h('label', { class: 'cor outra', title: 'Outra cor' }, livre))),
    h('section', {}, h('h4', {}, 'Ritmo'), sN, sOn, sOff, swFica),
    h('section', {}, h('h4', {}, 'Teclas'), onde, h('p', { class: 'muted small' }, 'Clique ou arraste no teclado acima para escolher quaisquer teclas. Clique de novo para tirar.'), swTambem, btLimpar),
  );
  const semFw = h('p', { class: 'warn', hidden: true }, 'Isto precisa do firmware modificado v5 gravado no teclado.');
  const topo = h('div', { class: 'aviso-pe' }, h('div', { class: 'aviso-linha' }, resumo, ritmo), h('div', { class: 'row tight' }, estado, dicaTeste, btTestar));
  const el = h('div', { class: 'aviso' }, abas, semFw, topo, corpo);

  // ---- a tecla que tem a função do perfil: a da camada mais alta, como no firmware ----
  const donaDe = (i) => {
    if (!donas) return null;
    for (let l = 3; l >= 0; l--) { const ks = board.keys.filter((k) => store.layers[l]?.[k.row]?.[k.col] === TECLA_PERFIL + i); if (ks.length) return { camada: l, ks }; }
    return null;
  };
  const acesas = () => {
    const s = new Set(), t = a().teclas, d = donaDe(p);
    board.keys.forEach((k) => { if (leds(k).some((x) => t.has(x))) s.add(k); });
    if ((!t.size || a().tambem) && d) d.ks.forEach((k) => s.add(k));
    return s;
  };

  function desenhar() {
    abas.replaceChildren(...store.configs.slice(0, 4).map((c, i) => h('button', { class: 'ghost' + (i === p ? ' on' : ''), onClick: () => { p = i; inicio = performance.now(); estado.textContent = ''; desenhar(); } },
      h('i', { class: 'ponto', style: { background: avisos?.[i].ligado ? avisos[i].cor : 'transparent' } }), c.name, i === atual() ? h('small', {}, 'em uso') : null)));
    semFw.hidden = !!avisos;
    corpo.classList.toggle('desligado', !avisos);
    corpo.inert = !avisos;
    topo.style.display = avisos ? '' : 'none';
    btTestar.disabled = !avisos || p !== atual() || !a().ligado;
    dicaTeste.textContent = avisos && p !== atual() ? 'Entre neste perfil para testar.' : '';
    if (!avisos) { ritmo.replaceChildren(); resumo.textContent = ''; return; }
    const v = a();
    swLigado.set(v.ligado); swFica.set(v.fica); swTambem.set(v.tambem);
    sN.set(v.n); sOn.set(v.on / 100); sOff.set(v.off / 100);
    livre.value = v.cor;
    const pronta = CORES.some(([, c]) => c === v.cor);
    btCores.forEach((b) => b.classList.toggle('on', b.dataset.hex === v.cor));
    livre.parentElement.classList.toggle('on', !pronta);
    livre.parentElement.style.background = pronta ? '' : v.cor;
    const d = donaDe(p), nomes = [...acesas()].map((k) => keyName(store.layers[0]?.[k.row]?.[k.col]) || `${k.row}-${k.col}`);
    onde.textContent = v.teclas.size ? `${nomes.length} ${nomes.length === 1 ? 'tecla' : 'teclas'}: ${nomes.slice(0, 8).join(', ')}${nomes.length > 8 ? '…' : ''}`
      : p !== atual() ? `A tecla do perfil, onde ela estiver no mapa de ${store.configs[p].name}. Acima, a posição no perfil em uso.`
      : d ? `A tecla do perfil: ${nomes.join(', ')} (${CAMADAS[d.camada]})`
      : donas ? 'Nenhuma tecla deste perfil tem esta função. Atribua uma em Teclas > Controle ou escolha teclas aqui.' : 'Procurando a tecla do perfil…';
    swTambem.style.display = btLimpar.style.display = v.teclas.size ? '' : 'none';
    ritmo.style.setProperty('--cor', v.cor);
    ritmo.replaceChildren(...Array.from({ length: v.n }, (_, i) => [h('b', { style: { flexGrow: v.on } }), i < v.n - 1 ? h('i', { style: { flexGrow: v.off } }) : null]).flat().filter(Boolean),
      v.fica ? h('b', { class: 'fica', style: { flexGrow: 60 } }) : h('i', { style: { flexGrow: 30 } }));
    const dur = v.n ? (v.n * v.on + (v.n - 1) * v.off) / 100 : 0, seg = dur.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' s';
    resumo.textContent = !v.ligado ? 'Não acende neste perfil.' : !v.n ? (v.fica ? 'Aceso o tempo todo neste perfil.' : 'Sem piscadas e sem ficar aceso: não acende.')
      : `Pisca ${v.n} ${v.n === 1 ? 'vez' : 'vezes'} em ${seg}${v.fica ? ' e fica aceso' : ''}.`;
    redesenhar();
  }

  // prévia no teclado de cima: repete o ritmo, com uma pausa entre as repetições
  function luzAgora() {
    const v = a();
    if (!v.ligado) return 0;
    const ciclo = v.on + v.off, total = v.n ? v.n * ciclo - v.off : 0;
    const t = ((performance.now() - inicio) / 10) % (total + 120);
    if (t >= total) return v.fica ? 1 : 0;
    return t % ciclo < v.on ? 1 : 0;
  }
  let ultima = -1, tempo = null;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  function animar() { const l = luzAgora(); if (l !== ultima) { ultima = l; redesenhar(); } }

  let marcar = true, cache = null;
  return {
    el,
    // cor da tecla no desenho de cima
    cor(k) {
      if (!avisos) return null;
      return acesas().has(k) ? (quieto.matches || luzAgora() ? a().cor : apagada(a().cor)) : null;
    },
    tecla(k, arrasto) {
      if (!avisos) return;
      const t = new Set(a().teclas), ls = leds(k);
      if (!arrasto) marcar = !ls.some((x) => t.has(x));
      ls.forEach((x) => (marcar ? t.add(x) : t.delete(x)));
      mudou({ teclas: t });
    },
    async abrir() {
      visivel = true;
      if (abrirNoPerfil.p != null) { p = abrirNoPerfil.p; abrirNoPerfil.p = null; }
      desenharVazio();
      try { avisos = await lerAvisos(); } catch { avisos = null; }
      desenhar();
      if (avisos) {
        for (let l = 0; l < 4; l++) if (!store.layers[l]) { try { await loadLayer(l); } catch {} }
        donas = true;
        desenhar();
      }
      clearInterval(tempo);
      if (visivel) tempo = setInterval(() => (el.isConnected ? avisos && animar() : clearInterval(tempo)), 40);
    },
    fechar() { visivel = false; clearInterval(tempo); },
  };
  function desenharVazio() { if (!avisos) { desenhar(); semFw.hidden = true; } }
}
