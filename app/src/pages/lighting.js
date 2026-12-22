// Iluminação — mesma organização da tela /lighting oficial:
// teclado no topo (pintura por tecla com a "Cor personalizada"), abas de área,
// e três cartões: Cor personalizada | Modo de luz | Ajustes (liga/desliga, brilho, velocidade, presets).
import { h, run, log, slider, toggle, debounce, rgbToHex, hexToRgb } from '../ui.js';
import { colorWheel } from '../colorwheel.js';
import { CAPS, FN, lerCores, gravarCor, lerEfeitoNaPintura, gravarEfeitoNaPintura } from '../pawsluz.js';
import { criarAviso, abrirNoPerfil } from '../avisoperfil.js';
import { createKeyboard, keyName } from '../keyboard.js';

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
      label: (k) => keyName(layer0?.[k.row]?.[k.col]),
      color: keyColor,
      onClick: (k, e) => (modo === 'aviso' ? e.button === 0 && aviso.tecla(k, false) : modo === 'pintar' && paint(k, e.button !== 2)),
      onDrag: (k) => (modo === 'aviso' ? aviso.tecla(k, true) : modo === 'pintar' && paint(k, true)),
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

    // ---- cartão 1: cor personalizada ----
    const pick = colorWheel({ value: state.brush, onInput: (hex) => setBrush(hex) });
    const pick2 = colorWheel({ value: state.brush, onInput: (hex) => setBrush(hex) }); // o mesmo pincel, no Avançado
    const inR = h('input', { type: 'number', min: 0, max: 255, class: 'num' });
    const inG = h('input', { type: 'number', min: 0, max: 255, class: 'num' });
    const inB = h('input', { type: 'number', min: 0, max: 255, class: 'num' });
    const inHex = h('input', { type: 'text', maxlength: 7, style: { width: '120px' } });
    const byte = (i) => Math.max(0, Math.min(255, Math.round(+i.value) || 0));
    const setBrush = (hex) => {
      state.brush = hex;
      const { R, G, B } = hexToRgb(hex);
      pick.set(hex); pick2.set(hex); inR.value = R; inG.value = G; inB.value = B; inHex.value = hex;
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
      state.custom.forEach((row) => row.forEach((c) => (c.isCustom = false)));
      board.refresh();
      saveCustom();
    };

    const fillAll = () => {
      board.keys.forEach((k) => { const c = cell(k); if (c && !c.isCustom) Object.assign(c, hexToRgb(state.brush), { isCustom: true }); });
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

    // ---- Avançado: controles sempre habilitados; o firmware modificado confirma (assinatura 0x4D), o oficial recusa ----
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
      if (efeitoNaPintura) return; // com o efeito sobre as cores, o Caps também tem a cor dele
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
    const aoAcender = () => (pendente ? despintarCaps() : relerPintura()).catch((e) => log('✗ Luz avançada: ' + (e?.message || e)));
    const controles = [swFn.querySelector('input'), swCaps.querySelector('input')];
    function mostrarAvancado() {
      controles[0].checked = FN.some((i) => cores[i].A > 0);
      controles[1].checked = cores[CAPS].A > 0;
    }
    async function gravar(fn) {
      controles.forEach((c) => { c.disabled = true; });
      try {
        await fn();
        if (temFw) avisoFw.textContent = 'Salvo no teclado, no perfil atual.';
      } catch (e) {
        log('✗ Luz avançada: ' + (e?.message || e));
        avisoFw.textContent = temFw
          ? 'O teclado não confirmou a mudança. Veja o Log.'
          : 'O teclado recusou: o firmware oficial do MK60 não aceita isto. Grave o firmware modificado para usar.';
      }
      controles.forEach((c) => { c.disabled = false; });
      mostrarAvancado();
    }
    async function abrirAvancado() {
      let lido = null;
      try { lido = await lerCores(); } catch { lido = null; }
      temFw = !!lido;
      cores = lido || CORES_PADRAO.map((c) => ({ ...c }));
      if (temFw) setCaps(rgbToHex(cores[CAPS]));
      avisoFw.textContent = temFw
        ? 'As mudanças ficam salvas no teclado, no perfil atual.'
        : 'No firmware oficial do MK60 as cores do Caps e da Fn são fixas: os controles abaixo funcionam, mas o teclado vai recusar até você gravar o firmware modificado.';
      mostrarAvancado();
    }
    mostrarAvancado();
    const fnCard = h('div', { class: 'card' },
      h('h3', {}, 'Camada Fn'),
      swFn,
      h('p', { class: 'muted small' }, 'Desligado, a sua iluminação continua igual enquanto você segura a Fn.'),
    );
    const capsCard = h('div', { class: 'card' },
      h('h3', {}, 'Caps Lock'),
      swCaps,
      h('div', { class: 'presets caps-presets' }, btPresets, btCustom),
      customBox,
      h('p', { class: 'muted small' }, 'Com o RGB ligado, acende nos mesmos LEDs que ele. Com o RGB desligado, acende nos dois.'),
    );

    // ---- Avançado > Cores + efeito: o efeito dá o brilho, a cor é a que você pintou ----
    let efeitoNaPintura = null;
    const swEfeito = toggle({ label: 'Aplicar o efeito sobre as cores que eu pintar', onChange: async (v) => {
      try {
        await gravarEfeitoNaPintura(v);
        efeitoNaPintura = v;
        setTimeout(() => relerPintura().catch(() => {}), 200);
      } catch (e) { log('✗ Luz avançada: ' + (e?.message || e)); }
      mostrarEfeito();
    } });
    const efeitoMsg = h('p', { class: 'muted small' }), modos2 = h('div', { class: 'modes' });
    function mostrarEfeito() {
      swEfeito.set(!!efeitoNaPintura);
      swEfeito.querySelector('input').disabled = efeitoNaPintura === null;
      efeitoMsg.textContent = efeitoNaPintura === null ? 'Isto precisa do firmware modificado v5 gravado no teclado.'
        : 'Cada tecla pintada pulsa, ondula ou reage na própria cor. Efeitos que só trocam de cor, sem mudar o brilho, ficam parados. Tecla sem pintura segue o efeito normal.';
    }
    const coresParte = h('div', { class: 'cards light-cards' },
      h('div', { class: 'card' }, h('h3', {}, 'Pincel'), pick2, h('p', { class: 'muted small' }, 'Clique ou arraste no teclado acima para pintar; botão direito apaga.'),
        h('div', { class: 'row tight' }, h('button', { class: 'ghost', onClick: fillAll }, 'Pintar as que faltam'), h('button', { class: 'ghost', onClick: clearAll }, 'Limpar'))),
      h('div', { class: 'card' }, h('h3', {}, 'Efeito por cima'), swEfeito, efeitoMsg, modos2),
    );
    const capsFnParte = h('div', {}, avisoFw, h('div', { class: 'cards light-cards' }, fnCard, capsCard));
    const PARTES = [['aviso', 'Aviso de perfil', aviso.el, 'aviso'], ['cores', 'Cores + efeito', coresParte, 'pintar'], ['caps', 'Caps e Fn', capsFnParte, 'nada']];
    let parte = 'aviso';
    const parteTabs = h('div', { class: 'subtabs' }, PARTES.map(([id, nome]) => h('button', { class: 'ghost', 'data-parte': id, onClick: () => abrirParte(id) }, nome)));
    const avancadoPanel = h('div', { class: 'panel bottom-panel', style: { display: 'none' } }, parteTabs, h('div', { class: 'content' }, PARTES.map(([, , el]) => el)));
    function abrirParte(id) {
      parte = id;
      PARTES.forEach(([i, , el, m]) => { el.style.display = i === id ? '' : 'none'; if (i === id) modo = m; });
      parteTabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.parte === id));
      if (id === 'aviso') aviso.abrir(); else aviso.fechar();
      if (id === 'caps') abrirAvancado();
      board.recolor();
    }
    const viewTabs = h('div', { class: 'panel', style: { padding: '8px' } },
      h('div', { class: 'area-tabs' },
        h('button', { class: 'ghost on', 'data-v': 'basico', onClick: () => switchView('basico') }, 'Básico'),
        h('button', { class: 'ghost', 'data-v': 'avancado', onClick: () => switchView('avancado') }, 'Avançado'),
      ),
    );
    function switchView(v) {
      basicoPanel.style.display = v === 'basico' ? '' : 'none';
      avancadoPanel.style.display = v === 'avancado' ? '' : 'none';
      viewTabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
      if (v === 'avancado') abrirParte(parte); else { aviso.fechar(); modo = 'pintar'; board.recolor(); }
    }

    const topPanel = h('div', { class: 'panel top-panel' }, h('div', { class: 'left' }), board.el, h('div', { class: 'right' }, swLive));
    const basicoPanel = h('div', { class: 'panel' },
        h('div', { class: 'center', style: { marginBottom: '16px' } }, tabs),
        h('div', { class: 'cards light-cards' },
          h('div', { class: 'card' },
            h('h3', {}, 'Cor personalizada'),
            pick,
            h('div', { class: 'rgbrow' }, h('span', {}, 'RGB'), h('b', { style: { color: '#f55' } }, 'R'), inR, h('b', { style: { color: '#5d5' } }, 'G'), inG, h('b', { style: { color: '#59f' } }, 'B'), inB),
            h('div', { class: 'rgbrow' }, h('span', {}, 'HEX'), inHex),
            h('p', { class: 'muted small' }, 'Clique/arraste nas teclas para pintar; botão direito apaga.'),
            h('button', { class: 'ghost', onClick: clearAll }, 'Limpar'),
          ),
          h('div', { class: 'card' }, h('h3', {}, 'Modo de luz'), modeGrid),
          h('div', { class: 'card' },
            h('h3', {}, 'Ajustes'),
            lamp === 'DoubleLighting' ? h('div', { class: 'row' }, swUp, swDown) : swOpen,
            sLum, sSpeed,
            presets,
            h('details', {}, h('summary', {}, 'Saturação'), sats),
          ),
        ),
      );

    root.append(topPanel, viewTabs, basicoPanel, avancadoPanel);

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
      state.areaIdx = i;
      try { state.base = await run('getLightingBase', () => kb.getLightingBase({ area: area(), config: 'Base' }, lampFor())); } catch { state.base = null; }
      try { state.palette = ((await run('getLightingPalette', () => kb.getLightingPalette({ area: area(), config: 'Palette' })))?.staticColors || []).map(rgbToHex); } catch { state.palette = []; }
      try { const c = await run('getLightingColorCorrection', () => kb.getLightingColorCorrection({ area: area(), config: 'ColorCorrection' })); state.sat = { R: c.R, G: c.G, B: c.B }; } catch {}
      render();
    }
    function render() {
      tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.i === state.areaIdx));
      const b = state.base;
      board.recolor();
      if (!b) return;
      const count = areas[state.areaIdx]?.count || 20;
      for (const g of [modeGrid, modos2]) g.replaceChildren(...Array.from({ length: count }, (_, m) =>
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
    lerEfeitoNaPintura().then((v) => { efeitoNaPintura = v; mostrarEfeito(); }, () => mostrarEfeito());
    if (abrirNoPerfil.p != null) switchView('avancado');

    // acompanha mudanças feitas no próprio teclado (Fn + teclas de luz)
    const onEvent = (ev) => {
      if (ev.type === 'lightingBase' && ev.data?.area === area()) {
        if (state.base?.open === 'Close' && ev.data.open && ev.data.open !== 'Close') setTimeout(aoAcender, 200);
        state.base = { ...state.base, ...ev.data }; render();
      }
      if (ev.type === 'lightingPalette' && ev.data?.staticColors) { state.palette = ev.data.staticColors.map(rgbToHex); render(); }
    };
    store.listeners.add(onEvent);

    // lê o que os LEDs estão mostrando, quadro a quadro; entre um e outro os demais comandos passam na fila
    let alive = true;
    (async () => {
      let fails = 0;
      while (alive && board.el.isConnected && store.dev && fails < 3) {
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
    return () => { alive = false; aviso.fechar(); store.listeners.delete(onEvent); };
  },
};
