// Iluminação > Avançado > Luz do perfil: como o teclado mostra em que perfil você está. Teclas, cores e ritmo livres, por perfil.
// Fica salvo no teclado (firmware modificado v7). Sem tecla escolhida, acende a própria tecla do perfil (0xF205 + perfil).
import { h, log, toggle, stepper, rgbToHex, hexToRgb } from './ui.js';
import { store, loadLayer } from './store.js';
import { keyName } from './keyboard.js';
import { lerAviso, gravarAviso, testarAviso, MAX_CORES } from './pawsluz.js';
import { brilhoEfeito } from './previas.js';
import { arrastavel } from './arrastar.js';

const CORES = [['Vermelho', '#ff0000'], ['Laranja', '#ff6000'], ['Amarelo', '#ffff00'], ['Verde', '#00ff00'], ['Ciano', '#00ffff'], ['Azul', '#0000ff'], ['Roxo', '#8000ff'], ['Rosa', '#ff00ff'], ['Branco', '#ffffff']];
const CAMADAS = ['camada principal', 'Fn1', 'Fn2', 'Fn3'];
export const TECLA_PERFIL = 0xf205;
export const abrirAvancado = { sim: false }; // pedido para a tela de Iluminação abrir direto no Avançado
let salvarJa = null; // gravação pendente: precisa sair antes de trocar de perfil

// troca o perfil no teclado e abre (ou recarrega) Iluminação > Avançado nele
export async function irParaPerfil(p) {
  const key = store.configs[p]?.key;
  abrirAvancado.sim = true;
  if (!key || key === store.currentConfig) { location.hash = '#lighting'; return; }
  await salvarJa?.();
  history.replaceState(null, '', '#lighting');
  await window.__switchConfig(key);
}

// cor na intensidade l (0 a 1); apagada ainda mostra um tom, para se ver quais teclas estão escolhidas
const mistura = (hex, l) => { const c = hexToRgb(hex), f = (v) => Math.round((28 + v / 4) * (1 - l) + v * l); return rgbToHex({ R: f(c.R), G: f(c.G), B: f(c.B) }); };
const EFEITOS = Array.from({ length: 16 }, (_, i) => [i + 1, `L${i + 1}`]); // L17 a L20 só acendem ao digitar
// L1 daqui = cor nas teclas escolhidas, estática (efeito 1 do firmware) ou piscando (efeito 0 = piscadas). Não é o L1 do RGB normal
const SEM_ARCO = [5, 6, 7]; // o firmware usa a cor escolhida nestes

// leds(k): posições (linha*15+coluna) que uma tecla ocupa; redesenhar(): pinta o teclado de cima
export function criarAviso({ board, leds, redesenhar }) {
  const p = Math.max(0, store.configs.findIndex((c) => c.key === store.currentConfig)), perfil = store.currentConfig;
  let v = null, sel = 0, carregou = false, inicio = performance.now(), espera = null;

  // ---- gravação: espera parar de mexer e manda só o que mudou ----
  const estado = h('span', { class: 'muted small', role: 'status' });
  async function gravar() {
    clearTimeout(espera); espera = null;
    if (salvarJa === gravar) salvarJa = null;
    if (store.currentConfig !== perfil) return; // o perfil mudou pelo teclado: não grava no perfil errado
    try { await gravarAviso(p, v); estado.textContent = 'Salvo no teclado.'; }
    catch (e) { log('✗ Luz do perfil: ' + (e?.message || e)); estado.textContent = 'O teclado não confirmou. Veja o Log.'; }
  }
  function mudou(patch = {}) {
    Object.assign(v, patch);
    estado.textContent = 'Salvando…';
    inicio = performance.now();
    clearTimeout(espera); espera = setTimeout(gravar, 350); salvarJa = gravar;
    desenhar();
  }

  // ---- controles ----
  const swLigado = toggle({ label: 'Mostrar com luz que estou neste perfil', onChange: (on) => mudou({ ligado: on }) });
  const btTestar = h('button', { onClick: async () => { inicio = performance.now(); await gravar(); try { await testarAviso(); } catch (e) { log('✗ Luz do perfil: ' + (e?.message || e)); } } }, 'Testar no teclado');
  const ritmo = h('div', { class: 'ritmo', 'aria-hidden': 'true' }), resumo = h('p', {});

  const grupos = h('div', { class: 'grupos' }), onde = h('p', { class: 'small aviso-onde' });
  const livre = h('input', { type: 'color', 'aria-label': 'Outra cor', onInput: (e) => pintar(e.target.value) });
  const btCores = CORES.map(([nome, hex]) => h('button', { class: 'cor', title: nome, 'aria-label': nome, 'data-hex': hex, style: { background: hex }, onClick: () => pintar(hex) }));
  const swTambem = toggle({ label: 'Acender também a tecla do perfil', onChange: (on) => mudou({ tambem: on }) });
  const btLimpar = h('button', { class: 'ghost', onClick: () => { v.cores = [{ cor: v.cores[0].cor, teclas: new Set() }]; sel = 0; mudou({ tambem: false }); } }, 'Voltar para a tecla do perfil');
  const pintar = (hex) => { v.cores[sel].cor = hex; mudou(sel ? {} : { arco: false }); };

  const btEfeitos = EFEITOS.map(([n, nome]) => h('button', { class: 'mode', 'data-efeito': n, onClick: () => mudou({ efeito: n === 1 ? modoL1 : n }) }, nome));
  let modoL1 = 0; // último jeito usado no L1
  const btL1 = [[1, 'Estático'], [0, 'Piscar']].map(([n, t]) => h('button', { class: 'mode', 'data-l1': n, onClick: () => mudou({ efeito: n }) }, t));
  const jeitoL1 = h('div', { class: 'jeito-l1', role: 'group', 'aria-label': 'Jeito do L1' }, btL1);
  const efeitos = h('div', { class: 'efeitos' }, btEfeitos);
  const btQuando = [[false, 'Só ao entrar no perfil', 'Depois tudo volta ao RGB normal'], [true, 'Manter nestas teclas', 'Enquanto você estiver neste perfil']].map(([m, t, d]) =>
    h('button', { class: 'ghost tipo', 'data-manter': String(m), onClick: () => mudou({ manter: m }) }, h('b', {}, t), h('small', {}, d)));
  const quando = h('div', { class: 'tipos' }, btQuando);
  const sDur = stepper({ label: 'Duração', min: 0.3, max: 10, step: 0.1, dec: 2, value: 2, unit: 's', onChange: (x) => mudou({ dur: Math.round(x * 10) }) });
  const sVel = stepper({ label: 'Velocidade', min: 1, max: 100, step: 1, value: 80, onChange: (x) => mudou({ vel: x }) });
  const swContra = toggle({ label: 'Sentido contrário', onChange: (on) => mudou({ contra: on }) });
  const swArco = toggle({ label: 'Arco-íris nesta cor', onChange: (on) => mudou({ arco: on }) });
  const swFica = toggle({ label: 'Depois de piscar, ficar aceso', onChange: (on) => mudou({ fica: on }) });
  const seg = (campo, minimo = 0) => (x) => mudou({ [campo]: Math.max(minimo, Math.round(x * 100)) });
  const TEMPO = { min: 0, max: 2.5, step: 0.05, dec: 2, unit: 's' }; // mesma régua em todos: 1,00 s fica no mesmo ponto
  const sN = stepper({ label: 'Quantas piscadas', min: 1, max: 20, step: 1, value: 1, unit: 'x', onChange: (x) => mudou({ n: x }) });
  const sOn = stepper({ ...TEMPO, label: 'Tempo aceso', value: 0.5, onChange: seg('on', 5) });
  const sOff = stepper({ ...TEMPO, label: 'Intervalo entre as piscadas', value: 0.25, onChange: seg('off', 5) });
  const sSuave = stepper({ ...TEMPO, label: 'Acendendo aos poucos', value: 0.15, onChange: seg('suave') });
  const sFade = stepper({ ...TEMPO, step: 0.1, label: 'Fade: apagando aos poucos', value: 0.4, onChange: (x) => mudou({ fade: Math.round(x * 10) }) });

  // paleta ao lado do teclado: arrastar uma cor até a tecla, sem rolar a página
  const DICA = 'Arraste a cor até a tecla. Clicar troca a cor marcada abaixo.';
  const outra = h('label', { class: 'cor outra', title: 'Outra cor' }, livre), dica = h('p', { class: 'muted small', role: 'status' }, DICA);
  const paleta = h('div', { class: 'paleta', style: { display: 'none' } }, h('h4', {}, 'Cores do perfil'), h('div', { class: 'cores' }, btCores, outra), dica, grupos);
  arrastavel(paleta, {
    seletor: '.cor, .grupo[data-hex]', alvo: '.kb .key',
    // "Outra cor" só tem o que arrastar depois de escolhida
    dado: (b) => { const cor = b === outra ? outra.classList.contains('on') && livre.value : b.dataset.hex; return v?.ligado && cor ? { texto: '', cor } : null; },
    soltar: (d, alvo) => { const k = board.keys.find((x) => `${x.row}-${x.col}` === alvo.dataset.rc); if (k) soltarCor(d.cor, k); },
  });
  function soltarCor(hex, k) {
    const ls = leds(k);
    if (!v?.ligado || !ls.length) return;
    // uma cor por tecla: sai da cor antiga, e cor que ficou sem tecla libera o lugar
    const antes = v.cores.map((c) => ({ cor: c.cor, teclas: new Set([...c.teclas].filter((x) => !ls.includes(x))) })), cores = antes.filter((c) => c.teclas.size);
    let g = cores.find((c) => c.cor === hex);
    if (!g) {
      if (cores.length >= MAX_CORES) { dica.textContent = `Cabem ${MAX_CORES} cores por perfil. Use uma das cores abaixo ou troque uma delas.`; return; }
      cores.push(g = { cor: hex, teclas: new Set() });
    }
    ls.forEach((x) => g.teclas.add(x));
    sel = cores.indexOf(g);
    mudou({ cores, arco: v.arco && sel > 0 && cores[0] === antes[0] }); // o arco-íris é só da primeira cor
  }

  const corpo = h('div', { class: 'aviso-grade' },
    h('section', {}, h('h4', {}, '1. Teclas'), h('p', { class: 'muted small' }, 'Arraste uma cor até a tecla, ou clique nas teclas para usar a cor marcada ao lado do teclado.'), onde,
      swArco, swTambem, btLimpar),
    h('section', {}, h('h4', {}, '2. Efeito nessas teclas'), efeitos, jeitoL1, h('h4', {}, '3. Quando'), quando, sDur, sN, sOn, sFade, sOff, swFica, sVel, sSuave, swContra),
  );
  const semFw = h('p', { class: 'warn', hidden: true });
  const topo = h('div', { class: 'aviso-pe' }, h('div', { class: 'aviso-linha' }, swLigado, resumo, ritmo), h('div', { class: 'row tight' }, estado, btTestar));
  const el = h('div', { class: 'aviso' }, semFw, topo, corpo);

  // ---- a tecla que tem a função do perfil: a da camada mais alta, como no firmware ----
  function dona() {
    if (carregou) for (let l = 3; l >= 0; l--) { const ks = board.keys.filter((k) => store.layers[l]?.[k.row]?.[k.col] === TECLA_PERFIL + p); if (ks.length) return { camada: l, ks }; }
    return null;
  }
  const nenhuma = () => !v.cores.some((g) => g.teclas.size);
  const nome = (k) => keyName(store.layers[0]?.[k.row]?.[k.col]) || `${k.row}-${k.col}`;
  const teclasDe = (g) => board.keys.filter((k) => leds(k).some((x) => g.teclas.has(x)));
  function mapaCores() {
    const m = new Map(), d = dona();
    if (d && (nenhuma() || v.tambem)) d.ks.forEach((k) => m.set(k, v.cores[0].cor));
    v.cores.forEach((g) => teclasDe(g).forEach((k) => m.set(k, g.cor)));
    return m;
  }

  function novaCor() {
    const usadas = v.cores.map((c) => c.cor);
    v.cores.push({ cor: CORES.map(([, c]) => c).find((c) => !usadas.includes(c)), teclas: new Set() });
    sel = v.cores.length - 1;
  }

  function desenhar() {
    const velho = v && v.versao < 7;
    semFw.hidden = !!v && !velho;
    semFw.textContent = velho ? `O teclado está com o firmware v${v.versao}. Grave a v7 para usar esta tela.` : 'Isto precisa do firmware modificado v7 gravado no teclado.';
    const pode = v && !velho;
    topo.style.display = corpo.style.display = pode ? '' : 'none';
    paleta.style.display = pode && visivel ? '' : 'none';
    if (!pode) { redesenhar(); return; }
    dica.textContent = DICA;
    paleta.classList.toggle('desligado', !v.ligado); paleta.inert = !v.ligado;
    corpo.classList.toggle('desligado', !v.ligado); corpo.inert = !v.ligado; btTestar.disabled = !v.ligado;
    swLigado.set(v.ligado); swTambem.set(v.tambem);
    // cores em uso
    const g = v.cores[sel], d = dona(), pisca = !v.efeito, arcoPode = !pisca && v.efeito > 1 && !SEM_ARCO.includes(v.efeito) && !sel, arcoVale = arcoPode && v.arco;
    grupos.replaceChildren(...v.cores.map((c, i) => { const n = teclasDe(c).length; return h('button', { class: 'ghost grupo' + (i === sel ? ' on' : ''), 'data-hex': c.cor, onClick: () => { sel = i; desenhar(); } },
      h('i', { class: 'ponto', style: { background: c.cor } }), n ? `${n} ${n === 1 ? 'tecla' : 'teclas'}` : i || !nenhuma() ? 'Escolha teclas' : 'Tecla do perfil'); }),
      v.cores.length < MAX_CORES && g.teclas.size ? h('button', { class: 'ghost grupo', onClick: () => { novaCor(); desenhar(); } }, '+ Outra cor') : '');
    const nomes = teclasDe(g).map(nome);
    onde.textContent = nomes.length ? nomes.slice(0, 10).join(', ') + (nomes.length > 10 ? '…' : '')
      : !nenhuma() || sel ? 'Agora clique nas teclas que vão usar esta cor.'
      : d ? `Sem teclas escolhidas, acende a tecla deste perfil: ${d.ks.map(nome).join(', ')} (${CAMADAS[d.camada]}).`
      : carregou ? 'Nenhuma tecla deste perfil tem a função dele. Escolha teclas no desenho acima.' : 'Procurando a tecla do perfil…';
    swTambem.style.display = btLimpar.style.display = nenhuma() ? 'none' : '';
    swArco.style.display = arcoPode ? '' : 'none'; swArco.set(arcoVale);
    livre.value = g.cor;
    const pronta = CORES.some(([, c]) => c === g.cor);
    btCores.forEach((b) => b.classList.toggle('on', !arcoVale && b.dataset.hex === g.cor));
    livre.parentElement.classList.toggle('on', !pronta);
    livre.parentElement.style.background = pronta ? '' : g.cor;
    // efeito e quando
    const ver = (x, on) => { x.style.display = on ? '' : 'none'; };
    btEfeitos.forEach((b) => b.classList.toggle('on', +b.dataset.efeito === (v.efeito || 1)));
    ver(jeitoL1, v.efeito < 2); if (v.efeito < 2) modoL1 = v.efeito;
    btL1.forEach((b) => b.classList.toggle('on', +b.dataset.l1 === v.efeito));
    btQuando.forEach((b) => b.classList.toggle('on', b.dataset.manter === String(v.manter)));
    ver(sN, pisca && !v.manter); ver(sOn, pisca); ver(sOff, pisca && (v.manter || v.n > 1)); ver(swFica, pisca && !v.manter);
    ver(sDur, !pisca && !v.manter); ver(sVel, v.efeito > 1); ver(swContra, v.efeito > 1);
    sN.set(v.n); sOn.set(v.on / 100); sOff.set(v.off / 100); sSuave.set(v.suave / 100); sFade.set(v.fade / 10);
    ver(sFade, pisca ? v.manter || v.n > 1 || !v.fica : !v.manter); sDur.set(v.dur / 10); sVel.set(v.vel);
    swContra.set(v.contra); swFica.set(v.fica);
    ver(ritmo, v.ligado && pisca);
    ritmo.style.setProperty('--cor', v.cores[0].cor);
    const n = v.manter ? 6 : v.n;
    const some = (d) => h('b', { class: 'some', style: { flexGrow: d } }), fd = v.fade * 10;
    ritmo.replaceChildren(...Array.from({ length: n }, (_, i) => {
      const fim = i === n - 1 && !v.manter, d = fim ? (v.fica ? 0 : fd) : Math.min(fd, v.off);
      return [h('b', { style: { flexGrow: v.on } }), d ? some(d) : null, !fim && v.off > d ? h('i', { style: { flexGrow: v.off - d } }) : null];
    }).flat().filter(Boolean), v.manter ? '' : v.fica ? h('b', { class: 'fica', style: { flexGrow: 60 } }) : h('i', { style: { flexGrow: 20 } }));
    const num = (x) => x.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), nomeEf = v.efeito === 1 ? 'a luz fica acesa, sem piscar,' : `o efeito L${v.efeito} roda`;
    resumo.textContent = !v.ligado ? 'Este perfil não acende nada quando você entra nele.'
      : pisca ? (v.manter ? 'Pisca nestas teclas enquanto você estiver neste perfil.' : `Ao entrar, pisca ${v.n} ${v.n === 1 ? 'vez' : 'vezes'} e ${v.fica ? 'fica aceso nestas teclas' : 'tudo volta ao RGB normal'}.`)
      : v.manter ? `${nomeEf[0].toUpperCase() + nomeEf.slice(1)} nestas teclas enquanto você estiver neste perfil.` : `Ao entrar, ${nomeEf} nestas teclas por ${num(v.dur / 10)} s e tudo volta ao RGB normal.`;
    redesenhar();
  }

  // prévia no teclado de cima: o ritmo do firmware, repetido com uma pausa. Devolve a intensidade (0 a 1) na posição x
  function luzAgora(x) {
    if (!v.ligado) return 0;
    const t0 = (performance.now() - inicio) / 10, pausa = 80;
    if (v.efeito) {
      const total = v.manter ? Infinity : v.dur * 10, t = v.manter ? t0 : t0 % (total + pausa);
      if (t >= total) return 0;
      const f = v.suave, g = Math.min(v.fade * 10, total / 2), k = t < f ? t / f : g && total - t < g ? (total - t) / g : 1;
      return k * k * brilhoEfeito(v.efeito, x, t * 10 * (v.efeito > 1 ? v.vel / 80 : 1));
    }
    const ciclo = v.on + v.off, fim = v.manter ? Infinity : v.n * ciclo - v.off, fd = v.fade * 10, cauda = v.fica ? 0 : fd;
    const t = v.manter ? t0 : t0 % (fim + cauda + pausa);
    if (t >= fim) return v.fica ? 1 : t - fim < cauda ? (1 - (t - fim) / cauda) ** 2 : 0;
    const y = t % ciclo, f = Math.min(v.suave, v.on), g = Math.min(fd, v.off);
    const k = y < f ? y / f : y < v.on ? 1 : y - v.on < g ? 1 - (y - v.on) / g : 0;
    return k * k;
  }
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  let tempo = null, visivel = false, marcar = true, quadro = null;
  function animar() { if (!quieto.matches) redesenhar(); }

  return {
    el, paleta,
    cor(k) {
      if (!v || v.versao < 7) return null;
      if (!quadro) { quadro = mapaCores(); queueMicrotask(() => { quadro = null; }); } // um mapa por desenho
      const c = quadro.get(k);
      return c ? mistura(c, v.ligado ? (quieto.matches ? 1 : luzAgora(leds(k)[0] ?? 0)) : 0) : null;
    },
    tecla(k, arrasto) {
      if (!v?.ligado) return;
      const g = v.cores[sel].teclas, ls = leds(k);
      if (!arrasto) marcar = !ls.some((x) => g.has(x));
      v.cores.forEach((c, i) => { if (i !== sel && marcar) ls.forEach((x) => c.teclas.delete(x)); }); // uma cor por tecla
      ls.forEach((x) => (marcar ? g.add(x) : g.delete(x)));
      mudou();
    },
    async abrir() {
      visivel = true;
      if (v) desenhar();
      if (!v) {
        try { v = await lerAviso(p); v.fade = Math.min(v.fade, 25); } catch { v = null; }
        desenhar();
        if (v?.versao >= 7) {
          for (let l = 0; l < 4; l++) if (!store.layers[l]) { try { await loadLayer(l); } catch {} }
          carregou = true;
          desenhar();
        }
      }
      clearInterval(tempo);
      if (visivel) tempo = setInterval(() => (el.isConnected ? v && animar() : clearInterval(tempo)), 33);
    },
    fechar() { visivel = false; paleta.style.display = 'none'; clearInterval(tempo); if (espera) gravar(); },
  };
}
