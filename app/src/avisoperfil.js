// Iluminação > Avançado > Luz do perfil: como o teclado mostra em que perfil você está. Teclas, cores e ritmo livres, por perfil.
// Fica salvo no teclado (firmware modificado v6). Sem tecla escolhida, acende a própria tecla do perfil (0xF205 + perfil).
import { h, log, toggle, stepper, rgbToHex, hexToRgb } from './ui.js';
import { store, loadLayer } from './store.js';
import { keyName } from './keyboard.js';
import { lerAviso, gravarAviso, testarAviso, SEM_PARAR, MAX_CORES } from './pawsluz.js';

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
// jeito de acender -> piscadas e "fica aceso"
const MODOS = [['pisca', 'Pisca e apaga'], ['fica', 'Pisca e fica aceso'], ['aceso', 'Sempre aceso'], ['pulsa', 'Pulsa sem parar']];
const modoDe = (v) => (v.n === SEM_PARAR ? 'pulsa' : !v.n ? 'aceso' : v.fica ? 'fica' : 'pisca');

const EFEITOS = Array.from({ length: 16 }, (_, i) => i + 1); // L17 a L20 só acendem ao digitar
const SEM_ARCO = [5, 6, 7]; // o firmware usa a cor escolhida nestes

// leds(k): posições (linha*15+coluna) que uma tecla ocupa; redesenhar(): pinta o teclado de cima
export function criarAviso({ board, leds, redesenhar }) {
  const p = Math.max(0, store.configs.findIndex((c) => c.key === store.currentConfig)), perfil = store.currentConfig;
  let aoVivoAte = 0;
  let v = null, sel = 0, carregou = false, inicio = performance.now(), piscadas = 1, espera = null;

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
  const btTestar = h('button', { onClick: async () => { inicio = performance.now(); await gravar(); try { await testarAviso(); if (v.fx.ligado) aoVivoAte = performance.now() + v.fx.dur * 100 + 150; } catch (e) { log('✗ Luz do perfil: ' + (e?.message || e)); } } }, 'Testar no teclado');
  const ritmo = h('div', { class: 'ritmo', 'aria-hidden': 'true' }), resumo = h('p', {});

  const grupos = h('div', { class: 'grupos' }), onde = h('p', { class: 'small aviso-onde' });
  const livre = h('input', { type: 'color', 'aria-label': 'Outra cor', onInput: (e) => pintar(e.target.value) });
  const btCores = CORES.map(([nome, hex]) => h('button', { class: 'cor', title: nome, 'aria-label': nome, 'data-hex': hex, style: { background: hex }, onClick: () => pintar(hex) }));
  const swTambem = toggle({ label: 'Acender também a tecla do perfil', onChange: (on) => mudou({ tambem: on }) });
  const btLimpar = h('button', { class: 'ghost', onClick: () => { v.cores = [{ cor: v.cores[0].cor, teclas: new Set() }]; sel = 0; mudou({ tambem: false }); } }, 'Voltar para a tecla do perfil');
  const pintar = (hex) => { v.cores[sel].cor = hex; mudou(); };

  // ---- tipo: teclas ou um efeito no teclado todo ----
  const fx = (patch) => { Object.assign(v.fx, patch); mudou(); };
  const btTipos = [[false, 'Teclas', 'A tecla do perfil ou as que você escolher'], [true, 'Efeito no teclado todo', 'Roda uma vez ao entrar e volta ao seu RGB']].map(([on, t, d]) =>
    h('button', { class: 'ghost tipo', 'data-tipo': on ? 'efeito' : 'teclas', onClick: () => { sel = 0; fx({ ligado: on }); } }, h('b', {}, t), h('small', {}, d)));
  const tipos = h('div', { class: 'tipos' }, btTipos);
  const btEfeitos = EFEITOS.map((n) => h('button', { class: 'mode', 'data-efeito': n, onClick: () => fx({ efeito: n }) }, `L${n}`));
  const sDur = stepper({ label: 'Duração', min: 0.3, max: 10, step: 0.1, value: 1.5, unit: 's', onChange: (x) => fx({ dur: Math.round(x * 10) }) });
  const sVel = stepper({ label: 'Velocidade', min: 1, max: 100, step: 1, value: 80, onChange: (x) => fx({ vel: x }) });
  const swContra = toggle({ label: 'Sentido contrário', onChange: (on) => fx({ contra: on }) });
  const swArco = toggle({ label: 'Arco-íris no teclado todo', onChange: (on) => fx({ arco: on }) });
  const btModos = MODOS.map(([id, nome]) => h('button', { class: 'ghost', 'data-modo': id, onClick: () => {
    if (v.n && v.n !== SEM_PARAR) piscadas = v.n;
    mudou({ n: id === 'pulsa' ? SEM_PARAR : id === 'aceso' ? 0 : piscadas, fica: id === 'fica' || id === 'aceso' });
  } }, nome));
  const seg = (campo) => (x) => mudou({ [campo]: Math.round(x * 100) });
  const sN = stepper({ label: 'Quantas piscadas', min: 1, max: 20, step: 1, value: 1, unit: 'x', onChange: (x) => mudou({ n: x }) });
  const sOn = stepper({ label: 'Tempo aceso', min: 0.05, max: 2.5, step: 0.05, value: 0.5, unit: 's', onChange: seg('on') });
  const sOff = stepper({ label: 'Tempo apagado', min: 0.05, max: 2.5, step: 0.05, value: 0.25, unit: 's', onChange: seg('off') });
  const sSuave = stepper({ label: 'Suavidade ao acender e apagar', min: 0, max: 1.25, step: 0.05, value: 0.15, unit: 's', onChange: seg('suave') });

  const ajuda = h('p', { class: 'muted small' }), modosLuz = h('div', { class: 'modos-luz' }, btModos), efeitos = h('div', { class: 'modes' }, btEfeitos);
  const corpo = h('div', { class: 'aviso-grade' },
    h('section', {}, h('h4', {}, 'Teclas e cores'), ajuda, grupos, swArco, onde,
      h('div', { class: 'cores' }, btCores, h('label', { class: 'cor outra', title: 'Outra cor' }, livre)), swTambem, btLimpar),
    h('section', {}, h('h4', {}, 'Como acende'), modosLuz, sN, sOn, sOff, sSuave, efeitos, sDur, sVel, swContra),
  );
  const semFw = h('p', { class: 'warn', hidden: true });
  const topo = h('div', { class: 'aviso-pe' }, h('div', { class: 'aviso-linha' }, swLigado, resumo, ritmo), h('div', { class: 'row tight' }, estado, btTestar));
  const el = h('div', { class: 'aviso' }, semFw, topo, tipos, corpo);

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
    if (v.fx.ligado) {
      board.keys.forEach((k) => m.set(k, v.cores[0].cor));
      v.cores.slice(1).forEach((g) => teclasDe(g).forEach((k) => m.set(k, g.cor)));
      return m;
    }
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
    const velho = v && v.versao < 6;
    semFw.hidden = !!v && !velho;
    semFw.textContent = velho ? 'O teclado está com o firmware v5: "ficar aceso" só funciona segurando a Fn, e não há suavidade nem várias cores. Grave a v6.' : 'Isto precisa do firmware modificado v6 gravado no teclado.';
    topo.style.display = corpo.style.display = v ? '' : 'none';
    tipos.style.display = v && !velho && v.ligado ? '' : 'none';
    if (!v) { redesenhar(); return; }
    corpo.classList.toggle('desligado', !v.ligado); corpo.inert = !v.ligado; btTestar.disabled = !v.ligado;
    swLigado.set(v.ligado); swTambem.set(v.tambem);
    // cores em uso
    const g = v.cores[sel], d = dona(), modo = modoDe(v), e = v.fx, arcoVale = e.arco && !SEM_ARCO.includes(e.efeito);
    btTipos.forEach((b) => b.classList.toggle('on', (b.dataset.tipo === 'efeito') === e.ligado));
    ajuda.textContent = e.ligado ? 'A primeira cor vale para o teclado todo. Clique em teclas no desenho acima para dar outra cor a elas.' : 'Clique ou arraste no teclado acima para escolher as teclas.';
    grupos.replaceChildren(...v.cores.map((c, i) => { const n = teclasDe(c).length; return h('button', { class: 'ghost grupo' + (i === sel ? ' on' : ''), onClick: () => { sel = i; desenhar(); } },
      h('i', { class: 'ponto', style: { background: c.cor } }), e.ligado && !i ? (arcoVale ? 'Arco-íris' : 'Teclado todo') : n ? `${n} ${n === 1 ? 'tecla' : 'teclas'}` : i || !nenhuma() ? 'Escolha teclas' : 'Tecla do perfil'); }),
      !velho && v.cores.length < MAX_CORES && (g.teclas.size || (e.ligado && !sel)) ? h('button', { class: 'ghost grupo', onClick: () => { novaCor(); desenhar(); } }, '+ Outra cor') : '');
    const nomes = e.ligado && !sel ? [] : teclasDe(g).map(nome);
    onde.textContent = e.ligado && !sel ? '' : nomes.length ? nomes.slice(0, 10).join(', ') + (nomes.length > 10 ? '…' : '')
      : !nenhuma() || sel ? 'Agora clique nas teclas que vão usar esta cor.'
      : d ? `Sem teclas escolhidas, acende a tecla deste perfil: ${d.ks.map(nome).join(', ')} (${CAMADAS[d.camada]}).`
      : carregou ? 'Nenhuma tecla deste perfil tem a função dele. Escolha teclas no desenho acima.' : 'Procurando a tecla do perfil…';
    swTambem.style.display = btLimpar.style.display = nenhuma() || e.ligado ? 'none' : '';
    swArco.style.display = e.ligado && !sel ? '' : 'none';
    swArco.set(arcoVale); swArco.querySelector('input').disabled = SEM_ARCO.includes(e.efeito);
    const semCor = e.ligado && !sel && arcoVale;
    btCores[0].parentElement.style.display = semCor ? 'none' : '';
    livre.value = g.cor;
    const pronta = CORES.some(([, c]) => c === g.cor);
    btCores.forEach((b) => b.classList.toggle('on', b.dataset.hex === g.cor));
    livre.parentElement.classList.toggle('on', !pronta);
    livre.parentElement.style.background = pronta ? '' : g.cor;
    // ritmo
    btModos.forEach((b) => { b.classList.toggle('on', b.dataset.modo === modo); b.hidden = velho && b.dataset.modo === 'pulsa'; });
    const ver = (x, on) => { x.style.display = on ? '' : 'none'; };
    ver(modosLuz, !e.ligado); ver(sN, !e.ligado && (modo === 'pisca' || modo === 'fica'));
    ver(sOn, !e.ligado && modo !== 'aceso'); ver(sOff, !e.ligado && modo !== 'aceso'); ver(sSuave, !e.ligado && !velho);
    ver(efeitos, e.ligado); ver(sDur, e.ligado); ver(sVel, e.ligado); ver(swContra, e.ligado);
    btEfeitos.forEach((b) => b.classList.toggle('on', +b.dataset.efeito === e.efeito));
    sDur.set(e.dur / 10); sVel.set(e.vel); swContra.set(e.contra);
    if (v.n && v.n !== SEM_PARAR) sN.set(v.n);
    sOn.set(v.on / 100); sOff.set(v.off / 100); sSuave.set(v.suave / 100);
    const n = modo === 'pulsa' ? 6 : v.n;
    ritmo.style.setProperty('--cor', v.cores[0].cor);
    ritmo.style.display = v.ligado && !e.ligado ? '' : 'none';
    ritmo.replaceChildren(...Array.from({ length: n }, (_, i) => [h('b', { style: { flexGrow: v.on } }), i < n - 1 ? h('i', { style: { flexGrow: v.off } }) : null]).flat().filter(Boolean),
      ...(modo === 'pulsa' ? [] : [v.fica ? h('b', { class: 'fica', style: { flexGrow: 60 } }) : h('i', { style: { flexGrow: 30 } })]));
    const s = ((v.n * v.on + (v.n - 1) * v.off) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
    resumo.textContent = !v.ligado ? 'Este perfil não acende nada quando você entra nele.'
      : e.ligado ? `Ao entrar, o efeito L${e.efeito} roda no teclado todo por ${(e.dur / 10).toLocaleString('pt-BR')} s e volta ao seu RGB.`
      : { aceso: 'Fica aceso enquanto você estiver neste perfil.', pulsa: 'Pulsa enquanto você estiver neste perfil.', pisca: `Ao entrar, pisca ${v.n} ${v.n === 1 ? 'vez' : 'vezes'} (${s} s) e apaga.`, fica: `Ao entrar, pisca ${v.n} ${v.n === 1 ? 'vez' : 'vezes'} (${s} s) e fica aceso.` }[modo];
    redesenhar();
  }

  // prévia no teclado de cima: o mesmo ritmo do firmware, repetido com uma pausa
  function luzAgora() {
    if (!v.ligado) return 0;
    if (v.fx.ligado) return 0.5; // o movimento só dá para ver no teclado: o desenho mostra as cores
    const ciclo = v.on + v.off, t0 = (performance.now() - inicio) / 10, par = v.n === SEM_PARAR, total = par ? Infinity : v.n ? v.n * ciclo - v.off : 0;
    const t = par ? t0 : t0 % (total + 120);
    if (t >= total) return v.fica ? 1 : 0;
    const x = t % ciclo, f = Math.min(v.suave, v.on / 2), ultima = t >= total - v.on;
    if (x >= v.on) return 0;
    const k = x < f ? x / f : x > v.on - f && !(ultima && v.fica) ? (v.on - x) / f : 1;
    return k * k;
  }
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  let anterior = -1, tempo = null, visivel = false, marcar = true, quadro = null;
  function animar() { const l = performance.now() < aoVivoAte ? 'leds' : quieto.matches ? 1 : luzAgora(); if (l !== anterior) { anterior = l; redesenhar(); } }

  return {
    el,
    aoVivo: () => performance.now() < aoVivoAte,
    cor(k) {
      if (!v) return null;
      if (!quadro) { quadro = mapaCores(); queueMicrotask(() => { quadro = null; }); } // um mapa por desenho
      const c = quadro.get(k);
      return c ? mistura(c, v.ligado ? (quieto.matches ? 1 : luzAgora()) : 0) : null;
    },
    tecla(k, arrasto) {
      if (!v?.ligado) return;
      if (v.fx.ligado && !sel) { // a primeira cor é do teclado todo: a tecla vai para outra cor
        const i = v.cores.findIndex((c, j) => j && leds(k).some((x) => c.teclas.has(x)));
        if (i > 0) sel = i; else if (v.cores.length < MAX_CORES) novaCor(); else sel = 1;
      }
      const g = v.cores[sel].teclas, ls = leds(k);
      if (!arrasto) marcar = !ls.some((x) => g.has(x));
      v.cores.forEach((c, i) => { if (i !== sel && marcar) ls.forEach((x) => c.teclas.delete(x)); }); // uma cor por tecla
      ls.forEach((x) => (marcar ? g.add(x) : g.delete(x)));
      mudou();
    },
    async abrir() {
      visivel = true;
      if (!v) {
        try { v = await lerAviso(p); } catch { v = null; }
        if (v && v.n && v.n !== SEM_PARAR) piscadas = v.n;
        desenhar();
        if (v) {
          for (let l = 0; l < 4; l++) if (!store.layers[l]) { try { await loadLayer(l); } catch {} }
          carregou = true;
          desenhar();
        }
      }
      clearInterval(tempo);
      if (visivel) tempo = setInterval(() => (el.isConnected ? v && animar() : clearInterval(tempo)), 33);
    },
    fechar() { visivel = false; clearInterval(tempo); if (espera) gravar(); },
  };
}
