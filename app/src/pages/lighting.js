// Iluminação — mesma organização da tela /lighting oficial:
// teclado no topo (pintura por tecla com a "Cor personalizada"), abas de área,
// e três cartões: Cor personalizada | Modo de luz | Ajustes (liga/desliga, brilho, velocidade, presets).
import { rotulo } from '../rotulo.js';
import { h, run, log, slider, toggle, debounce, rgbToHex, hexToRgb } from '../ui.js';
import { colorWheel } from '../colorwheel.js';
import { CAPS, FN, LUZ, PADRAO, PADRAO_RGB, INDICA, ATALHO, lerCores, gravarCor, lerAtalho, gravarAtalho } from '../pawsluz.js';
import { madcat } from '../chave.js';
import { criarAviso, telaPedida as pedido, irParaPerfil } from '../avisoperfil.js';
import { createKeyboard, keyName } from '../keyboard.js';
import { criarFaixa } from '../faixa.js';
import { gravarEfeito, paraGrade } from '../gravaefeito.js';
import { acharCiclo, montarPadrao, estadoPadrao, ligarPadrao, apagarPadrao, salvarPadrao, lerPadrao, paraJson, deJson } from '../padraoluz.js';
import { icon } from '../icons.js';
import { nomesLuz } from '../nomesluz.js';
import { avisoDeLuz } from '../visto.js';

const NOTA_EXTERNO = 'Outro programa está mandando as cores. Para pintar as teclas aqui, feche ele primeiro.';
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
      if (Array.isArray(c)) { state.custom = c; suja = padrao.tocando || !!externo; board.refresh(); }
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
    // Programa no computador mandando cores (05 05, ex.: EchoRGB): elas chegam com a mesma marca das teclas pintadas. Pintura parada = da pessoa;
    // mudando sem ninguém ter pintado aqui = de fora. Enquanto dura, mostra o quadro e não deixa pintar: gravaria as cores do programa no teclado
    let externo = 0, mexeu = 0, gravando = false;
    // suja: state.custom veio com as cores do padrão capturado ou de um programa, que chegam marcadas como pintura. Gravar isso congela as teclas nessa cor, em qualquer L e
    // mesmo tirando o cabo (Victor, 29/12/2026). Antes de gravar, relê com o padrão parado
    let suja = true;
    let padrao = { tem: false, ligado: false, tocando: false }; // o padrão capturado (Capturar e Salvar) deste perfil
    const notaExterno = h('p', { class: 'muted small luz-externa', role: 'status', hidden: true }, NOTA_EXTERNO);
    function verExterno(f) {
      const agora = Date.now(); if (agora - mexeu < 1500) return;
      const muda = f.some((l, r) => l.some((c, i) => { const s = state.custom?.[r]?.[i]; return s && c && (c.isCustom !== s.isCustom || (c.isCustom && (c.R !== s.R || c.G !== s.G || c.B !== s.B))); }));
      if (muda) { state.custom = f.map((l) => l.map((c) => c && { ...c })); suja = f.some((l) => l.some((c) => c?.isCustom)); if (suja) externo = agora; }
      if (externo && (agora - externo > 4000 || !f.some((l) => l.some((c) => c?.isCustom)))) externo = 0;
      notaExterno.hidden = !externo && !padrao.tocando;
    }
    // indicação de perfil por cima das cores lidas. store.entrou = hora em que a tecla do teclado trocou o perfil (pelo app o firmware não a toca)
    const comB = madcat(LUZ), desde = () => (store.entrou ? performance.now() - store.entrou : Infinity);
    let quadroB = null; // grade já com a indicação; null = nada a acrescentar
    const comporB = () => {
      if (!comB || !frame || gravando || decorativa()) return null;
      const t = desde(), r = aviso.compor(frame, t, state.base?.open === 'Close' && !externo && !padrao.tocando);
      return r === undefined ? (t < 5000 ? [] : null) : r; // ainda lendo o ajuste, logo depois da troca: nada, em vez do quadro parado
    };
    let modo = 'pintar'; // o que o teclado de cima faz: 'pintar', 'aviso' (escolhe teclas) ou 'nada'
    function keyColor(k) {
      if (modo === 'aviso') return aviso.cor(k);
      const c = cell(k), B = liveOn && quadroB;
      if (comB && liveOn && !frame && desde() < 5000) return null; // acabou de trocar: espera a primeira leitura
      if (c?.isCustom && !B && !((externo || padrao.tocando) && liveOn && frame)) return rgbToHex(c); // o padrão salvo também chega marcado como pintura
      if (!liveOn || !frame || (!B && state.base?.open === 'Close' && !externo && !gravando && !padrao.tocando)) return null;
      const lit = ledCols(k).map((col) => (B || frame)[k.row]?.[col]).filter((x) => x && (x.R || x.G || x.B)).map(rgbToHex);
      return lit.length > 1 ? lit : lit[0] ?? null;
    }
    const board = createKeyboard({
      label: (k) => rotulo(k),
      color: keyColor,
      onClick: (k, e) => (modo === 'aviso' ? e.button === 0 && aviso.tecla(k, false) : modo === 'pintar' && paint(k, e.button !== 2)),
      onDrag: (k) => !document.body.classList.contains('arrastando') && (modo === 'aviso' ? aviso.tecla(k, true) : modo === 'pintar' && paint(k, true)),
      onRightClick: (k) => modo === 'pintar' && paint(k, false),
    });
    const aviso = criarAviso({ board, leds: (k) => ledCols(k).filter((c) => c < 15).map((c) => k.row * 15 + c), redesenhar: () => modo === 'aviso' && board.recolor(), captura: { leds: () => ledsDasTeclas(), gravarCores: (...a) => gravarCores(...a), emUso: (v) => { if (v !== undefined) { gravando = v; pintarCaptura(); } return gravando; } } });
    const saveCustom = debounce(() => !suja && !padrao.tocando && !externo && run('setLightingCustom', () => kb.setLightingCustom({ area: 'Keyboard', protocol: 'Custom', data: state.custom })), 150);
    function paint(k, on) {
      const c = cell(k);
      if (!c || externo || gravando || padrao.tocando) return; // com o padrão salvo tocando, gravaria as cores dele como pintura
      if (suja) { relerPintura().then(() => !suja && paint(k, on)).catch(() => {}); return; }
      mexeu = Date.now();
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
      if (!v) frame = quadroB = null;
      board.recolor();
    } });
    // ---- L21: o lugar do padrão capturado ou importado, separado dos Ls. Só com a chave MadCat e a v13 (desenho do Victor, 29/12/2026) ----
    const temPadrao = madcat(PADRAO), segueRgb = madcat(PADRAO_RGB), segueAjustes = madcat(INDICA), DICA = 'Captura o padrão que está ativo no EchoRGB e salva no teclado. Depois, ele toca com o EchoRGB fechado.';
    let pausado = false; // pausado: as chaves de luz apagaram o padrão; acender de novo volta para ele, como num L
    let aberto = false; // L21 escolhido: mostra capturar, importar e exportar
    const btSlot = h('button', { class: 'mode luz-slot', onClick: () => { if (gravando) return; aberto = true; if (padrao.tem && !padrao.tocando) tocarPadrao(); else pintarCaptura(); } });
    const btCapturar = h('button', { class: 'mode capturar', title: DICA, onClick: () => (gravando ? pararJa() : capturar()) });
    const txCapturar = h('p', { class: 'muted small', role: 'status' }), btApagar = h('button', { class: 'ghost small-btn', onClick: () => tirarPadrao() }, 'Apagar');
    const btCarregar = h('button', { class: 'ghost small-btn', title: 'Importar um arquivo de padrão e salvar no teclado', 'aria-label': 'Importar padrão', onClick: () => carregarPadrao() }, icon('Upload', 16)), btBaixar = h('button', { class: 'ghost small-btn', title: 'Exportar o padrão salvo num arquivo, para guardar ou modificar', 'aria-label': 'Exportar padrão', onClick: () => baixarPadrao() }, icon('Download', 16));
    const abre = h('div', { class: 'slot-abre' }, btCapturar, h('div', { class: 'row tight' }, btCarregar, btBaixar, btApagar));
    const textos = h('div', { class: 'slot-textos' }, txCapturar, h('p', { class: 'muted small' }, DICA), h('p', { class: 'muted small' }, 'Não captura efeitos que reagem às teclas, à música, à tela ou a jogos.'));
    const capturaBox = h('div', { class: 'captura' }, btSlot, abre, textos);
    const notaNivel = h('p', { class: 'muted small', hidden: true }, 'Brilho 100 e velocidade 50: o padrão toca igual ao capturado.');
    let parar = false; const pararJa = () => { parar = true; };
    const dizer = (x) => { txCapturar.textContent = x; };
    function pintarCaptura() {
      btCapturar.replaceChildren(icon('CircleDot', 20), h('span', {}, gravando ? 'Parar' : 'Capturar e Salvar'));
      const n = (areas[0]?.count || 20) + 1;
      btSlot.textContent = `L${n}`; btSlot.title = padrao.tem ? 'Padrão salvo' : 'Vazio'; btSlot.setAttribute('aria-pressed', String(padrao.tocando || aberto));
      btSlot.classList.toggle('on', padrao.tocando); btSlot.classList.toggle('aberto', aberto && !padrao.tocando);
      abre.hidden = textos.hidden = !(aberto || gravando);
      pintarChaves(); notaNivel.hidden = !segueAjustes || !padrao.tocando || decorativa();
      btApagar.hidden = btBaixar.hidden = !padrao.tem || gravando; btCarregar.hidden = gravando;
      modeGrid.querySelectorAll('.mode').forEach((b, i) => b.classList.toggle('on', !padrao.tocando && state.base?.mode === i));
      notaExterno.textContent = padrao.tocando ? 'Tocando o padrão salvo no teclado. Para pintar as teclas, escolha um L.' : NOTA_EXTERNO;
    }
    async function verPadrao() { if (!temPadrao) return; const antes = padrao.tocando; try { padrao = await estadoPadrao(); } catch (e) { log('✗ Padrão de luz: ' + (e?.message || e)); } if (padrao.tocando) aberto = suja = true; else { if (antes && padrao.tem) aberto = false; if (antes) setTimeout(aoAcender, 250); } pintarCaptura(); }
    async function pararPadrao(pausa = false) { try { await ligarPadrao(false); } catch (e) { log('✗ Padrão de luz: ' + (e?.message || e)); dizer('O teclado não confirmou. Veja o Log.'); } await verPadrao(); pausado = pausa && !padrao.tocando; if (!padrao.tocando) dizer(pausa ? '' : 'Padrão desligado. Ele continua salvo.'); }
    const acender = async () => { if (segueRgb && state.base?.open === 'Close') await setBase({ open: 'Open' }); }; // na v14, com o RGB desligado ele não apareceria
    // v15: padrão novo começa igual ao capturado; depois, Brilho e Velocidade valem para ele como para os Ls
    const ligarNovo = async () => { if (segueAjustes) await setBase({ luminance: 100, speed: 50, ...(state.base?.open === 'Close' ? { open: 'Open' } : {}) }); else await acender(); await ligarPadrao(true, true); };
    const contar = (r) => (r?.compactou ? ' O padrão da indicação perdeu um pouco de detalhe para os dois caberem.' : '');
    async function tocarPadrao() { pausado = false; try { await acender(); } catch {} try { await ligarPadrao(true); } catch (e) { log('✗ Padrão de luz: ' + (e?.message || e)); dizer('O teclado não confirmou. Veja o Log.'); } await verPadrao(); if (padrao.tocando) dizer(''); }
    async function tirarPadrao() { try { await apagarPadrao(); dizer('Padrão apagado.'); } catch (e) { log('✗ Padrão de luz: ' + (e?.message || e)); dizer('O teclado não confirmou. Veja o Log.'); } await verPadrao(); }
    async function baixarPadrao() {
      try {
        const b = await lerPadrao(); if (!b) throw new Error('não há padrão inteiro na memória');
        const nome = store.configs?.find((c) => c.key === store.currentConfig)?.name?.replace(/[^\p{L}\p{N} ._-]/gu, '') || 'perfil', a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(paraJson(b), null, 1)], { type: 'application/json' })), download: `padrao-${nome}.json` });
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); dizer('Padrão exportado. O arquivo está em Downloads.');
      } catch (e) { log('✗ Baixar padrão: ' + (e?.message || e)); dizer('Não deu para exportar. O motivo está no Log.'); }
    }
    function carregarPadrao() {
      const input = h('input', { type: 'file', accept: '.json,application/json' });
      input.addEventListener('change', async () => {
        if (!input.files[0] || gravando) return; let b;
        try { let j; try { j = JSON.parse(await input.files[0].text()); } catch { j = null; } b = deJson(j); } catch (e) { dizer(e.message); return; }
        gravando = true; pintarCaptura();
        try { const r = await salvarPadrao(b, (f) => dizer(`Salvando no teclado: ${Math.round(f * 100)}%`)); await ligarNovo(); dizer('Padrão importado e salvo no teclado.' + contar(r)); }
        catch (e) { log('✗ Carregar padrão: ' + (e?.message || e)); dizer('Não deu para salvar. O motivo está no Log.'); }
        finally { gravando = false; await verPadrao(); board.recolor(); }
      });
      input.click();
    }
    const ledsDasTeclas = () => [...new Set(board.keys.flatMap((k) => ledCols(k).filter((c) => c < 15).map((c) => k.row * 15 + c)))];
    // grava as cores até achar a repetição; serve à iluminação e à indicação de perfil. parou() = true cancela
    async function gravarCores(dizer, parou) {
      let pintou = 0, ciclo = null; const olhar = [5, 8, 12, 17, 24, 32, 39]; // segundos em que procura a repetição
      const g = await gravarEfeito(40, (q, s) => {
        const agora = performance.now(); if (agora - pintou < 50) return;
        pintou = agora; frame = paraGrade(q); quadroB = null; dizer(`Capturando: ${Math.floor(s)} s. Procurando onde o padrão se repete.`);
        if (liveOn) { const e = externo; externo = 1; board.recolor(); externo = e; }
      }, (g) => { if (parou() || !topPanel.isConnected) return true; if (!olhar.length || g.duracao < olhar[0] * 1000) return false; olhar.shift(); ciclo = acharCiclo(g); return !!ciclo; });
      return { g, ciclo };
    }
    async function capturar() {
      if (gravando) return;
      gravando = true; parar = false;
      pintarCaptura();
      try {
        if (padrao.tocando) { await ligarPadrao(false); padrao = { ...padrao, tocando: false }; await new Promise((r) => setTimeout(r, 300)); } // para não capturar a si mesmo
        const { g, ciclo } = await gravarCores(dizer, () => parar);
        if (parar || !topPanel.isConnected) { dizer('Captura cancelada. Nada foi salvo.'); return; }
        log(`Captura: ${g.quadros.length} quadros em ${(g.duracao / 1000).toFixed(1)} s, ${g.leituras} leituras, ${g.perdidas} perdidas; repetição: ${ciclo ? (ciclo.ms / 1000).toFixed(2) + ' s, diferença ' + ciclo.erro.toFixed(3) : 'não achada'}.`);
        if (g.quadros.length < 2) { dizer('As cores não mudaram. Deixe o padrão tocando no EchoRGB e tente de novo.'); return; }
        dizer('Preparando o padrão…'); await new Promise((r) => setTimeout(r, 30));
        const leds = ledsDasTeclas(), r = {}; let p;
        if (!montarPadrao(g, ciclo, leds)) { dizer('Todas as teclas estavam apagadas. Nada foi salvo.'); return; }
        Object.assign(r, await salvarPadrao((tam) => (p = montarPadrao(g, ciclo, leds, tam)).bytes, (f) => dizer(`Salvando no teclado: ${Math.round(f * 100)}%`))); await ligarNovo();
        log(`Padrão salvo: ${p.quadros} quadros, ${p.porSegundo.toFixed(1)} por segundo, ${p.cores} cores, ${p.bytes.length} bytes, desvio médio ${p.erro.toFixed(1)} de 255.`);
        dizer(ciclo ? `Salvo: o padrão se repete a cada ${p.segundos.toFixed(1).replace('.', ',')} s. Feche o EchoRGB para ver o teclado tocando sozinho.${contar(r)}` : `Salvo, mas o app não achou a repetição: juntou o fim com o começo de um trecho de ${p.segundos.toFixed(0)} s. Feche o EchoRGB para ver.${contar(r)}`);
      } catch (e) { log('✗ Capturar e Salvar: ' + (e?.message || e)); dizer('Não deu para salvar. O motivo está no Log.'); }
      finally { gravando = false; await verPadrao(); board.recolor(); }
    }
    const clearAll = () => {
      if (decorativa()) return pintarLeds(leds.flat(), false);
      if (externo || gravando || padrao.tocando) return;
      mexeu = Date.now(); suja = false; // limpar apaga tudo: não depende do que foi lido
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
    const swSentido = toggle({ label: 'Inverter o sentido do efeito', onChange: (v) => setBase({ direction: v ? 'Backward' : 'Forward' }) });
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
      if (state.base?.open === 'Close' || padrao.tocando || externo) { pendente = true; return; } // o app só enxerga a pintura com a luz acesa: apaga quando ligar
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
    // o que a tecla OnOff faz a cada toque: vale para o teclado todo (firmware v16)
    let ciclo = 7;
    const ciclos = [['As duas', 4], ['Só a superior (norte)', 2], ['Só a inferior (sul)', 1]].map(([label, bit]) => [toggle({ label, value: true, onChange: async (on) => {
      const novo = on ? ciclo | bit : ciclo & ~bit;
      cicloNota.hidden = !!novo;
      if (!novo) { cicloNota.textContent = 'Deixe pelo menos uma ligada.'; return mostrarCiclo(); }
      try { await gravarAtalho(novo); ciclo = novo; log(`Atalho da luz: ${[[1, 'sul'], [2, 'norte'], [4, 'as duas']].filter(([b]) => novo & b).map((x) => x[1]).join(', ')} e desligar (salvo no teclado)`); }
      catch (e) { log('✗ Atalho da luz: ' + (e?.message || e)); cicloNota.textContent = 'O teclado não confirmou a mudança. Veja o Log (clique na versão, embaixo do menu).'; cicloNota.hidden = false; }
      mostrarCiclo();
    } }), bit]);
    const cicloNota = h('p', { class: 'small', hidden: true });
    const mostrarCiclo = () => ciclos.forEach(([t, bit]) => t.set(!!(ciclo & bit)));
    const cicloCard = h('div', { class: 'fn-lado ciclo-luz', title: 'O que a tecla OnOff acende a cada toque, antes de desligar. Vale em todos os perfis.', style: { display: 'none' } }, h('b', {}, 'Atalho de ligar a luz'), ...ciclos.map(([t]) => t), cicloNota);
    if (madcat(ATALHO)) lerAtalho().then((v) => { if (v) { ciclo = v; mostrarCiclo(); cicloCard.style.display = ''; } }).catch((e) => log('✗ Atalho da luz: ' + (e?.message || e)));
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
      ['aviso', 'Indicação de perfil', aviso.el, 'aviso'],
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

    const topPanel = h('div', { class: 'panel top-panel luz-topo' }, h('div', { class: 'left' }, perfis), board.el, h('div', { class: 'right' }, swLive, fnCard, cicloCard, notaExterno));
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
          h('div', { class: 'card' }, h('h3', {}, 'Modo de luz'), modeGrid, temPadrao ? capturaBox : null),
          h('div', { class: 'card' },
            h('h3', {}, 'Ajustes'),
            chaves,
            sLum, sSpeed, notaNivel, swSentido,
            presets,
            h('details', {}, h('summary', {}, 'Saturação'), sats),
          ),
        ),
      );

    root.append(topPanel, h('div', { class: 'panel' + (madcat(LUZ) ? ' luz-corpo' : '') }, madcat(LUZ) ? viewTabs : '', basicoPanel, avancadoPanel)); // Indicação de perfil e Caps Lock só existem no firmware modificado

    // ---- comandos ----
    async function setBase(patch) {
      if (!state.base) return;
      const acendeu = state.base.open === 'Close' && patch.open && patch.open !== 'Close';
      Object.assign(state.base, patch);
      const { open, mode, luminance, speed, direction, selectStaticColor } = state.base;
      await run('setLightingBase', () => kb.setLightingBase({ area: area(), config: 'Base', lamp: lampFor(), data: { open, mode, luminance, speed, direction, selectStaticColor } }, lampFor()));
      if (acendeu) setTimeout(aoAcender, 200);
      if (temPadrao && !segueRgb && patch.open && !decorativa()) { // a v13 toca o padrão mesmo com o RGB desligado: quem apaga e acende os dois juntos é o app
        if (patch.open === 'Close' && padrao.tocando) await pararPadrao(true); else if (patch.open !== 'Close' && pausado) await tocarPadrao();
      }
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
    async function escolherL(m) { // um L tira o padrão capturado da frente; ele continua salvo
      if (gravando) return;
      pausado = aberto = false; dizer('');
      if (temPadrao && padrao.tocando && !decorativa()) { try { await ligarPadrao(false); } catch (e) { log('✗ Padrão de luz: ' + (e?.message || e)); } padrao = { ...padrao, ligado: false, tocando: false }; setTimeout(aoAcender, 250); }
      await setBase({ mode: m });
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
    function pintarChaves() { // RGB desligado com o padrão tocando: os dois LEDs estão acesos, e as chaves mostram isso
      if (!state.base) return;
      const o = state.base.open === 'Close' && padrao.tocando && !segueRgb && !decorativa() ? 'Open' : state.base.open;
      swOpen.set(o !== 'Close'); swUp.set(o === 'Open' || o === 'OpenUp'); swDown.set(o === 'Open' || o === 'OpenDown');
    }
    function render() {
      tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.i === state.areaIdx));
      const b = state.base;
      board.recolor();
      if (!b) return;
      const count = areas[state.areaIdx]?.count || 20;
      const nomes = nomesLuz(store.dev, state.areaIdx, count);
      modeGrid.classList.toggle('com-nome', !!nomes);
      modeGrid.replaceChildren(...Array.from({ length: count }, (_, m) =>
        h('button', { class: 'mode' + (b.mode === m ? ' on' : ''), onClick: () => escolherL(m) }, `L${m + 1}`, nomes && h('small', {}, nomes[m]))));
      if (temPadrao) { capturaBox.hidden = decorativa(); if (!decorativa()) pintarCaptura(); }
      pintarChaves();
      sLum.set(b.luminance);
      sSpeed.set(b.speed);
      swSentido.set(b.direction === 'Backward');
      presets.replaceChildren(...state.palette.map((hex, i) => {
        const p = h('input', { type: 'color', value: hex, onChange: (e) => setPaletteColor(i, e.target.value) });
        return h('div', { class: 'preset' + (b.selectStaticColor === i ? ' on' : ''), onClick: (e) => { if (e.target !== p) setBase({ selectStaticColor: i }); } },
          i === 0 ? h('span', { class: 'rainbow' }) : p, h('span', {}, `Preset ${i + 1}`));
      }));
      sats.forEach((s, i) => s.set(state.sat['RGB'[i]]));
    }
    if (liveOn && state.custom.length) frame = structuredClone(state.custom); // a tela já abre com as cores que estão no teclado
    await selectArea(0);
    await verPadrao();
    if (!padrao.tocando) suja = false;
    if (segueAjustes && padrao.tocando && !padrao.segue && state.base) { try { await setBase({ luminance: 100, speed: 50 }); await ligarPadrao(true, true); await verPadrao(); } catch (e) { log('✗ Padrão de luz: ' + (e?.message || e)); } } // ligado na v14: passa a obedecer, sem mudar o que se vê
    if (madcat(LUZ)) await abrirCapsFn(); // o cartão Camada Fn está sempre à vista
    if (pedido.tela) { const abrir = pedido.tela; pedido.tela = null; if (madcat(LUZ)) switchView(abrir); }

    // acompanha mudanças feitas no próprio teclado (Fn + teclas de luz)
    const onEvent = (ev) => {
      if (ev.type === 'lightingBase') avisoDeLuz(ev.data);
      if (ev.type === 'lightingBase' && ev.data?.area === area()) {
        if (state.base?.open === 'Close' && ev.data.open && ev.data.open !== 'Close') setTimeout(aoAcender, 200);
        const outroL = ev.data.mode != null && ev.data.mode !== state.base?.mode;
        state.base = { ...state.base, ...ev.data };
        if (temPadrao && !segueRgb && ev.data.open === 'Close' && padrao.tocando && !decorativa()) pararPadrao(true); else if (temPadrao && !segueRgb && ev.data.open && ev.data.open !== 'Close' && pausado) tocarPadrao(); // tecla que apaga a luz
        else if (outroL && padrao.tem) verPadrao(); // trocar o L pelo teclado também tira o padrão
        if (decorativa() && state.base.open !== 'Close') state.base.open = 'Open';
        render();
      }
      if (ev.type === 'lightingPalette' && ev.data?.staticColors) { state.palette = ev.data.staticColors.map(rgbToHex); render(); }
    };
    store.listeners.add(onEvent);

    // lê o que os LEDs estão mostrando, quadro a quadro; entre um e outro os demais comandos passam na fila
    let alive = true;
    if (comB) aviso.ler();
    (async () => {
      let fails = 0;
      while (alive && topPanel.isConnected && store.dev && fails < 3) {
        if (liveOn && !document.hidden && state.areaIdx === 0) {
          try {
            const f = await run('getLightingCustom', () => kb.getLightingCustom());
            if (!Array.isArray(f)) throw f;
            fails = 0;
            verExterno(f);
            if (alive && liveOn) { frame = f; quadroB = comporB(); if (modo !== 'aviso') board.recolor(); }
          } catch { fails++; }
        }
        await new Promise((r) => setTimeout(r, liveOn && !document.hidden ? 40 : 300));
      }
      if (fails) { log('O teclado parou de informar as cores; o efeito nas teclas foi pausado.'); frame = quadroB = null; board.recolor(); }
    })();
    return () => { alive = false; gravarJa(); aviso.fechar(); store.listeners.delete(onEvent); };
  },
};
