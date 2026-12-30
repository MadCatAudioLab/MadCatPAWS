// Iluminação > Luz do perfil: como o teclado mostra em que perfil você está. Teclas, cores e ritmo livres, por perfil.
// Fica salvo no teclado (firmware modificado v7). Sem tecla escolhida, acende a própria tecla do perfil (0xF205 + perfil).
import { rotulo } from './rotulo.js';
import { h, log, toggle, stepper, rgbToHex, hexToRgb } from './ui.js';
import { store, loadLayer } from './store.js';
import { keyName } from './keyboard.js';
import { lerAviso, gravarAviso, comBrilho, MAX_CORES, INDICA } from './pawsluz.js';
import { madcat } from './chave.js';
import { icon } from './icons.js';
import { montarPadrao, estadoPadrao, ligarPadrao, lerIndicacao, salvarIndicacao, apagarIndicacao, quadroEm, duracaoPadrao, paraJson, deJson } from './padraoluz.js';
import { brilhoEfeito } from './previas.js';
import { comIndicacao } from './indicacao.js';
import { arrastavel } from './arrastar.js';

const CORES = [['Vermelho', '#ff0000'], ['Laranja', '#ff6000'], ['Amarelo', '#ffff00'], ['Verde', '#00ff00'], ['Ciano', '#00ffff'], ['Azul', '#0000ff'], ['Roxo', '#8000ff'], ['Rosa', '#ff00ff'], ['Branco', '#ffffff']];
const CAMADAS = ['camada principal', 'Fn1', 'Fn2', 'Fn3'];
export const TECLA_PERFIL = 0xf205;
export const telaPedida = { tela: null }; // a tela de Iluminação abre direto nesta: 'aviso' ou 'caps'
let salvarJa = null; // gravação pendente: precisa sair antes de trocar de perfil

// troca o perfil no teclado e abre (ou recarrega) a tela pedida da Iluminação nele
export async function irParaPerfil(p, tela = 'aviso') {
  const key = store.configs[p]?.key;
  telaPedida.tela = tela;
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
// captura: gravar as cores do EchoRGB, da tela de Iluminação
export function criarAviso({ board, leds, redesenhar, captura }) {
  const p = Math.max(0, store.configs.findIndex((c) => c.key === store.currentConfig)), perfil = store.currentConfig;
  const novo = madcat(INDICA);
  let v = null, sel = 0, carregou = false, inicio = performance.now(), espera = null;

  // ---- gravação: espera parar de mexer e manda só o que mudou ----
  const estado = h('p', { class: 'small erro', role: 'status', hidden: true }); // só aparece se o teclado não confirmar
  async function gravar() {
    clearTimeout(espera); espera = null;
    if (salvarJa === gravar) salvarJa = null;
    if (store.currentConfig !== perfil) return; // o perfil mudou pelo teclado: não grava no perfil errado
    try { await gravarAviso(p, v); estado.hidden = true; }
    catch (e) { log('✗ Luz do perfil: ' + (e?.message || e)); estado.hidden = false; estado.textContent = 'O teclado não confirmou. Veja o Log (clique na versão, embaixo do menu).'; }
  }
  function mudou(patch = {}) {
    Object.assign(v, patch);
    inicio = performance.now();
    clearTimeout(espera); espera = setTimeout(gravar, 350); salvarJa = gravar;
    desenhar();
  }

  // ---- controles ----
  const swLigado = toggle({ label: 'Mostrar com luz que estou neste perfil', onChange: (on) => mudou({ ligado: on }) });

  const grupos = h('div', { class: 'grupos' }), onde = h('p', { class: 'small aviso-onde' });
  const livre = h('input', { type: 'color', 'aria-label': 'Outra cor', onInput: (e) => pintar(e.target.value) });
  const btCores = CORES.map(([nome, hex]) => h('button', { class: 'cor', title: nome, 'aria-label': nome, 'data-hex': hex, style: { background: hex }, onClick: () => pintar(hex) }));
  const swTambem = toggle({ label: 'Acender também a tecla do perfil', onChange: (on) => mudou({ tambem: on }) });
  const btLimpar = h('button', { class: 'ghost', onClick: () => { v.cores = [{ cor: v.cores[0].cor, teclas: new Set() }]; sel = 0; mudou({ tambem: false }); } }, 'Voltar para a tecla do perfil');
  const pintar = (hex) => { v.cores[sel].cor = hex; mudou(sel ? {} : { arco: false }); };

  const btEfeitos = EFEITOS.map(([n, nome]) => h('button', { class: 'mode', 'data-efeito': n, onClick: () => !captura.emUso() && mudou({ efeito: n === 1 ? modoL1 : n, cap: false }) }, nome));
  let modoL1 = 0; // último jeito usado no L1
  const btL1 = [[1, 'Estático'], [0, 'Piscar']].map(([n, t]) => h('button', { class: 'mode', 'data-l1': n, onClick: () => mudou({ efeito: n }) }, t));
  const jeitoL1 = h('div', { class: 'jeito-l1', role: 'group', 'aria-label': 'Jeito do L1' }, btL1);
  const efeitos = h('div', { class: 'modes' }, btEfeitos);
  const btQuando = [[false, 'Só ao entrar no perfil', 'Depois volta a iluminação'], [true, 'Manter nestas teclas', 'Enquanto você estiver neste perfil']].map(([m, t, d]) =>
    h('button', { class: 'ghost tipo', 'data-manter': String(m), onClick: () => mudou({ manter: m }) }, h('b', {}, t), h('small', {}, d)));
  const quando = h('div', { class: 'tipos' }, btQuando);
  const sDur = stepper({ label: 'Duração', min: 0.3, max: novo ? 25 : 10, step: 0.1, dec: 2, value: 2, unit: 's', onChange: (x) => mudou({ dur: Math.round(x * 10) }) });
  const sBri = stepper({ label: 'Brilho', min: 1, max: 100, step: 1, value: 100, onChange: (x) => mudou({ bri: x }) });
  const sVel = stepper({ label: 'Velocidade', min: 1, max: 100, step: 1, value: 80, onChange: (x) => mudou({ vel: x }) });
  const sVelCap = stepper({ label: 'Velocidade', min: 2, max: 100, step: 2, value: 50, onChange: (x) => mudou({ velCap: Math.max(2, Math.round(x / 2) * 2) }) }); // a do padrão capturado, separada da dos Ls
  const swContra = toggle({ label: 'Sentido contrário', onChange: (on) => mudou({ contra: on }) });
  const swArco = toggle({ label: 'Arco-íris nesta cor', onChange: (on) => mudou({ arco: on }) });
  const swFica = toggle({ label: 'Depois de piscar, ficar aceso', onChange: (on) => mudou({ fica: on }) });
  const notaCap = h('p', { class: 'muted small' });
  const seg = (campo, minimo = 0) => (x) => mudou({ [campo]: Math.max(minimo, Math.round(x * 100)) });
  const TEMPO = { min: 0, max: 2.5, step: 0.05, dec: 2, unit: 's' }; // mesma régua em todos: 1,00 s fica no mesmo ponto
  const sN = stepper({ label: 'Quantas piscadas', min: 1, max: 20, step: 1, value: 1, unit: 'x', onChange: (x) => mudou({ n: x }) });
  const sOn = stepper({ ...TEMPO, label: 'Tempo aceso', value: 0.5, onChange: seg('on', 5) });
  const sOff = stepper({ ...TEMPO, label: 'Intervalo entre as piscadas', value: 0.25, onChange: seg('off', 5) });
  const sSuave = stepper({ ...TEMPO, label: 'Acendendo aos poucos', value: 0.15, onChange: seg('suave') });
  const sFade = stepper({ ...TEMPO, step: 0.1, label: 'Fade: apagando aos poucos', value: 0.4, onChange: (x) => mudou({ fade: Math.round(x * 10) }) });

  // v15: a indicação junto da iluminação (como sempre foi) ou antes dela
  const btOrdem = [[false, 'Misturar', 'Toca junto com a iluminação'], [true, 'Primeiro a indicação', 'A iluminação só entra quando ela terminar']].map(([a, t, d]) =>
    h('button', { class: 'ghost tipo', 'data-antes': String(a), onClick: () => mudou({ antes: a }) }, h('b', {}, t), h('small', {}, d)));
  const ordem = h('div', { class: 'tipos ordem' }, btOrdem);
  const sEspera = stepper({ label: 'Tempo até a iluminação entrar', min: 0.3, max: 25, step: 0.1, dec: 2, value: 2, unit: 's', onChange: (x) => mudou({ espera: Math.round(x * 10) }) });

  // v15: o padrão do EchoRGB como indicação. Toca uma volta só
  const DICA_CAP = 'Captura o padrão que está ativo no EchoRGB. Ele toca uma vez, no teclado todo, ao entrar neste perfil.';
  let padrao = null, parar = false; // padrao: bytes do que está salvo no teclado
  const btCap = h('button', { class: 'mode capturar', title: DICA_CAP, onClick: () => (captura.emUso() ? (parar = true) : padrao ? mudou({ cap: !v.cap }) : capturar()) });
  const mini = (rotulo, fn) => h('button', { class: 'ghost small-btn', onClick: fn }, rotulo), txCap = h('p', { class: 'muted small', role: 'status' });
  const btOutro = mini('Capturar outro', () => capturar()), btApagar = mini('Apagar', () => trabalhar(async () => { await apagarIndicacao(); padrao = null; if (v.cap) mudou({ cap: false }); dizer('Padrão apagado.'); }));
  const btBaixar = h('button', { class: 'ghost small-btn', title: 'Baixar o padrão salvo num arquivo, para guardar ou modificar', 'aria-label': 'Baixar padrão', onClick: () => baixar() }, icon('Download', 16));
  const btCarregar = h('button', { class: 'ghost small-btn', title: 'Carregar um arquivo de padrão e salvar no teclado', 'aria-label': 'Carregar padrão', onClick: () => carregar() }, icon('Upload', 16));
  const capBox = h('div', { class: 'captura', style: { display: novo ? '' : 'none' } }, btCap, h('p', { class: 'muted small' }, DICA_CAP), txCap, h('div', { class: 'row tight' }, btOutro, btApagar, btBaixar, btCarregar));
  const dizer = (x) => { txCap.textContent = x; };
  const salvando = (f) => dizer(`Salvando no teclado: ${Math.round(f * 100)}%`), contar = (r) => (r.compactou ? ' O padrão da iluminação perdeu um pouco de detalhe para os dois caberem.' : '');
  // nada mais mexe na luz enquanto isso; as mudanças que esperavam saem antes
  async function trabalhar(fn) {
    if (captura.emUso()) return;
    captura.emUso(true); desenhar();
    try { if (espera) await gravar(); await fn(); }
    catch (e) { log('✗ Indicação capturada: ' + (e?.message || e)); dizer('Não deu para salvar. O motivo está no Log.'); }
    finally { captura.emUso(false); if (v) desenhar(); }
  }
  async function usar(bytes, frase) {
    const r = await salvarIndicacao(bytes, salvando); padrao = await lerIndicacao(); if (!padrao) throw new Error('o teclado não devolveu o padrão inteiro');
    mudou({ cap: true, ligado: true, velCap: 50 }); dizer(frase() + contar(r));
  }
  function capturar() {
    parar = false;
    return trabalhar(async () => {
      const e = await estadoPadrao(); let g, ciclo;
      if (e.ligado) { await ligarPadrao(false); await new Promise((r) => setTimeout(r, 300)); } // para não capturar o do próprio teclado
      try { ({ g, ciclo } = await captura.gravarCores(dizer, () => parar || !el.isConnected)); } finally { if (e.ligado) await ligarPadrao(true, e.segue); }
      if (parar || !el.isConnected) { dizer('Captura cancelada. Nada foi salvo.'); return; }
      if (g.quadros.length < 2) { dizer('As cores não mudaram. Deixe o padrão tocando no EchoRGB e tente de novo.'); return; }
      dizer('Preparando o padrão…'); await new Promise((r) => setTimeout(r, 30));
      if (!montarPadrao(g, ciclo, captura.leds())) { dizer('Todas as teclas estavam apagadas. Nada foi salvo.'); return; }
      await usar((tam) => montarPadrao(g, ciclo, captura.leds(), tam).bytes, () => `Salvo: uma volta dura ${(duracaoPadrao(padrao) / 1000).toFixed(1).replace('.', ',')} s. Feche o EchoRGB e troque de perfil para ver.`);
    });
  }
  function baixar() {
    const nome = store.configs?.find((c) => c.key === perfil)?.name?.replace(/[^\p{L}\p{N} ._-]/gu, '') || 'perfil', a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(paraJson(padrao), null, 1)], { type: 'application/json' })), download: `indicacao-${nome}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); dizer('Padrão baixado. O arquivo está em Downloads.');
  }
  function carregar() {
    const input = h('input', { type: 'file', accept: '.json,application/json' });
    input.addEventListener('change', async () => {
      if (!input.files[0]) return; let b;
      try { let j; try { j = JSON.parse(await input.files[0].text()); } catch { j = null; } b = deJson(j); } catch (e) { dizer(e.message); return; }
      trabalhar(() => usar(b, () => 'Padrão carregado e salvo no teclado.'));
    });
    input.click();
  }

  // arrastar uma cor até a tecla. As cores vêm logo no começo do cartão, para caberem na tela junto com o teclado
  const DICA = 'Arraste a cor até a tecla, ou clique nas teclas para usar a cor marcada abaixo.';
  const outra = h('label', { class: 'cor outra', title: 'Outra cor' }, livre), dica = h('p', { class: 'muted small', role: 'status' }, DICA);
  const paleta = h('div', { class: 'paleta' }, h('div', { class: 'cores' }, btCores, outra), dica, grupos);
  arrastavel(paleta, {
    seletor: '.cor, .grupo[data-hex]', alvo: '.kb .key',
    // "Outra cor" só tem o que arrastar depois de escolhida
    dado: (b) => { const cor = b === outra ? outra.classList.contains('on') && livre.value : b.dataset.hex; return v?.ligado && !v.cap && cor ? { texto: '', cor } : null; },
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

  // mesma organização da aba Básico: cores | modo de luz | ajustes. A chave fica fora dos cartões, que apagam com ela
  const cartoes = [
    h('div', { class: 'card' }, h('h3', {}, 'Cores'), paleta, onde, swArco, swTambem, btLimpar),
    h('div', { class: 'card' }, h('h3', {}, 'Modo de luz'), efeitos, jeitoL1, capBox),
    h('div', { class: 'card aviso-ajustes' }, h('h3', {}, 'Ajustes'), sBri, sVel, sVelCap, quando, ordem, notaCap, sEspera, sDur, sN, sOn, sFade, sOff, swFica, sSuave, swContra),
  ];
  const corpo = h('div', { class: 'cards light-cards aviso-grade' }, cartoes[0], h('div', { class: 'aviso-meio' }, cartoes[1], swLigado, estado), cartoes[2]);
  const semFw = h('p', { class: 'warn', hidden: true });
  const el = h('div', { class: 'aviso' }, semFw, corpo);

  // ---- a tecla que tem a função do perfil: a da camada mais alta, como no firmware ----
  function dona() {
    if (carregou) for (let l = 3; l >= 0; l--) { const ks = board.keys.filter((k) => store.layers[l]?.[k.row]?.[k.col] === TECLA_PERFIL + p); if (ks.length) return { camada: l, ks }; }
    return null;
  }
  const nenhuma = () => !v.cores.some((g) => g.teclas.size);
  const nome = (k) => rotulo(k) || `${k.row}-${k.col}`;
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
    corpo.style.display = pode ? '' : 'none';
    if (!pode) { redesenhar(); return; }
    dica.textContent = DICA;
    cartoes.forEach((c) => { c.classList.toggle('desligado', !v.ligado); c.inert = !v.ligado; });
    swLigado.set(v.ligado); swTambem.set(v.tambem);
    // cores em uso
    const g = v.cores[sel], d = dona(), cap = novo && v.cap, pisca = !cap && !v.efeito, arcoPode = !cap && !pisca && v.efeito > 1 && !SEM_ARCO.includes(v.efeito) && !sel, arcoVale = arcoPode && v.arco;
    grupos.replaceChildren(...v.cores.map((c, i) => { const n = teclasDe(c).length; return h('button', { class: 'ghost grupo' + (i === sel ? ' on' : ''), 'data-hex': c.cor, onClick: () => { sel = i; desenhar(); } },
      h('i', { class: 'ponto', style: { background: c.cor } }), n ? `${n} ${n === 1 ? 'tecla' : 'teclas'}` : i || !nenhuma() ? 'Escolha teclas' : 'Tecla do perfil'); }),
      v.cores.length < MAX_CORES && g.teclas.size ? h('button', { class: 'ghost grupo', onClick: () => { novaCor(); desenhar(); } }, '+ Outra cor') : '');
    onde.hidden = teclasDe(g).length > 0; // o desenho já mostra quais são
    onde.textContent = !nenhuma() || sel ? 'Agora clique nas teclas que vão usar esta cor.'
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
    btEfeitos.forEach((b) => b.classList.toggle('on', !cap && +b.dataset.efeito === (v.efeito || 1)));
    ver(jeitoL1, !cap && v.efeito < 2); if (v.efeito < 2) modoL1 = v.efeito;
    btL1.forEach((b) => b.classList.toggle('on', +b.dataset.l1 === v.efeito));
    btQuando.forEach((b) => b.classList.toggle('on', b.dataset.manter === String(v.manter)));
    ver(sN, pisca && !v.manter); ver(sOn, pisca); ver(sOff, pisca && (v.manter || v.n > 1)); ver(swFica, pisca && !v.manter);
    ver(sDur, !cap && !pisca && !v.manter); ver(sVel, !cap && v.efeito > 1); ver(sVelCap, cap); ver(sBri, !cap && !arcoVale); sBri.set(v.bri); sVelCap.set(v.velCap); ver(swContra, !cap && v.efeito > 1);
    sN.set(v.n); sOn.set(v.on / 100); sOff.set(v.off / 100); sSuave.set(v.suave / 100); sFade.set(v.fade / 10);
    ver(sFade, cap || (pisca ? v.manter || v.n > 1 || !v.fica : !v.manter)); sDur.set(v.dur / 10); sVel.set(v.vel);
    swContra.set(v.contra); swFica.set(v.fica);
    // v15
    ver(quando, !cap); ver(ordem, novo); ver(notaCap, cap); ver(sEspera, novo && !cap && v.antes && v.manter); sEspera.set(v.espera / 10);
    btOrdem.forEach((b) => b.classList.toggle('on', b.dataset.antes === String(v.antes)));
    cartoes[0].classList.toggle('desligado', !v.ligado || cap); cartoes[0].inert = !v.ligado || cap; // o padrão capturado traz as próprias cores e teclas
    if (cap && padrao) notaCap.textContent = `Toca uma vez: ${(duracaoPadrao(padrao) * 50 / Math.max(5, v.velCap) / 1000).toFixed(1).replace('.', ',')} s. Velocidade 50 = igual ao capturado.`;
    const uso = captura.emUso();
    btCap.replaceChildren(icon('CircleDot', 20), h('span', {}, uso ? 'Parar' : 'Capturar e Salvar')); btCap.classList.toggle('on', cap && !uso); btCap.setAttribute('aria-pressed', String(cap));
    btOutro.hidden = btApagar.hidden = btBaixar.hidden = !padrao || uso; btCarregar.hidden = uso;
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

  // lê do teclado uma vez só; a tela desta aba e o desenho da aba Básico usam o mesmo ajuste
  let lendo = null, leu = false;
  const ler = () => (lendo ??= (async () => {
    try { v = await lerAviso(p); if (v) v.fade = Math.min(v.fade, 25); } catch { v = null; }
    if (v && novo) { try { padrao = await lerIndicacao(); } catch (e) { log('✗ Indicação capturada: ' + (e?.message || e)); } if (!padrao) v.cap = false; }
    if (v?.versao >= 7) {
      if (visivel) desenhar();
      for (let l = 0; l < 4; l++) if (!store.layers[l]) { try { await loadLayer(l); } catch {} }
      carregou = true;
    }
    leu = true;
    if (!v) lendo = null; // falhou: tenta de novo ao abrir
  })());

  return {
    el, ler,
    // a grade de cores com a indicação por cima, t ms depois de entrar no perfil; undefined = ainda não leu o ajuste
    compor: (frame, t, apagada) => (!leu ? undefined : v ? comIndicacao(frame, { ...v, cores: v.cores.map((c) => ({ ...c, cor: comBrilho(c.cor, v.bri) })) }, padrao, t, (dona()?.ks ?? []).flatMap(leds), apagada) : null),
    cor(k) {
      if (!v || v.versao < 7) return null;
      if (novo && v.cap) {
        if (!padrao || !v.ligado) return null;
        if (!quadro) { const total = duracaoPadrao(padrao) * 50 / Math.max(5, v.velCap), t = (performance.now() - inicio) % (total + 800); quadro = quieto.matches ? quadroEm(padrao, 0) : t < total ? quadroEm(padrao, t * Math.max(5, v.velCap) / 50) : []; queueMicrotask(() => { quadro = null; }); }
        const c = leds(k).map((x) => quadro[x]).find((x) => x && (x[0] || x[1] || x[2]));
        return c ? rgbToHex({ R: c[0], G: c[1], B: c[2] }) : null;
      }
      if (!quadro) { quadro = mapaCores(); queueMicrotask(() => { quadro = null; }); } // um mapa por desenho
      const c = quadro.get(k);
      return c ? mistura(comBrilho(c, 40 + v.bri * 0.6), v.ligado ? (quieto.matches ? 1 : luzAgora(leds(k)[0] ?? 0)) : 0) : null;
    },
    tecla(k, arrasto) {
      if (!v?.ligado || v.cap || captura.emUso()) return;
      const g = v.cores[sel].teclas, ls = leds(k);
      if (!arrasto) marcar = !ls.some((x) => g.has(x));
      v.cores.forEach((c, i) => { if (i !== sel && marcar) ls.forEach((x) => c.teclas.delete(x)); }); // uma cor por tecla
      ls.forEach((x) => (marcar ? g.add(x) : g.delete(x)));
      mudou();
    },
    async abrir() {
      visivel = true;
      if (!v) {
        await ler();
      }
      desenhar();
      clearInterval(tempo);
      if (visivel) tempo = setInterval(() => (el.isConnected ? v && animar() : clearInterval(tempo)), 33);
    },
    fechar() { visivel = false; clearInterval(tempo); if (espera) gravar(); },
  };
}
