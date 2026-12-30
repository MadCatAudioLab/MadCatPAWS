// Teclas (customKey) — mesma organização da tela /customKey oficial:
// camadas (Principal, Fn1..Fn3) | teclado | Restaurar / WIN / MAC
// embaixo: categorias + seletor de teclas com busca.
import { h, run, log } from '../ui.js';
import { createKeyboard, keyName, combine, isCombine, MODS } from '../keyboard.js';
import { keyMap, keysByType } from '../keymap.js';
import { fullKeyboard } from '../keypicker.js';
import { loadLayer, loadAdvanced } from '../store.js';
import { PRESETS, ORDEM, aplicarPreset, avisoPreset, descPreset, restaurarTeclas } from '../presets.js';
import { pincelLigado, usarPincel, soltarPincel, marcarPincel, notaPincel } from '../pincel.js';
import { icon } from '../icons.js';
import { madcat } from '../chave.js';
import { painelMouse } from '../mouse.js';
import { modsSticky, ehSticky } from '../conflitos.js';
import { LUZ, MOUSEKEYS, MODOSFN } from '../pawsluz.js';
import { rotulo, avancada, mtDe, resumoMT, dicaTecla, NOMES_MODO } from '../rotulo.js';
import { arrastavel } from '../arrastar.js';
import { montarKnobs } from '../knob.js';
import { caractereDoMacro, lerMacros, macroDoCaractere } from '../macrosv2.js';
import { quadroModoFn, modoFn, ehVolta, soFn, tirarModo, camadaFn } from '../modofn.js';
import { quadroCaracteres } from '../telacaracteres.js';
import { irParaPerfil, TECLA_PERFIL } from '../avisoperfil.js';

export const LAYERS = ['Camada principal', 'Camada Fn1', 'Camada Fn2', 'Camada Fn3'];
const estadoKnob = { qual: 0, recolhido: false };
const FN_KEYS = [61696, 61697, 61698, 61699];
const CATS = [
  ['presets', 'Predefinições'],
  ['basic', 'Básico'],
  ['special', 'Especial'],
  ['caracteres', 'Caracteres'],
  ['media', 'Mídia'],
  ['light', 'Iluminação'],
  ['control', 'Controle'],
  ['mouse', 'Mouse'],
  ['macro', 'Macro'],
  ['combine', 'Combine'],
];

export default {
  id: 'customKey',
  title: 'Teclas',
  async mount(root, { store }) {
    const { kb } = store;
    let layer = 0;
    let target = null; // tecla física selecionada
    let cat = 'basic';
    let system = 'WIN';
    let mods = 1, comboKey = 0; // aba Combine
    let sticky = 0; // modificadores com sticky ligado neste perfil
    try { system = (await run('getSystemType', () => kb.getSystemType())).key || 'WIN'; } catch {}

    const codeAt = (k) => store.layers[layer]?.[k.row]?.[k.col];
    // com função avançada na tecla (só na camada principal), o sticky dela não vale
    const temSticky = (k) => ehSticky(codeAt(k), sticky) && !avancada(k, layer);
    const board = createKeyboard({
      label: (k) => rotulo(k, layer),
      cantos: (k) => ['', '', modoFn(k)?.modo === 'toggle' && madcat(MODOSFN) ? (!layer ? 'on' : ehVolta(k, layer) ? 'off' : '') : ''],
      badge: (k) => etiquetaFn(k) ?? NOMES_MODO[avancada(k, layer)?.mode] ?? (temSticky(k) ? 'Sticky' : ''),
      dica: (k) => dicaTecla(k, layer, temSticky(k)),
      onClick: (k) => { deNovo = target && k.row === target.row && k.col === target.col; escolher(k); },
    });
    // clicar de novo na tecla selecionada tira a seleção. No click, e não no mousedown: arrastar a tecla não conta
    let deNovo = false;
    board.el.addEventListener('click', (e) => { if (deNovo && e.target.closest('.key')) { target = null; board.setActive(null); mostrarAtalho(); } deNovo = false; });
    function escolher(k) {
      target = k; board.setActive(k); mostrarAtalho();
      const c = k && codeAt(k);
      if (k && cat === 'combine' && isCombine(c)) { mods = (c >> 8) & 15; comboKey = c & 0xff; renderPicker(); }
    }

    const layerBtns = LAYERS.map((t, i) => h('button', { class: 'ghost side-btn' + (i === 0 ? ' on' : ''), onClick: () => selectLayer(i) }, t));
    const sysBtns = ['WIN', 'MAC'].map((s) => h('button', { class: 'ghost' + (s === system ? ' on' : ''), onClick: () => setSystem(s) }, s));
    const catBtns = CATS.map(([key, t]) => h('button', { class: 'ghost' + (key === cat ? ' on' : ''), onClick: () => { cat = key; catBtns.forEach((b, i) => b.classList.toggle('on', CATS[i][0] === cat)); renderPicker(); } }, t));
    const btRestaurar = h('button', { class: 'ghost small-btn', onClick: restore }, icon('RotateCcw', 14), 'Restaurar');
    const search = h('input', { type: 'text', placeholder: 'Buscar tecla', style: { width: '260px' } });
    search.addEventListener('input', () => renderPicker());
    const picker = h('div', { class: 'picker' });
    // tecla de perfil selecionada: atalho para a luz dela
    const atalho = h('div', { class: 'atalho-perfil', hidden: true });
    function mostrarAtalho() { // chamado a cada tecla escolhida, função gravada e camada trocada
      knob.atualizar();
      mostrarModo();
      const mt = target && mtDe(target, layer);
      if (mt && !modoFn(target)) {
        atalho.hidden = false;
        return atalho.replaceChildren(h('span', {}, `Esta tecla usa MT: ${resumoMT(mt.data)}.`), h('span', { class: 'muted small' }, 'A função escolhida aqui só vale depois de excluir o MT.'),
          h('button', { class: 'ghost', onClick: () => { location.hash = '#advancedKey'; } }, 'Abrir Teclas avançadas'));
      }
      const p = target ? codeAt(target) - TECLA_PERFIL : -1;
      atalho.hidden = !(madcat(LUZ) && p >= 0 && p < 4);
      if (!atalho.hidden) atalho.replaceChildren(h('span', {}, `Esta tecla entra no perfil ${store.configs[p]?.name ?? p + 1}.`),
        h('button', { class: 'ghost', onClick: () => irParaPerfil(p) }, icon('Sparkles'), 'Configurar a luz do aviso'));
    }

    const titulo = h('h3', {}, 'Todas as teclas'), conta = h('span', { class: 'muted small' });
    const modoCaixa = h('div', { class: 'modo-fn-lugar' });
    // só com a chave MadCat, e só se o firmware tiver os modos
    function etiquetaFn(k) { const m = modoFn(k), so = madcat(MODOSFN); if (!layer && soFn(k)) return so ? 'Momentary' : ''; if (!m || (layer && !ehVolta(k, layer))) return null; return !so || (layer && m.modo !== 'toggle') ? '' : { oneshot: 'One-shot', toggle: 'Toggle' }[m.modo]; }
    function mostrarModo() { modoCaixa.replaceChildren(...(layer && madcat(MODOSFN) ? [quadroModoFn({ keys: board.keys, n: layer, mudou: () => { board.refresh(); mostrarAtalho(); } })] : [])); }
    let cabeca;
    const topo = h('div', { class: 'panel top-panel teclas-topo' },
        h('div', { class: 'left' }, layerBtns),
        board.el,
        h('div', { class: 'right' },
          modoCaixa,
          btRestaurar,
        ),
      );
    const knob = montarKnobs({ kb: board, unidade: 56, topo, estado: estadoKnob, funcao: (k) => ({ texto: rotulo(k, layer) || 'Sem função', herdada: layer > 0 && codeAt(k) === 1 }), escolhida: (k) => !!target && k.row === target.row && k.col === target.col, escolher });
    root.append(topo,
      h('div', { class: 'panel bottom-panel' },
        h('div', { class: 'subtabs' }, catBtns),
        h('div', { class: 'content teclas-lista' },
          cabeca = h('div', { class: 'picker-head' }, titulo, h('span', { class: 'muted small' }, 'Clique, ou arraste até uma tecla. No teclado de cima, arraste uma tecla sobre outra para trocar as duas.'), conta, search),
          atalho,
          picker,
        ),
      ),
    );
    renderPicker(); knob.atualizar();
    lerMacros().then(() => { if (!board.el.isConnected) return; board.refresh(); knob.atualizar(); if (cat === 'caracteres') renderPicker(); }, () => {}); // para as teclas mostrarem º, e não M0
    modsSticky().then((m) => { sticky = m; board.refresh(); }); // ligar e desligar fica em Teclas avançadas

    const teclaDe = (el) => board.keys.find((k) => `${k.row}-${k.col}` === el.dataset.rc);
    arrastavel(picker, {
      seletor: '[data-code], [data-car]', alvo: '.top-panel [data-rc]',
      dado: (el) => (el.dataset.car ? { car: el.dataset.car, texto: el.dataset.car } : cat === 'combine' && !search.value.trim() && !el.dataset.combo ? null : { code: +el.dataset.code, texto: el.textContent, combo: !!el.dataset.combo }),
      soltar: (d, el) => { target = teclaDe(el); board.setActive(target); return d.car ? usarCaractere(d.car) : d.combo ? applyCombine() : assign(d.code); },
    });
    for (const origem of [board.el, knob.painel]) arrastavel(origem, {
      seletor: '[data-rc]', alvo: '.top-panel [data-rc]',
      pincel: () => { const p = pincelLigado(); return p && { dado: p.code, soltar: (code, els) => pintarTeclas(els.map(teclaDe), code) }; },
      dado: (el) => { const k = teclaDe(el), code = codeAt(k); return code > 1 ? { k, code, texto: rotulo(k, layer) } : null; }, // vazia não se arrasta
      soltar: (d, el) => trocar(d.k, teclaDe(el)),
    });
    // troca as funções de duas teclas da camada aberta
    async function trocar(a, b) {
      if (volta(a) || volta(b)) return;
      const mt = [a, b].find((k) => mtDe(k, layer)); // o MT não muda de lugar: trocar só o que está por baixo confundiria
      if (mt) { target = mt; board.setActive(mt); return mostrarAtalho(); }
      const ca = codeAt(a), cb = codeAt(b);
      if (ca === cb || await barrada(a, cb) || await barrada(b, ca)) return; // confere as duas antes, para não trocar pela metade
      target = a; await assign(cb);
      target = b; await assign(ca);
      board.setActive(b);
    }

    // modificador com sticky ligado não pode ir para uma tecla com função avançada
    async function barrada(k, code) {
      if (layer !== 0 || !(code >= 0xe0 && code <= 0xe7) || !ehSticky(code, await modsSticky()) || !(await loadAdvanced()).has(`${k.row}-${k.col}`)) return false;
      const n = keyName(code);
      alert(`Esta tecla tem uma função avançada, que conflita com o sticky keys do ${n}. Para habilitar o ${n} nela, exclua a função em Teclas avançadas ou desative o sticky keys do ${n}.`);
      return true;
    }

    async function selectLayer(i) {
      layer = i;
      layerBtns.forEach((b, j) => b.classList.toggle('on', j === i));
      if (!store.layers[i]) await loadLayer(i);
      board.refresh();
      mostrarAtalho();
    }

    // com a posição da própria Fn vazia, o firmware não vê a tecla soltar e a camada fica presa (medido na v17, 29/12/2026). No tap/hold isso não acontece
    const prende = (k, code) => code === 0 && layer > 0 && soFn(k) && camadaFn(store.layers[0][k.row][k.col]) === layer;
    let pintura = Promise.resolve();
    function pintarTeclas(ks, code) {
      const l = layer, mapa = store.layers[l];
      const vai = ks.filter((k) => k && mapa[k.row][k.col] !== code && !ehVolta(k, l) && !prende(k, code) && !(l === 0 && (soFn(k) || avancada(k, 0))));
      pintura = pintura.then(async () => {
        for (const k of vai) {
          if (store.layers[l] !== mapa) return; // o perfil mudou no meio
          await run('setKeyCode', () => kb.setKeyCode({ layer: l, row: k.row, col: k.col, keycode: code }));
          mapa[k.row][k.col] = code; board.refresh();
        }
        log(`Camada ${l}: ${vai.length} teclas = ${code ? '△' : 'vazia'}`); knob.atualizar();
      }).catch((e) => { log('✗ Pintar teclas:', String(e?.message || e)); alert('O teclado não confirmou a mudança em todas as teclas. Confira e tente de novo.'); });
    }

    const volta = (k) => ehVolta(k, layer) && (alert(!madcat(MODOSFN) ? `Esta posição é a volta da camada Fn${layer}. Para mudar, ligue a chave MadCat, no topo.` : !modoFn(k) ? `O toque desta tecla liga a Fn${layer}, e aqui ela é a volta para a camada principal. Para usar esta posição, tire a Fn${layer} do toque em Teclas avançadas.` : `Esta tecla liga a Fn${layer}, e aqui ela é a volta para a camada principal. Para usar esta posição, mude o modo para Momentary ou tire a Fn${layer} desta tecla.`), true);
    async function assign(code) {
      if (!target) return code < 2 ? usarPincel(code, { code }) : log('Selecione primeiro uma tecla no teclado de cima.');
      const { row, col } = target;
      if (prende(target, code)) return alert(`Esta é a própria tecla que abre a Fn${layer}. Vazia aqui, a camada ficaria presa. Deixe o △.`);
      if (volta(target) || await barrada(target, code)) return;
      if (!layer && modoFn(target)) await tirarModo(target); // deixou de ser esta Fn: o modo sai junto
      await run('setKeyCode', () => kb.setKeyCode({ layer, row, col, keycode: code }));
      store.layers[layer][row][col] = code;
      // teclas Fn: camadas acima ficam "transparentes" (1), como no webdriver oficial
      if (FN_KEYS.includes(code)) {
        for (let l = layer + 1; l < 4; l++) {
          await run('setKeyCode', () => kb.setKeyCode({ layer: l, row, col, keycode: 1 }));
          if (store.layers[l]) store.layers[l][row][col] = 1;
        }
      }
      log(`Camada ${layer}, tecla ${row}-${col} = ${keyName(code)}`);
      board.refresh();
      mostrarAtalho();
    }

    // cada caractere é um macro Alt + 0ddd; o app acha ou cria o macro e põe na tecla
    let pondo = false;
    async function usarCaractere(ch) {
      if (pondo) return;
      if (!target) return alert('Selecione primeiro uma tecla no teclado de cima.');
      pondo = true;
      try { await assign(await macroDoCaractere(ch)); knob.atualizar(); } catch (e) { alert(e.aviso ?? `Não foi possível usar o caractere: ${e?.message || e}`); }
      pondo = false;
      if (cat === 'caracteres') renderPicker();
    }
    function renderCaracteres() {
      const l = store.macros, onde = new Map(l?.flatMap((m, i) => { const c = caractereDoMacro(m); return c ? [[c, `M${i}`]] : []; }));
      picker.append(quadroCaracteres({ onde, usar: usarCaractere }));
      conta.textContent = l ? `${l.filter((m) => m.actions.length).length} de ${l.length} macros usados` : 'Lendo os macros…';
    }

    async function applyPreset(id) {
      const p = PRESETS[id];
      if (!confirm(`Carregar o preset "${p.nome}"?\n\n${descPreset(id)}\n\n${avisoPreset()} Exporte seu perfil antes se quiser poder voltar.`)) return;
      try {
        await aplicarPreset(id, (s) => log('Preset:', s), system);
        store.layers = {};
        await loadLayer(0);
        await selectLayer(0);
        log(`Preset "${p.nome}" carregado. Teste a digitação.`);
      } catch (e) { log('Preset interrompido:', String(e?.message || e)); alert('Não foi possível aplicar o preset por completo. Veja o log (clique na versão, embaixo do menu) e tente de novo.'); }
    }

    async function restore() {
      if (!confirm('Restaurar as teclas de fábrica nas 4 camadas deste perfil?\n\nA luz, o ponto de atuação e as teclas avançadas que você criou não mudam. Exporte seu perfil antes se quiser poder voltar.')) return;
      btRestaurar.disabled = true;
      try { await restaurarTeclas(system); }
      catch (e) { log('✗ Restaurar:', String(e?.message || e)); alert('Não foi possível restaurar todas as teclas. Veja o log (clique na versão, embaixo do menu) e tente de novo.'); }
      btRestaurar.disabled = false;
      await selectLayer(layer);
    }

    async function setSystem(s) {
      await run('setSystemType', () => kb.setSystemType(s));
      system = s;
      sysBtns.forEach((b) => b.classList.toggle('on', b.textContent === s));
      store.layers = {};
      await loadLayer(0);
      await selectLayer(layer);
    }

    // modificadores + uma tecla, gravados como um único keycode
    function renderCombine() {
      picker.append(
        h('div', { class: 'row tight combine' },
          MODS.map(([bit, n]) => h('button', { class: 'ghost' + (mods & bit ? ' on' : ''), onClick: () => { mods ^= bit; renderPicker(); } }, n)),
          h('span', { class: 'muted' }, '+'), h('span', { class: 'macro-tag', ...(mods && comboKey ? { 'data-code': combine(mods, comboKey), 'data-combo': '1', title: 'Arraste até uma tecla' } : {}) }, comboKey ? keyName(comboKey) : 'Escolha a tecla abaixo'),
          h('button', { disabled: !mods || !comboKey, onClick: applyCombine }, 'Aplicar na tecla')),
        fullKeyboard((c) => { if (c >= 224) { mods ^= 1 << ((c - 224) % 4); } else comboKey = c; renderPicker(); }));
    }
    async function applyCombine() {
      if (!target) return log('Selecione primeiro uma tecla no teclado de cima.');
      const adv = await loadAdvanced();
      if (adv.has(`${target.row}-${target.col}`)) return log('Esta tecla tem uma função avançada. Remova-a em Teclas avançadas antes de usar o Combine.');
      await assign(combine(mods, comboKey));
    }

    function renderPresets() {
      const cartao = (titulo, texto, ...bts) => h('div', { class: 'card' }, h('h3', {}, titulo), h('p', { class: 'muted small' }, texto), h('div', { class: 'row tight' }, bts));
      picker.append(h('h3', {}, 'Predefinições'), h('div', { class: 'presets-teclas' },
        ORDEM.map((id) => cartao(PRESETS[id].nome, descPreset(id), h('button', { onClick: () => applyPreset(id) }, icon('Keyboard'), 'Carregar'))),
        cartao('Sistema', 'O teclado guarda um mapa de teclas para Windows e outro para Mac. Escolha qual usar.', ...sysBtns)));
    }

    function renderPicker() { montarLista(); marcarPincel(); }
    function montarLista() {
      const q = search.value.trim().toLowerCase();
      picker.replaceChildren();
      cabeca.hidden = cat === 'presets';
      const car = cat === 'caracteres' && !q; titulo.textContent = car ? 'Caracteres' : 'Todas as teclas'; conta.hidden = !car; search.hidden = car;
      if (car) { renderCaracteres(); return; }
      if (cat === 'presets') { renderPresets(); return; }
      if (cat === 'basic' && !q) { picker.append(fullKeyboard(assign)); return; }
      if (cat === 'combine' && !q) { renderCombine(); return; }
      const codes = q
        ? Object.keys(keyMap).map(Number).filter((c) => `${keyMap[c].n} ${keyMap[c].c || ''}`.toLowerCase().includes(q))
        : keysByType[cat] || [];
      picker.append(h('div', { class: 'keygrid' }, codes.map((c) =>
        h('button', { class: 'keybtn', 'data-code': c, ...(c < 2 ? { 'data-pincel': c } : {}), onClick: () => { if (c > 1) soltarPincel(); assign(c); } }, keyName(c)))));
      if (cat === 'special' && !q) picker.append(notaPincel());
      if (cat === 'mouse' && !q && madcat(MOUSEKEYS)) picker.append(painelMouse());
    }
    return soltarPincel;
  },
};
