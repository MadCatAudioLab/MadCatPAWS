// Iluminação — mesma organização da tela /lighting oficial:
// teclado no topo (pintura por tecla com a "Cor personalizada"), abas de área,
// e três cartões: Cor personalizada | Modo de luz | Ajustes (liga/desliga, brilho, velocidade, presets).
import { rotulo } from '../rotulo.js';
import { h, run, log, slider, toggle, debounce, rgbToHex, hexToRgb } from '../ui.js';
import { colorWheel } from '../colorwheel.js';
import { CAPS, FN, LUZ, lerCores, gravarCor } from '../pawsluz.js';
import { madcat } from '../chave.js';
import { criarAviso, telaPedida as pedido, irParaPerfil } from '../avisoperfil.js';
import { createKeyboard, keyName } from '../keyboard.js';
import { criarFaixa } from '../faixa.js';

const AREA_NAMES = ['Keyboard', 'Decorate1', 'Decorate2', 'Decorate3', 'Decorate4', 'Decorate5'];

export default {
  id: 'lighting',
  title: 'Iluminação RGB',
  async mount(root, { store }) {
    const { kb } = store;
    const layer0 = store.layers[0];

    let areas = [];
    try { areas = (await run('getLightingArea', () => kb.getLightingArea())).areas || []; } catch {}
    if (!areas.length) areas = [{ index: 0, count: 20 }];
    let lamp = 'SingleLighting';
    try { if ((await run('getDoubleLighting', () => kb.getDoubleLighting()))?.doubleLighting) lamp = 'DoubleLighting'; } catch {}

    const state = { areaIdx: 0, base: null, palette: [], sat: { R: 100, G: 100, B: 100 }, brush: '#ffffff', custom: [] };
    const area = () => AREA_NAMES[state.areaIdx] || 'Keyboard';
    const lampFor = () => (area() === 'Keyboard' ? lamp : 'SingleLighting');

    // ---- teclado com cores por tecla ----
    try { state.custom = await run('getLightingCustom', () => kb.getLightingCustom()); } catch { state.custom = []; }
    const cell = (k) => state.custom?.[k.row]?.[k.col];
    // com o RGB desligado o teclado responde "nada pintado": reler quando a luz acende, senão gravar apagaria as pinturas
    async function relerPintura() {
      const c = await run('getLightingCustom', () => kb.getLightingCustom());
      if (Array.isArray(c)) { state.custom = c; board.refresh(); }
    }
    // cor da tecla: a pintada por você ou, sem pintura, a que o LED está mostrando
    let frame = null;
    let liveOn = true;
    try { liveOn = localStorage.getItem('luz-ao-vivo') !== '0'; } catch {}
    const span = new Map(); // teclas largas têm vários LEDs (ex.: espaço): colunas livres até as vizinhas
    function ledCols(k) {
      if (span.has(k)) return span.get(k);
      const cols = board.keys.filter((o) => o.row === k.row).map((o) => o.col), out = [];
      const from = Math.max(-1, ...cols.filter((c) => c < k.col)) + 1, to = Math.min(21, ...cols.filter((c) => c > k.col)) - 1;
      if (k.w < 3) out.push(k.col); else for (let c = from; c <= to; c++) out.push(c);
      span.set(k, out);
      return out;
    }
    let modo = 'pintar'; // o que o teclado de cima faz: 'pintar', 'aviso' (escolhe teclas) ou 'nada'
    function keyColor(k) {
      if (modo === 'aviso') return aviso.cor(k);
      const c = cell(k);
      if (c?.isCustom) return rgbToHex(c);
      if (!liveOn || !frame || state.base?.open === 'Close') return null;
      const lit = ledCols(k).map((col) => frame[k.row]?.[col]).filter((x) => x && (x.R || x.G || x.B)).map(rgbToHex);
      return lit.length > 1 ? lit : lit[0] ?? null;
    }
    const board = createKeyboard({
      label: (k) => rotulo(k),
      color: keyColor,
      onClick: (k, e) => (modo === 'aviso' ? e.button === 0 && aviso.tecla(k, false) : modo === 'pintar' && paint(k, e.button !== 2)),
      onDrag: (k) => !document.body.classList.contains('arrastando') && (modo === 'aviso' ? aviso.tecla(k, true) : modo === 'pintar' && paint(k, true)),
      onRightClick: (k) => modo === 'pintar' && paint(k, false),
    });
    const aviso = criarAviso({ board, leds: (k) => ledCols(k).filter((c) => c < 15).map((c) => k.row * 15 + c), redesenhar: () => modo === 'aviso' && board.recolor() });
    const saveCustom = debounce(() => run('setLightingCustom', () => kb.setLightingCustom({ area: 'Keyboard', protocol: 'Custom', data: state.custom })), 150);
    function paint(k, on) {
      const c = cell(k);
      if (!c) return;
      Object.assign(c, on ? { ...hexToRgb(state.brush), isCustom: true } : { isCustom: false });
      board.refresh();
      saveCustom();
    }

    // ---- luzes decorativas (Decorate1 a 5): um quadradinho por LED, no lugar do teclado ----
    const decorativa = () => state.areaIdx > 0;
    let leds = []; // [linha][coluna], como o teclado informa
    const faixa = criarFaixa({ cor: (i) => { const c = leds.flat()[i]; return c?.isCustom ? rgbToHex(c) : null; }, pintar: (i, on) => pintarLeds([leds.flat()[i]], on) });
    function pintarLeds(lista, on) {
      lista = lista.filter(Boolean);
      if (!lista.length) return;
      lista.forEach((c) => Object.assign(c, on ? { ...hexToRgb(state.brush), isCustom: true } : { isCustom: false }));
      faixa.recolor();
      salvarLeds(area(), leds);
    }
    const gravarLeds = (qual, data) => run('setDecorate1Custom', async () => { const r = await kb.setDecorate1Custom({ area: qual, protocol: 'Custom', data }); if (r instanceof Error) throw r; if (Array.isArray(r)) await Promise.all(r); });
    let aGravar = null, relogio;
    function salvarLeds(qual, data) { aGravar = [qual, data]; clearTimeout(relogio); relogio = setTimeout(gravarJa, 150); }
    function gravarJa() { clearTimeout(relogio); if (!aGravar) return; const [qual, data] = aGravar; aGravar = null; return gravarLeds(qual, data).catch(() => {}); }
    async function lerLeds() {
      const i = state.areaIdx, { rows = 0, cols = 0 } = areas[i] ?? {};
      let r = [];
      if (rows && cols) {
        try {
          r = await run('getDecorate1Custom', async () => { const c = await kb.getDecorate1Custom({ rows, cols, area: AREA_NAMES[i] }); if (!Array.isArray(c)) throw c; return c; });
        } catch { r = []; }
      }
      if (i !== state.areaIdx) return; // trocou de aba enquanto lia
      leds = r;
      faixa.montar(leds.flat().length);
      faixa.recolor();
    }

    // ---- cartão 1: cor personalizada ----
    const pick = colorWheel({ value: state.brush, onInput: (hex) => setBrush(hex) });
    const inR = h('input', { type: 'number', min: 0, max: 255, class: 'num' });
    const inG = h('input', { type: 'number', min: 0, max: 255, class: 'num' });
    const inB = h('input', { type: 'number', min: 0, max: 255, class: 'num' });
    const inHex = h('input', { type: 'text', maxlength: 7, style: { width: '120px' } });
    const byte = (i) => Math.max(0, Math.min(255, Math.round(+i.value) || 0));
    const setBrush = (hex) => {
      state.brush = hex;
      const { R, G, B } = hexToRgb(hex);
      pick.set(hex); inR.value = R; inG.value = G; inB.value = B; inHex.value = hex;
    };
    [inR, inG, inB].forEach((i) => i.addEventListener('change', () => setBrush(rgbToHex({ R: byte(inR), G: byte(inG), B: byte(inB) }))));
    inHex.addEventListener('change', () => /^#?[0-9a-f]{6}$/i.test(inHex.value) && setBrush('#' + inHex.value.replace('#', '').toLowerCase()));
    setBrush(state.brush);
    const swLive = toggle({ label: 'Mostrar efeito nas teclas', value: liveOn, onChange: (v) => {
      liveOn = v;
      try { localStorage.setItem('luz-ao-vivo', v ? '1' : '0'); } catch {}
      if (!v) frame = null;
      board.recolor();
    } });
    const clearAll = () => {
      if (decorativa()) return pintarLeds(leds.flat(), false);
      state.custom.forEach((row) => row.forEach((c) => (c.isCustom = false)));
      board.refresh();
      saveCustom();
    };

    // ---- cartão 2: modos ----
    const modeGrid = h('div', { class: 'modes' });

    // ---- cartão 3: ajustes ----
    const swOpen = toggle({ label: 'Luz ligada', onChange: (v) => setBase({ open: v ? 'Open' : 'Close' }) });
    const swUp = toggle({ label: 'Luz superior', onChange: () => setDouble() });
    const swDown = toggle({ label: 'Luz inferior', onChange: () => setDouble() });
    const sLum = slider({ label: 'Brilho', onChange: (v) => setBase({ luminance: v }) });
    const sSpeed = slider({ label: 'Velocidade', onChange: (v) => setBase({ speed: v }) });
    const presets = h('div', { class: 'presets' });
    const sats = ['R', 'G', 'B'].map((ch) => slider({ label: ch, onChange: (v) => setSat(ch, v) }));
    const tabs = h('div', { class: 'area-tabs' },
      areas.map((a, i) => h('button', { class: 'ghost', 'data-i': i, onClick: () => selectArea(i) }, i === 0 ? 'Teclado principal' : `Decorativa ${i}`)),
    );

    // ---- Caps Lock: controles sempre habilitados; o firmware modificado confirma (assinatura 0x4D), o oficial recusa ----
    const CORES_PADRAO = Array.from({ length: 8 }, () => ({ R: 255, G: 255, B: 255, A: 255 }));
    let cores = CORES_PADRAO.map((c) => ({ ...c })), temFw = false, capsHex = '#ffffff';
    const avisoFw = h('p', { class: 'muted small', style: { marginTop: '0' } }, 'Verificando o firmware do teclado…');
    const swFn = toggle({ label: 'Acender teclas ao segurar a Fn', onChange: (ligar) => gravar(async () => {
      for (const i of FN) cores[i] = await gravarCor(i, { ...cores[i], A: ligar ? 255 : 0 }); // guarda a cor, só muda se pinta
    }) });
    const swCaps = toggle({ label: 'Acender o Caps Lock quando ligado', onChange: (ligar) => gravar(async () => {
      cores[CAPS] = await gravarCor(CAPS, { ...hexToRgb(capsHex), A: ligar ? 255 : 0 });
      await despintarCaps();
    }) });
    const capsWheel = colorWheel({ value: capsHex, onInput: (hex) => { custom = true; escolherCaps(hex); } });
    const capsHexIn = h('input', { type: 'text', maxlength: 7, value: capsHex, style: { width: '120px' } });
    function setCaps(hex) { capsHex = hex; capsWheel.set(hex); capsHexIn.value = hex; mostrarCor(); }
    capsHexIn.addEventListener('change', () => { if (/^#?[0-9a-f]{6}$/i.test(capsHexIn.value)) { custom = true; escolherCaps('#' + capsHexIn.value.replace('#', '').toLowerCase()); } });
    // escolheu, salvou: espera a cor parar de mudar e grava só a última
    let salvando = false, denovo = false;
    async function aplicarCaps() {
      if (salvando) { denovo = true; return; }
      salvando = true;
      do {
        denovo = false;
        const cor = { ...hexToRgb(capsHex), A: 255 }, atual = cores[CAPS];
        if (temFw && ['R', 'G', 'B', 'A'].every((c) => cor[c] === atual[c])) continue;
        await gravar(async () => { cores[CAPS] = await gravarCor(CAPS, cor); await despintarCaps(); });
      } while (denovo);
      salvando = false;
    }
    const salvarCaps = debounce(aplicarCaps, 400);
    const escolherCaps = (hex) => { setCaps(hex); salvarCaps(); };
    const PRESETS = [['Branco', '#ffffff'], ['Azul', '#0000ff'], ['Verde', '#00ff00'], ['Amarelo', '#ffff00'], ['Vermelho', '#ff0000']];
    let custom = false;
    const btPresets = PRESETS.map(([nome, hex]) => h('button', { class: 'preset', 'data-hex': hex, onClick: () => { custom = false; escolherCaps(hex); } },
      h('span', { class: 'swatch', style: { background: hex } }), nome));
    const btCustom = h('button', { class: 'preset', onClick: () => { custom = true; mostrarCor(); } }, h('span', { class: 'rainbow' }), 'Personalizar');
    const customBox = h('div', {}, capsWheel, h('div', { class: 'rgbrow' }, h('span', {}, 'HEX'), capsHexIn));
    function mostrarCor() {
      const pronto = PRESETS.some(([, hex]) => hex === capsHex);
      btPresets.forEach((b) => b.classList.toggle('on', !custom && b.dataset.hex === capsHex));
      btCustom.classList.toggle('on', custom || !pronto);
      customBox.style.display = custom || !pronto ? '' : 'none';
    }
    // cor pintada na tecla Caps (terceira fileira, primeira tecla) cobre o RGB e esconde quando o Caps Lock desliga
    async function despintarCaps() {
      const caps = () => state.custom?.[Math.min(...board.keys.map((k) => k.row)) + 2]?.[0];
      if (state.base?.open === 'Close') { pendente = true; return; } // o app só enxerga a pintura com a luz acesa: apaga quando ligar
      pendente = false;
      await relerPintura();
      if (!caps()?.isCustom) return;
      caps().isCustom = false;
      await run('setLightingCustom', () => kb.setLightingCustom({ area: 'Keyboard', protocol: 'Custom', data: state.custom }));
      await new Promise((ok) => setTimeout(ok, 150)); // espera o próximo quadro de luz
      await relerPintura();
      if (caps()?.isCustom) throw new Error('a cor pintada na tecla Caps continua no teclado');
      log('Luz avançada: cor pintada na tecla Caps apagada');
    }
    let pendente = false;
    const aoAcender = () => (decorativa() ? lerLeds() : pendente ? despintarCaps() : relerPintura()).catch((e) => log('✗ Luz avançada: ' + (e?.message || e)));
    const controles = [swFn.querySelector('input'), swCaps.querySelector('input')];
    function mostrarCapsFn() {
      controles[0].checked = FN.some((i) => cores[i].A > 0);
      controles[1].checked = cores[CAPS].A > 0;
    }
    async function gravar(fn) {
      controles.forEach((c) => { c.disabled = true; });
      fnFalha.hidden = true;
      try {
        await fn();
        if (temFw) avisoFw.textContent = 'Salvo no teclado, no perfil atual.';
      } catch (e) {
        log('✗ Luz avançada: ' + (e?.message || e));
        fnFalha.hidden = tela === 'caps'; // em Caps Lock, o aviso é o de cima
        avisoFw.textContent = temFw
          ? 'O teclado não confirmou a mudança. Veja o Log (clique na versão, embaixo do menu).'
          : 'O teclado recusou: o firmware oficial do MK60 não aceita isto. Grave o firmware modificado para usar.';
      }
      controles.forEach((c) => { c.disabled = false; });
      mostrarCapsFn();
    }
    async function abrirCapsFn() {
      let lido = null;
      try { lido = await lerCores(); } catch { lido = null; }
      temFw = !!lido;
      cores = lido || CORES_PADRAO.map((c) => ({ ...c }));
      if (temFw) setCaps(rgbToHex(cores[CAPS]));
      avisoFw.textContent = temFw
        ? 'As mudanças ficam salvas no teclado, no perfil atual.'
        : 'No firmware oficial do MK60 as cores do Caps e da Fn são fixas: os controles abaixo funcionam, mas o teclado vai recusar até você gravar o firmware modificado.';
      mostrarCapsFn();
      controles.forEach((c) => { c.disabled = false; });
    }
    mostrarCapsFn();
    controles.forEach((c) => { c.disabled = true; }); // até ler do teclado
    const fnFalha = h('p', { class: 'small', hidden: true }, 'O teclado não confirmou a mudança. Veja o Log (clique na versão, embaixo do menu).');
    // ao lado do teclado, em todas as telas de luz, igual a "Mostrar efeito nas teclas"; só com a chave MadCat
    const fnCard = h('div', { class: 'fn-lado', title: 'Desligado, a sua iluminação continua igual enquanto você segura a Fn.', style: { display: madcat(LUZ) ? '' : 'none' } }, swFn, fnFalha);
    const capsCard = h('div', { class: 'card' },
      h('h3', {}, 'Caps Lock'),
      swCaps,
      h('div', { class: 'presets caps-presets' }, btPresets, btCustom),
      customBox,
      h('p', { class: 'muted small' }, 'Com o RGB ligado, acende nos mesmos LEDs que ele. Com o RGB desligado, acende nos dois.'),
    );

    const capsFnParte = h('div', { class: 'caps-parte' }, avisoFw, capsCard);
    // tudo aqui é do perfil em uso; escolher outro troca o perfil também no teclado
    const perfis = h('div', { class: 'perfis', style: { display: 'none' } }, h('span', {}, 'Perfil'),
      h('div', { class: 'perfis-lista' }, store.configs.slice(0, 4).map((c, i) => h('button', { class: 'ghost' + (c.key === store.currentConfig ? ' on' : ''), onClick: () => c.key !== store.currentConfig && irParaPerfil(i, tela) }, c.name))));
    // cada tela nossa tem o seu botão abaixo de Básico: [id, nome, corpo, o que o teclado de cima faz]
    const PARTES = [
      ['aviso', 'Luz do perfil', aviso.el, 'aviso'],
      ['caps', 'Caps Lock', capsFnParte, 'nada'],
    ];
    let tela = 'basico';
    const avancadoPanel = h('div', { class: 'avancado', style: { display: 'none' } }, PARTES.map(([, , corpo]) => corpo));
    // à esquerda dos ajustes, no mesmo painel, para não gastar altura
    const viewTabs = h('div', { class: 'area-tabs luz-abas' },
      [['basico', 'Básico'], ...PARTES].map(([id, nome]) => h('button', { class: 'ghost' + (id === tela ? ' on' : ''), 'data-v': id, onClick: () => switchView(id) }, nome)));
    function switchView(v) {
      tela = v;
      const basico = v === 'basico';
      basicoPanel.style.display = basico ? '' : 'none';
      perfis.style.display = basico ? 'none' : '';
      avancadoPanel.style.display = basico ? 'none' : '';
      PARTES.forEach(([id, , corpo]) => { corpo.style.display = id === v ? '' : 'none'; });
      viewTabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
      mostrarTopo(basico && decorativa()); // as nossas telas são sempre sobre as teclas
      modo = basico ? 'pintar' : PARTES.find(([id]) => id === v)[3];
      if (v === 'aviso') aviso.abrir(); else aviso.fechar();
      if (v === 'caps') abrirCapsFn();
      board.recolor();
    }

    const topPanel = h('div', { class: 'panel top-panel luz-topo' }, h('div', { class: 'left' }, perfis), board.el, h('div', { class: 'right' }, swLive, fnCard));
    function mostrarTopo(deco) {
      const sai = deco ? board.el : faixa.el, entra = deco ? faixa.el : board.el;
      if (sai.isConnected) sai.replaceWith(entra);
      swLive.style.display = deco ? 'none' : '';
    }
    const dicaPintar = h('p', { class: 'muted small' });
    const chaves = h('div', { class: 'row' });
    const basicoPanel = h('div', {},
        h('div', { class: 'center', style: { marginBottom: '16px' } }, tabs),
        h('div', { class: 'cards light-cards' },
          h('div', { class: 'card' },
            h('h3', {}, 'Cor personalizada'),
            pick,
            h('div', { class: 'rgbrow' }, h('span', {}, 'RGB'), h('b', { style: { color: 'var(--vermelho)' } }, 'R'), inR, h('b', { style: { color: 'var(--verde)' } }, 'G'), inG, h('b', { style: { color: 'var(--letra-b)' } }, 'B'), inB),
            h('div', { class: 'rgbrow' }, h('span', {}, 'HEX'), inHex),
            dicaPintar,
            h('button', { class: 'ghost', onClick: clearAll }, 'Limpar'),
          ),
          h('div', { class: 'card' }, h('h3', {}, 'Modo de luz'), modeGrid),
          h('div', { class: 'card' },
            h('h3', {}, 'Ajustes'),
            chaves,
            sLum, sSpeed,
            presets,
            h('details', {}, h('summary', {}, 'Saturação'), sats),
          ),
        ),
      );

    root.append(topPanel, h('div', { class: 'panel' + (madcat(LUZ) ? ' luz-corpo' : '') }, madcat(LUZ) ? viewTabs : '', basicoPanel, avancadoPanel)); // Luz do perfil e Caps Lock só existem no firmware modificado

    // ---- comandos ----
    async function setBase(patch) {
      if (!state.base) return;
      const acendeu = state.base.open === 'Close' && patch.open && patch.open !== 'Close';
      Object.assign(state.base, patch);
      const { open, mode, luminance, speed, direction, selectStaticColor } = state.base;
      await run('setLightingBase', () => kb.setLightingBase({ area: area(), config: 'Base', lamp: lampFor(), data: { open, mode, luminance, speed, direction, selectStaticColor } }, lampFor()));
      if (acendeu) setTimeout(aoAcender, 200);
      render();
    }
    function setDouble() {
      const up = swUp.querySelector('input').checked, down = swDown.querySelector('input').checked;
      return setBase({ open: up && down ? 'Open' : up ? 'OpenUp' : down ? 'OpenDown' : 'Close' });
    }
    async function setPaletteColor(i, hex) {
      state.palette[i] = hex;
      await run('setLightingPalette', () => kb.setLightingPalette({ area: area(), config: 'Palette', data: { staticColors: state.palette.map(hexToRgb) } }));
      await setBase({ selectStaticColor: i });
    }
    async function setSat(ch, v) {
      state.sat[ch] = v;
      await run('setLightingColorCorrection', () => kb.setLightingColorCorrection({ area: area(), config: 'ColorCorrection', data: state.sat }));
    }
    async function selectArea(i) {
      gravarJa(); // pintura da outra aba que ainda esperava
      state.areaIdx = i;
      leds = [];
      faixa.montar(0);
      faixa.el.classList.remove('sem-leds'); // ainda vai ler
      mostrarTopo(decorativa());
      dicaPintar.textContent = decorativa() ? 'Clique/arraste nos quadradinhos para pintar; botão direito apaga.' : 'Clique/arraste nas teclas para pintar; botão direito apaga.';
      // superior e inferior são os dois LEDs de cada tecla: a luz decorativa só liga e desliga
      chaves.replaceChildren(...(lampFor() === 'DoubleLighting' ? [swUp, swDown] : [swOpen]));
      try { state.base = await run('getLightingBase', () => kb.getLightingBase({ area: area(), config: 'Base' }, lampFor())); } catch { state.base = null; }
      try { state.palette = ((await run('getLightingPalette', () => kb.getLightingPalette({ area: area(), config: 'Palette' })))?.staticColors || []).map(rgbToHex); } catch { state.palette = []; }
      try { const c = await run('getLightingColorCorrection', () => kb.getLightingColorCorrection({ area: area(), config: 'ColorCorrection' })); state.sat = { R: c.R, G: c.G, B: c.B }; } catch {}
      if (i !== state.areaIdx) return;
      if (decorativa()) await lerLeds();
      render();
    }
    function render() {
      tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.i === state.areaIdx));
      const b = state.base;
      board.recolor();
      if (!b) return;
      const count = areas[state.areaIdx]?.count || 20;
      modeGrid.replaceChildren(...Array.from({ length: count }, (_, m) =>
        h('button', { class: 'mode' + (b.mode === m ? ' on' : ''), onClick: () => setBase({ mode: m }) }, `L${m + 1}`)));
      swOpen.set(b.open !== 'Close');
      swUp.set(b.open === 'Open' || b.open === 'OpenUp');
      swDown.set(b.open === 'Open' || b.open === 'OpenDown');
      sLum.set(b.luminance);
      sSpeed.set(b.speed);
      presets.replaceChildren(...state.palette.map((hex, i) => {
        const p = h('input', { type: 'color', value: hex, onChange: (e) => setPaletteColor(i, e.target.value) });
        return h('div', { class: 'preset' + (b.selectStaticColor === i ? ' on' : ''), onClick: (e) => { if (e.target !== p) setBase({ selectStaticColor: i }); } },
          i === 0 ? h('span', { class: 'rainbow' }) : p, h('span', {}, `Preset ${i + 1}`));
      }));
      sats.forEach((s, i) => s.set(state.sat['RGB'[i]]));
    }
    await selectArea(0);
    if (madcat(LUZ)) await abrirCapsFn(); // o cartão Camada Fn está sempre à vista
    if (pedido.tela) { const abrir = pedido.tela; pedido.tela = null; if (madcat(LUZ)) switchView(abrir); }

    // acompanha mudanças feitas no próprio teclado (Fn + teclas de luz)
    const onEvent = (ev) => {
      if (ev.type === 'lightingBase' && ev.data?.area === area()) {
        if (state.base?.open === 'Close' && ev.data.open && ev.data.open !== 'Close') setTimeout(aoAcender, 200);
        state.base = { ...state.base, ...ev.data };
        if (decorativa() && state.base.open !== 'Close') state.base.open = 'Open';
        render();
      }
      if (ev.type === 'lightingPalette' && ev.data?.staticColors) { state.palette = ev.data.staticColors.map(rgbToHex); render(); }
    };
    store.listeners.add(onEvent);

    // lê o que os LEDs estão mostrando, quadro a quadro; entre um e outro os demais comandos passam na fila
    let alive = true;
    (async () => {
      let fails = 0;
      while (alive && topPanel.isConnected && store.dev && fails < 3) {
        if (liveOn && !document.hidden && state.areaIdx === 0) {
          try {
            const f = await run('getLightingCustom', () => kb.getLightingCustom());
            if (!Array.isArray(f)) throw f;
            fails = 0;
            if (alive && liveOn) { frame = f; if (modo !== 'aviso') board.recolor(); }
          } catch { fails++; }
        }
        await new Promise((r) => setTimeout(r, liveOn && !document.hidden ? 40 : 300));
      }
      if (fails) { log('O teclado parou de informar as cores; o efeito nas teclas foi pausado.'); frame = null; board.recolor(); }
    })();
    return () => { alive = false; gravarJa(); aviso.fechar(); store.listeners.delete(onEvent); };
  },
};
