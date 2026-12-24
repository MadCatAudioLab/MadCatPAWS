// Tela dos teclados do qmk.top (terceira família). Mesmas abas da v1. Comandos em v3.js; teclas avançadas e macros em v3avancadas.js; arquivo em v3arquivo.js.
// Firmware e imagens da telinha ficam de fora.
import { h, log, stepper, slider, toggle, rgbToHex, hexToRgb } from './ui.js';
import { store, ROWS } from './store.js';
import { createKeyboard } from './keyboard.js';
import { graficoCurso } from './graficocurso.js';
import { regua } from './regua.js';
import { COL, OPCIONAIS, RT, LUGARES, POR_TECLA, POLLING, hexa } from './v3.js';
import { nomeV3, listaFuncoes, NADA } from './v3funcoes.js';
import { painelAvancadasV3, painelMacroV3, tipoV3, TIPOS } from './v3avancadas.js';
import { desenhar as formato, desenharModelo, emFileiras, vazio, ESSENCIAIS } from './v3desenho.js';
import { exportarV3, importarV3 } from './v3arquivo.js';

const LUZES = { 1: 'Cor fixa', 2: 'Respiração', 3: 'Espectro', 4: 'Onda', 5: 'Ondulação', 6: 'Gotas', 7: 'Cobra', 8: 'Ao apertar', 9: 'Convergir', 10: 'Senoide', 11: 'Caleidoscópio', 12: 'Linha', 13: 'Cor por tecla', 14: 'Laser', 15: 'Onda circular', 16: 'Colorido', 17: 'Chuva', 18: 'Meteoro', 19: 'Apaga ao apertar', 23: 'Trem', 24: 'Fogos' };
const LADOS = ['Apagada', 'Cor fixa', 'Respiração', 'Espectro', 'Onda', 'Cobra'];
const SENTIDOS = { 4: ['→', '←', '↓', '↑'], 7: ['Em Z', 'Em círculo'], 11: ['Para fora', 'Para dentro'], 12: ['→', '←'], 15: ['Anti-horário', 'Horário'], 24: ['1', '2'] };
const MAPEAR = ['combo', 'macros', 'funcoes', 'desativar'], AVANCADAS = TIPOS.map(([n]) => n);
let switches = {};
const lembrar = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, JSON.stringify(v)); return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

export async function lerTudoV3(t, passo = () => {}) {
  const muda = /teclas|coluna|DKS/;
  const le = async (rotulo, f) => { try { const v = await f(); if (!muda.test(rotulo)) log(`v3 ${rotulo}:`, v); return v; } catch (e) { log(`✗ v3 ${rotulo}: ${e?.message || e}`); return null; } };
  const d = {}, perto = (n) => n != null && n < 8;
  if (t.sub) {
    d.opcoes = await le('opções', () => t.opcoes()); // antes das teclas: na gen2 diz qual Fn está em uso
    d.perfil = await le('perfil', () => t.perfil());
    d.luz = await le('luz', () => t.luz()); d.lado = await le('luz lateral', () => t.lateral());
    d.debounce = await le('debounce', () => t.debounce()); d.repouso = await le('repouso', () => t.repouso()); d.auto = await le('sistema automático', () => t.autoSistema());
    if (t.sub === 'gen2') { d.polling = await le('polling', () => t.polling()); d.recursos = await le('recursos', () => t.recursos()); }
    if (perto(d.perfil)) {
      passo('Lendo as teclas…');
      d.base = await le('teclas', () => t.mapa(d.perfil)); d.fn = await le('teclas da Fn', () => t.mapa(d.perfil, { fn: true }));
      if (t.magnetico && d.base) {
        passo('Lendo o acionamento…');
        const col = {}; let ok = true;
        for (const [n, c] of Object.entries(COL)) if (![COL.acoes, COL.calibracao, ...OPCIONAIS].includes(c)) { col[c] = await le(`coluna ${n}`, () => t.coluna(c)); ok &&= !!col[c]; }
        d.sub = [null]; for (let s = 1; s < 4; s++) { d.sub.push(await le(`teclas do mapa ${s}`, () => t.mapa(d.perfil, { sub: s }))); ok &&= !!d.sub[s]; }
        col[COL.acoes] = Array.from({ length: 128 }, () => [0, 0, 0, 0]);
        if (ok) for (let k = 0; k < LUGARES; k++) if (tipoV3({ col }, k) === 'DKS') col[COL.acoes][k] = (await le(`DKS ${k}`, () => t.acoesDks(k))) ?? [0, 0, 0, 0];
        if (ok && t.sub === 'gen2') { // existem só nas versões mais novas; fora delas a resposta não faz sentido
          if (t.revisao >= 0x400) { const v = await le('coluna topo', () => t.coluna(COL.topo)); if (v?.slice(0, LUGARES).every((x) => x <= 25)) col[COL.topo] = v; }
          if (t.revisao >= 0x300) { const v = await le('coluna switches', () => t.coluna(COL.switches)); if (v?.slice(0, LUGARES).every((x) => switches[x])) col[COL.switches] = v; }
        }
        if (ok) d.col = col;
      }
    }
  }
  log('v3 pacotes:', t.trafego.filter(([p]) => p[0] !== 0x8f).map(([p, r]) => `${hexa(p)}>${r ? hexa(r) : '-'}`).join(' '));
  t.trafego = [];
  return d;
}

export async function mostrarV3(app, t, { nomeUsb, topo, rodape, sair, hid }) {
  let modelo = null;
  try { modelo = (await import('./v3nomes.json')).default[t.info.id]; } catch (e) { log(`✗ v3 lista de modelos: ${e?.message || e}`); }
  let ficha = null;
  try { const f = (await import('./v3fichas.json')).default; switches = f.switches; ficha = f.fichas[t.info.id] ?? null; } catch (e) { log(`✗ v3 fichas: ${e?.message || e}`); }
  let desenho = null, semTecla = new Set(); // o desenho certo deste modelo e os lugares de fábrica que não são tecla nele
  try { const f = (await import('./v3layouts.json')).default, n = f.m[t.info.id]; if (n != null) { desenho = f.d[n]; semTecla = new Set(f.s[t.info.id]); } } catch (e) { log(`✗ v3 desenhos: ${e?.message || e}`); }
  log('v3 desenho:', desenho ? `do modelo, ${desenho.length / 5} teclas` : 'aproximado');
  const [nome, marca] = (modelo ?? '').split('|'), titulo = nome || nomeUsb || 'Teclado';
  log('v3 modelo:', t.info.id, modelo ?? 'fora da lista');
  let camada = 'base', aba = 'combo', sel = [], ocupado = false, d, todos = false, conhecidas = new Set(), pincel = '#ff0000', aoSair = null;
  // cor fixa = 7 e arco-íris = 8 na maioria; em Akko e MonsGeek costuma ser o contrário. O teclado não diz: dá para inverter na tela
  let trocada = lembrar(`v3-cor-${t.info.id}`) ?? /akko|monsgeek/i.test(modelo ?? '');
  const FIXA = () => (trocada ? 8 : 7), ARCO = () => (trocada ? 7 : 8), aviso = h('p', { class: 'muted' }, 'Lendo o teclado…');

  async function parar() { const f = aoSair; aoSair = null; try { await f?.(); } catch (e) { log(`✗ v3 leitura ao vivo: ${e?.message || e}`); } }
  async function carregar() {
    await parar(); sel = [];
    app.replaceChildren(h('div', { class: 'connect' }, topo(), aviso, rodape()));
    d = await lerTudoV3(t, (s) => { aviso.textContent = s; });
    d.ficha = ficha; d.cores = lembrar(`v3-cores-${t.info.id}`) ?? {}; // o teclado não devolve as cores por tecla: a cópia fica neste navegador
    desenhar();
  }
  // uma gravação por vez; falhou, relê tudo para a tela mostrar o que ficou no teclado
  async function mudar(rotulo, f, { reler = false } = {}) {
    if (ocupado) return;
    await parar(); ocupado = true; app.firstChild.inert = true;
    let falhou = false;
    try { log(`v3 → ${rotulo}`); await f(); log(`v3 ← ${rotulo}: ok`); } catch (e) { falhou = true; log(`✗ v3 ${rotulo}: ${e?.message || e}`); log('v3 pacotes:', t.trafego.slice(-30).map(([p, r]) => `${hexa(p)}>${r ? hexa(r) : '-'}`).join(' ')); }
    ocupado = false; if (app.firstChild) app.firstChild.inert = false; t.trafego = [];
    if (falhou) alert('O teclado não confirmou a mudança. Copie o log e envie para vermos.');
    if (falhou || reler) await carregar();
  }

  function desenhar() {
    const lugar = (k) => k.col * ROWS + k.row, conteudo = h('div', { class: 'content' }), dado = (n, v) => h('div', {}, h('span', { class: 'muted small' }, n), h('b', {}, v ?? '—'));
    const opcoes = (itens, atual, f) => itens.map((n, i) => h('button', { class: 'ghost' + (i === atual ? ' on' : ''), onClick: () => i !== atual && f(i) }, n));
    const vivo = new Map(), fundo = new Map(); let kb = null, fileiras = true;
    if (d.base) {
      fileiras = emFileiras(d.base);
      for (let k = 0; k < LUGARES; k++) if (!vazio(d.base[k]) || !vazio(d.fn?.[k])) conhecidas.add(k);
      if (fileiras && !desenho) ESSENCIAIS.forEach((k) => conhecidas.add(k));
      const usados = todos ? new Set(Array.from({ length: LUGARES }, (_, k) => k)) : conhecidas;
      if (desenho) {
        const tem = new Set(desenho.filter((_, i) => i % 5 === 0)), r = desenharModelo(desenho, [...usados].filter((k) => !tem.has(k) && (todos || !semTecla.has(k))).sort((a, b) => a - b));
        d.lugares = r.lugares; store.styles = r.estilos;
      } else { d.lugares = [...usados]; store.styles = formato(usados, fileiras); }
      const mm = (c, k) => `${t.emMm(c, d.col[c][k])}`, rt = (k) => !!(d.col?.[COL.modo][k] & RT);
      kb = createKeyboard({
        selectable: true,
        label: (k) => nomeV3(camada === 'base' && tipoV3(d, lugar(k)) === 'MT' ? d.sub[1][lugar(k)] : d[camada]?.[lugar(k)]),
        badge: (k) => (camada === 'base' && !t.calibrando ? tipoV3(d, lugar(k)) ?? '' : ''),
        cantos: (k) => { const i = lugar(k); return aba !== 'curso' || !d.col ? null : rt(i) ? [mm(COL.curso, i), mm(COL.pressionar, i), mm(COL.soltar, i)] : [mm(COL.curso, i)]; },
        color: (k) => {
          const i = lugar(k), a = vivo.get(i);
          if (aba === 'travel') return a > 0.05 ? (a >= t.emMm(COL.curso, d.col[COL.curso][i]) ? '#1f5cff' : '#6f97ff') : null;
          return aba === 'luz' && d.luz?.modo === POR_TECLA && d.cores[i] ? rgbToHex(d.cores[i]) : null;
        },
        info: (k) => { const i = lugar(k); return aba === 'calibracao' && t.calibrando && !vazio(d.base[i]) ? { topo: fundo.get(i) >= 1 ? 'Pronta' : 'Falta', pe: `${Math.min(100, Math.round((fundo.get(i) ?? 0) * 100))}%`, classe: fundo.get(i) >= 1 ? 'cal-sim' : 'cal-nao' } : null; },
        onSelect: (l) => {
          if (['travel', 'ajustes', 'calibracao', 'lado', 'perfil', 'desempenho'].includes(aba) || (aba === 'luz' && d.luz?.modo !== POR_TECLA)) return l.length && kb.select(() => false);
          const nova = l.find((k) => !sel.includes(lugar(k))); // em Teclas, uma por vez: a troca não pode ir para duas sem querer
          if (MAPEAR.includes(aba) && l.length > 1) { sel = []; return kb.select((k) => k === (nova ?? l[0])); }
          if (AVANCADAS.includes(aba) && l.length > 2) { const velhas = l.filter((k) => k !== nova); return kb.select((k) => k === nova || k === velhas.at(-1)); }
          const antes = sel.filter((x) => l.some((k) => lugar(k) === x)); // na ordem em que foram escolhidas
          sel = [...antes, ...l.map(lugar).filter((x) => !antes.includes(x))]; painel();
        },
      });
    }
    if (kb) for (const k of kb.keys) if (k.h < 0.5) kb.el.querySelector(`[data-rc="${k.row}-${k.col}"]`).classList.add('fatia'); // botão giratório
    const bts = [['base', 'Camada principal'], ['fn', 'Camada Fn']].map(([id, n]) => h('button', { class: 'ghost' + (id === camada ? ' on' : ''), disabled: !d[id], 'data-id': id, onClick: () => { camada = id; bts.forEach((b) => b.classList.toggle('on', b.dataset.id === id)); kb.refresh(); painel(); } }, n));
    // os mesmos grupos do qmk.top (pedido do Victor); cada item só aparece se o teclado tiver a função
    const g2 = t.sub === 'gen2', GRUPOS = [
      ['Configurar teclado', [['combo', 'Combinações'], ['macros', 'Macros'], ['funcoes', 'Funções'], ['desativar', 'Desativar tecla'], ...(d.col ? AVANCADAS.map((n) => [n, n === 'SOCD' ? 'Snap (SOCD)' : n]) : [])]],
      ['Disparo rápido', d.col ? [['curso', 'Curso'], ...(g2 && d.opcoes ? [['desempenho', 'Desempenho']] : []), ...(d.col[COL.switches] ? [['switches', 'Switches']] : [])] : []],
      ['Iluminação', [['luz', 'Luz principal'], ...(d.lado && (!ficha || ficha.l) ? [['lado', 'Luz lateral']] : [])]],
      ['Perfil local', [['perfil', 'Exportar e importar']]],
      ['Teste e calibração', d.col && g2 ? [['calibracao', 'Calibração'], ...(t.temAoVivo ? [['travel', 'Teste de curso']] : [])] : []],
      ['Mais', [['ajustes', 'Outros ajustes']]],
    ].filter(([, l]) => l.length);
    if (!GRUPOS.some(([, l]) => l.some(([id]) => id === aba))) aba = 'combo';
    const ir = async (id) => {
      if (id === aba) return;
      if (t.calibrando) return alert('Termine a calibração antes de sair desta aba.');
      const seguem = MAPEAR.includes(id) && MAPEAR.includes(aba); // a tecla escolhida continua entre as telas de mapear
      await parar(); vivo.clear(); aba = id; if (!seguem) kb?.select(() => false); menu(); kb?.refresh(); painel();
    };
    const linhaG = h('div', { class: 'row v3-grupos' }), linhaS = h('div', { class: 'row tight' });
    const menu = () => {
      const atual = GRUPOS.find(([, l]) => l.some(([id]) => id === aba));
      linhaG.replaceChildren(...GRUPOS.map((g) => h('button', { class: 'ghost' + (g === atual ? ' on' : ''), 'data-grupo': g[0], onClick: () => g !== atual && ir(g[1][0][0]) }, g[0])));
      linhaS.replaceChildren(...(atual[1].length < 2 ? [] : atual[1].map(([id, n]) => h('button', { class: 'ghost' + (id === aba ? ' on' : ''), 'data-id': id, onClick: () => ir(id) }, n))));
    };
    menu();
    const redesenhar = () => { kb.refresh(); painel(); };

    function painel() {
      conteudo.replaceChildren();
      if (aba === 'luz') return painelLuz();
      if (aba === 'travel') return painelTravel();
      if (aba === 'calibracao') return painelCalibracao();
      if (aba === 'ajustes') return painelAjustes();
      if (aba === 'lado') return painelLado();
      if (aba === 'desempenho') return painelDesempenho();
      if (aba === 'switches') return painelSwitches();
      if (aba === 'perfil') return painelPerfil();
      if (aba === 'macros') return conteudo.append(painelMacroV3({ t, mudar, redesenhar: painel, usar: usarMacro }));
      if (AVANCADAS.includes(aba)) return conteudo.append(painelAvancadasV3({ t, d, qual: aba, sel, mudar, limpar: () => kb.select(() => false), escolher: (l) => kb.select((k) => l.includes(lugar(k))), redesenhar }));
      if (MAPEAR.includes(aba)) {
        if (!sel.length) return conteudo.append(h('p', { class: 'muted center' }, 'Selecione uma tecla no teclado acima.'));
        const preso = presa(sel[0]), fn = camada === 'fn';
        if (preso) return conteudo.append(preso);
        if (aba === 'desativar') return conteudo.append(h('div', { class: 'live-box' }, h('p', {}, fn ? 'Limpar tira a função desta tecla na camada Fn: ela passa a valer o mesmo que na camada principal.' : 'Desativada, a tecla não faz nada ao ser apertada. Serve para evitar toques sem querer.'),
          h('button', { class: 'cal-btn', onClick: () => atribuir(NADA) }, fn ? 'Limpar na camada Fn' : 'Desativar esta tecla')));
        return conteudo.append(listaFuncoes(atribuir, { quais: aba === 'combo' ? [0] : [1, 2, 3] }));
      }
      painelCurso();
    }
    const presa = (k) => { const n = tipoV3(d, k); return camada === 'base' && n && n !== 'SOCD' ? h('p', { class: 'warn' }, `Esta tecla usa ${n}. Mude na aba ${n}, ou exclua a função lá antes de trocar a tecla aqui.`) : null; };
    const atribuir = (v) => { const k = sel[0], qual = camada, fn = qual === 'fn'; return mudar(`${fn ? 'Fn' : 'tecla'} ${k} = ${hexa(v)}`, async () => { d[qual][k] = await t.gravarTecla(d.perfil, k, v, { fn }); kb.refresh(); painel(); }); };
    function usarMacro(n) {
      if (!sel.length) return h('p', { class: 'muted small center' }, 'Para usar o macro, selecione uma tecla no teclado acima.');
      return presa(sel[0]) ?? h('div', { class: 'row v1-listas' }, h('span', {}, 'Usar este macro na tecla selecionada:'), ['Um toque: executa', 'Um toque: repete sem parar; outro toque para', 'Segurar: repete; soltar para'].map((r, i) => h('button', { class: 'ghost small-btn', onClick: () => atribuir([9, i, n, 0]) }, r)));
    }
    function painelDesempenho() {
      const o = d.opcoes;
      conteudo.append(h('div', { class: 'v1-luz' }, stepper({ label: 'Estabilidade do RT', min: 0, max: 125, step: 25, value: o.estavel, onChange: (v) => mudar(`estabilidade ${v}`, async () => { d.opcoes = await t.mudarOpcoes({ estavel: v }); painel(); }) }),
        h('p', { class: 'muted small' }, 'Firma a leitura no fim do curso. Quanto maior, mais estável e com um pouco mais de atraso.'), toggle({ label: 'Evitar toque sem querer', value: o.semQuerer, onChange: (v) => mudar(`evitar toque ${v}`, async () => { d.opcoes = await t.mudarOpcoes({ semQuerer: v }); painel(); }) }),
        h('p', { class: 'muted small' }, 'Compensa a folga no fundo e a vibração da mesa quando o ajuste está muito sensível.')));
    }
    function painelSwitches() {
      const tudo = h('button', { class: 'ghost small-btn', onClick: () => kb.select((k) => !vazio(d.base[lugar(k)])) }, 'Selecionar todas'), usados = [...new Set(d.lugares.map((k) => d.col[COL.switches][k]))];
      conteudo.append(h('p', { class: 'center' }, 'No teclado agora: ', usados.map((n) => switches[n]).join(', ')));
      if (!sel.length) return conteudo.append(h('p', { class: 'muted center' }, 'Trocou os switches? Selecione as teclas no teclado acima e escolha o modelo novo.'), h('div', { class: 'row v1-listas' }, tudo));
      const lista = ficha?.sw?.length ? ficha.sw : Object.keys(switches).map(Number), atual = d.col[COL.switches][sel.at(-1)];
      conteudo.append(h('div', { class: 'row v1-listas' }, tudo), ficha?.sw ? '' : h('p', { class: 'muted small center' }, 'Não sabemos quais destes o seu teclado aceita. Escolha só o modelo que você tem; depois, refaça a calibração.'),
        h('div', { class: 'keygrid' }, lista.map((n) => h('button', { class: 'keybtn' + (n === atual ? ' on' : ''), 'data-sw': n, onClick: () => mudar(`switch ${n} em ${sel.join(' ')}`, async () => { const l = sel.map((k) => [COL.switches, k, n]); await t.gravarColunas(l); for (const [c, k, v] of l) d.col[c][k] = v; redesenhar(); }) }, switches[n]))));
    }
    function painelPerfil() {
      conteudo.append(h('div', { class: 'live-box' }, h('p', {}, `O arquivo leva o perfil ${d.perfil + 1} inteiro: teclas, Fn, funções avançadas, curso, luz, cores e macros.`), h('div', { class: 'row' },
        h('button', { onClick: async () => { if (ocupado) return; app.firstChild.inert = true; await exportarV3(t, d, titulo); app.firstChild.inert = false; } }, 'Exportar'),
        h('button', { class: 'ghost', onClick: async () => { const a = await importarV3(t, d); if (a) mudar('importar perfil', async () => { await a.aplicar((s) => log('v3 importar:', s)); lembrar(`v3-cores-${t.info.id}`, a.cores ?? {}); }, { reler: true }); } }, 'Importar'))));
    }
    function painelCurso() {
      const tudo = h('button', { class: 'ghost small-btn', onClick: () => kb.select((k) => !vazio(d.base[lugar(k)])) }, 'Selecionar todas');
      if (!sel.length) return conteudo.append(h('p', { class: 'muted center' }, 'Selecione teclas no teclado acima (clique ou arraste).'), h('div', { class: 'row v1-listas' }, tudo));
      const c = sel.at(-1), rt = !!(d.col[COL.modo][c] & RT), passo = t.unidade >= 0.1 ? 0.1 : ficha?.c?.[2] >= 0.005 ? ficha.c[2] : 0.01, teto = ficha?.c?.[1] ?? 3.5, tetoRt = ficha?.a?.[1] ?? 2.5;
      const por = (rotulo, l) => mudar(rotulo, async () => { await t.gravarColunas(l); for (const [x, k, v] of l) d.col[x][k] = v; redesenhar(); });
      const barra = (label, col, max, min = passo) => stepper({ label, min, max, step: col === COL.topo ? 0.1 : passo, value: t.emMm(col, d.col[col][c]), unit: 'mm', vertical: true, onChange: (v) => por(`${label} ${v} em ${sel.join(' ')}`, sel.map((k) => [col, k, t.deMm(col, v)])) });
      conteudo.append(h('div', { class: 'row v1-listas' }, opcoes(['Curso', 'Rapid Trigger (RT)'], +rt, (i) => por(`RT ${i} em ${sel.join(' ')}`, sel.map((k) => [COL.modo, k, i ? d.col[COL.modo][k] | RT : d.col[COL.modo][k] & ~RT]))), tudo),
        h('div', { class: 'row-center' }, barra(rt ? 'Primeiro acionamento' : 'Curso de acionamento', COL.curso, teto, 0.1), ...(rt ? [barra('Sensibilidade ao pressionar', COL.pressionar, tetoRt), barra('Sensibilidade ao soltar', COL.soltar, tetoRt)] : [barra('Curso para soltar', COL.soltura, teto, 0.1)]), ...(d.col[COL.topo] ? [barra('Zona morta no topo', COL.topo, 1, 0)] : []), barra('Zona morta no fundo', COL.morta, 1, 0)));
    }
    function painelTravel() {
      const r = regua(); let atual = null, quadro = 0;
      conteudo.append(h('div', { class: 'live-box' }, h('p', { class: 'muted small' }, 'Aperte uma tecla para ver o curso dela. Só funciona pelo cabo.'), r.el)); r.mostrar(0, false);
      const pinta = () => { quadro = 0; const mm = vivo.get(atual) ?? 0; r.mostrar(mm, atual != null && mm >= t.emMm(COL.curso, d.col[COL.curso][atual])); kb.refresh(); };
      aoSair = async () => { cancelAnimationFrame(quadro); await t.pararAoVivo(); };
      t.aoVivo((k, mm) => { if (k >= LUGARES) return; if (mm > 0.05 && !(vivo.get(k) > 0.05)) atual = k; vivo.set(k, mm); quadro ||= requestAnimationFrame(pinta); }).catch((e) => log(`✗ v3 Travel Test: ${e?.message || e}`));
    }
    function painelCalibracao() {
      const alvo = d.lugares.filter((k) => !vazio(d.base[k])), g = graficoCurso(), conta = h('b', {}, '0'), feitas = () => alvo.filter((k) => fundo.get(k) >= 1).length, estado = h('p', { class: 'small' }, 'Inicie sem nenhuma tecla apertada.');
      const bt = h('button', { class: 'cal-btn', onClick: async () => {
        if (t.calibrando) {
          const falta = alvo.length - feitas();
          if (falta && !confirm(`Faltam ${falta} teclas. As que você não apertou até o fundo podem ficar descalibradas. Encerrar mesmo assim?`)) return;
          bt.disabled = true; await parar();
          try { await t.encerrarCalibracao(); log(`v3 calibração encerrada: ${feitas()} de ${alvo.length}`); } catch (e) { bt.disabled = false; log(`✗ v3 calibração: ${e?.message || e}`); return alert('O teclado não respondeu. Não tire o cabo: clique de novo em Parar calibração.'); }
          fundo.clear(); return redesenhar();
        }
        if (!confirm('A calibração é refeita no teclado inteiro. Depois de começar, aperte TODAS as teclas até o fundo, uma por uma, antes de parar, e não tire o cabo. Começar?')) return;
        bt.disabled = true; estado.textContent = 'Não aperte nada por 2 segundos…';
        try { await t.calibrar(); log('v3 calibração iniciada'); } catch (e) { bt.disabled = false; log(`✗ v3 calibração: ${e?.message || e}`); return alert('O teclado não respondeu. Copie o log e envie para vermos.'); }
        bt.disabled = false; bt.textContent = 'Parar calibração'; bt.classList.add('danger'); estado.textContent = 'Agora aperte cada tecla até o fundo e segure até ela ficar verde. Pode repetir.';
        let on = true, fim; aoSair = async () => { on = false; await fim; };
        fim = (async () => { while (on && app.querySelector('.v3')) { try { const p = await t.progresso(); for (const k of alvo) if (p[k] > (fundo.get(k) ?? 0)) fundo.set(k, p[k]); g.ponto(Math.min(4, Math.max(...alvo.map((k) => p[k])) * 3)); conta.textContent = feitas(); kb.refresh(); } catch (e) { log(`✗ v3 progresso: ${e?.message || e}`); await new Promise((ok) => setTimeout(ok, 500)); } } })();
      } }, 'Iniciar calibração');
      conteudo.append(h('div', { class: 'live-box' }, h('h3', {}, 'Calibração do teclado'), bt, estado, h('p', { class: 'muted small' }, 'Teclas prontas: ', conta, ` / ${alvo.length}`), g.el));
    }
    function painelLuz() {
      if (!d.luz) return conteudo.append(h('p', { class: 'muted center' }, 'O teclado não informou a luz.'));
      const luz = (o) => { const n = { ...d.luz, ...o }; if (n.cor < 7) n.cor = FIXA(); return mudar(`luz ${JSON.stringify(o)}`, async () => { d.luz = await t.mudarLuz(n); if (sel.length) kb.select(() => false); redesenhar(); }); };
      const cor = (valor, ao) => h('input', { type: 'color', value: valor, onChange: (e) => ao(e.target.value) }), arco = d.luz.cor === ARCO();
      const pintar = (l, c = hexToRgb(pincel)) => { for (const k of l) if (c) d.cores[k] = c; else delete d.cores[k]; lembrar(`v3-cores-${t.info.id}`, d.cores); kb.refresh(); };
      const enviar = () => mudar('cores por tecla', async () => { aviso.textContent = 'Enviando as cores…'; await t.mandarCores(d.cores); if (d.luz.modo !== POR_TECLA) d.luz = await t.mudarLuz({ ...d.luz, modo: POR_TECLA, cor: FIXA(), opcao: 0 }); redesenhar(); });
      conteudo.append(h('div', { class: 'v1-luz' },
        slider({ label: 'Brilho', max: Math.max(4, d.luz.brilho), value: d.luz.brilho, onChange: (v) => luz({ brilho: v }) }), h('p', { class: 'muted small' }, 'Brilho 0 apaga a luz.'),
        slider({ label: 'Velocidade', max: 4, value: d.luz.velocidade, onChange: (v) => luz({ velocidade: v }) }),
        h('div', { class: 'keygrid' }, Object.entries(LUZES).map(([m, n]) => h('button', { class: 'keybtn' + (d.luz.modo === +m ? ' on' : ''), 'data-modo': m, onClick: () => luz({ modo: +m, opcao: 0 }) }, n))),
        SENTIDOS[d.luz.modo] && h('div', { class: 'row tight' }, h('span', {}, 'Sentido'), opcoes(SENTIDOS[d.luz.modo], d.luz.opcao, (i) => luz({ opcao: i }))),
        d.luz.modo === POR_TECLA ? h('div', { class: 'content-av' }, h('div', { class: 'row' }, h('span', {}, 'Selecione teclas no teclado acima e escolha a cor.'), cor(pincel, (v) => { pincel = v; }),
          h('button', { class: 'ghost', onClick: () => (sel.length ? pintar(sel) : log('Selecione uma ou mais teclas.')) }, 'Pintar as teclas selecionadas'), h('button', { class: 'ghost', onClick: () => pintar(d.lugares) }, 'Pintar todas'), h('button', { class: 'ghost', onClick: () => pintar(sel.length ? sel : d.lugares, null) }, 'Limpar'), h('button', { onClick: enviar }, 'Enviar ao teclado')),
          h('p', { class: 'muted small' }, 'Pinte tudo e envie uma vez só: cada envio leva alguns segundos, e envios seguidos travam estes teclados. Eles também não devolvem as cores, então a cópia fica neste navegador.'))
          : h('div', { class: 'row' }, opcoes(['Uma cor', 'Arco-íris'], +arco, (i) => luz({ cor: i ? ARCO() : FIXA() })), arco ? null : cor(rgbToHex(d.luz.rgb), (v) => luz({ cor: FIXA(), rgb: hexToRgb(v) })),
            h('button', { class: 'ghost small-btn', title: 'Alguns modelos usam os dois ao contrário', onClick: () => { trocada = !trocada; lembrar(`v3-cor-${t.info.id}`, trocada); painel(); } }, 'Os dois estão trocados?')),
      ));
    }
    function painelLado() {
      const lado = (o) => { const n = { ...d.lado, ...o }; if (n.cor < 7) n.cor = FIXA(); return mudar(`luz lateral ${JSON.stringify(o)}`, async () => { d.lado = await t.mudarLuz(n, true); redesenhar(); }); }, arco = d.lado.cor === ARCO();
      conteudo.append(h('div', { class: 'v1-luz' }, h('p', { class: 'muted small' }, 'Só faz diferença se o seu teclado tiver LEDs nas laterais.'), h('div', { class: 'row tight' }, opcoes(LADOS, d.lado.modo, (i) => lado({ modo: i }))),
        slider({ label: 'Brilho', max: Math.max(4, d.lado.brilho), value: d.lado.brilho, onChange: (v) => lado({ brilho: v }) }), slider({ label: 'Velocidade', max: Math.max(4, d.lado.velocidade), value: d.lado.velocidade, onChange: (v) => lado({ velocidade: v }) }),
        h('div', { class: 'row' }, opcoes(['Uma cor', 'Arco-íris'], +arco, (i) => lado({ cor: i ? ARCO() : FIXA() })), arco ? null : h('input', { type: 'color', value: rgbToHex(d.lado.rgb), onChange: (e) => lado({ cor: FIXA(), rgb: hexToRgb(e.target.value) }) }))));
    }
    function painelAjustes() {
      const box = h('div', { class: 'v1-luz' }), o = d.opcoes, chave = (rotulo, campo) => toggle({ label: rotulo, value: o[campo], onChange: (v) => mudar(`${campo} ${v}`, async () => { d.opcoes = await t.mudarOpcoes({ [campo]: v }); painel(); }) });
      const min = (rotulo, i) => stepper({ label: rotulo, min: 0, max: 120, step: 1, value: Math.round(d.repouso[i] / 60), unit: 'min', onChange: (v) => { const l = d.repouso.slice(); l[i] = v * 60; mudar(`repouso ${l}`, async () => { d.repouso = await t.mudarRepouso(l); painel(); }); } });
      if (g2 && POLLING[d.polling]) box.append(h('label', {}, 'Taxa de polling ', h('select', { onChange: (e) => { const n = +e.target.value; mudar(`polling ${POLLING[n]}`, async () => { d.polling = await t.mudarPolling(n); painel(); }); } }, POLLING.map((x, i) => (ficha?.hz && !ficha.hz.includes(x) && i !== d.polling ? null : h('option', { value: i, selected: i === d.polling }, x >= 1000 ? `${x / 1000} kHz` : `${x} Hz`))))),
        h('p', { class: 'muted small' }, 'O teclado só alcança as taxas que o modelo dele suporta.'));
      if (d.debounce >= 1 && d.debounce <= 10) box.append(stepper({ label: 'Debounce', min: 1, max: 10, step: 1, value: d.debounce, unit: 'ms', onChange: (v) => mudar(`debounce ${v}`, async () => { d.debounce = await t.mudarDebounce(v); painel(); }) }));
      if (o) box.append(...(!g2 || d.recursos?.winLock ? [chave('Travar a tecla Windows', 'winLock')] : []), ...(d.recursos?.altTab ? [chave('Bloquear Alt+Tab', 'altTab')] : []), ...(d.recursos?.altF4 ? [chave('Bloquear Alt+F4', 'altF4')] : []), chave('Trocar WASD com as setas', 'wasd'));
      if (o && !g2) box.append(toggle({ label: 'Economia de energia (apaga as luzes)', value: !!o.energia, onChange: (v) => mudar(`economia ${v}`, async () => { d.opcoes = await t.mudarEconomia(v); painel(); }) }));
      if (d.auto != null) box.append(toggle({ label: 'Reconhecer Windows ou Mac sozinho', value: d.auto, onChange: (v) => mudar(`sistema automático ${v}`, async () => { d.auto = await t.mudarAutoSistema(v); painel(); }) }));
      if (d.repouso) box.append(h('h3', {}, 'Repouso sem fio'), h('p', { class: 'muted small' }, 'Só vale para teclados sem fio. Zero desliga o repouso.'), min('Bluetooth: apagar a luz', 0), min('2.4G: apagar a luz', 1), min('Bluetooth: sono profundo', 2), min('2.4G: sono profundo', 3));
      box.append(toggle({ label: 'Mostrar lugares vazios no desenho', value: todos, onChange: (v) => { todos = v; sel = []; desenhar(); } }));
      conteudo.append(box);
    }

    app.replaceChildren(h('div', { class: 'connect v1 v3' }, topo(), h('h2', { class: 'v1-nome' }, titulo, marca ? h('span', { class: 'muted' }, ` · ${marca}`) : null),
      h('p', { class: 'warn' }, t.sub ? 'Suporte em teste: ainda não confirmado num teclado de verdade desta família. Exporte o perfil antes de mudar. Se algo sair errado, copie o log e envie.' : 'O modelo respondeu, mas não reconhecemos o tipo dele, então paramos por aqui. Copie o log e envie para vermos.'),
      t.info.sensorSemLeitura ? h('p', { class: 'muted small' }, 'Este modelo tem sensores magnéticos, mas o firmware dele não deixa ler o acionamento; por isso, as telas de curso não aparecem.') : null,
      h('div', { class: 'v1-dados' }, dado('Modelo nº', String(t.info.id)), dado('Tipo', t.sub ?? 'Não reconhecido'), dado('Firmware', t.info.versao),
        d.perfil == null ? null : h('div', {}, h('span', { class: 'muted small' }, 'Perfil'), h('div', { class: 'row tight' }, opcoes(Array.from({ length: Math.max(ficha?.p ?? 4, d.perfil + 1) }, (_, i) => String(i + 1)), d.perfil, (i) => mudar(`perfil ${i + 1}`, () => t.trocarPerfil(i), { reler: true }))))),
      modelo ? null : h('p', { class: 'muted small' }, 'Este número não está na nossa lista de teclados.'),
      ...(kb ? [h('div', { class: 'row' }, bts), kb.el, desenho ? null : h('p', { class: 'muted small' }, fileiras ? 'O desenho é aproximado: este teclado não informa a posição nem a largura das teclas.' : 'Ainda não temos o desenho deste modelo: as teclas aparecem na ordem em que o teclado as guarda.'),
        h('div', { class: 'panel v1-painel' }, linhaG, linhaS, conteudo)] : t.sub ? [h('p', { class: 'warn' }, 'O teclado não informou as teclas. Copie o log e envie para vermos.')] : []),
      h('div', { class: 'row' }, h('button', { onClick: () => navigator.clipboard?.writeText(document.getElementById('log').textContent) }, 'Copiar log'),
        t.sub && h('button', { class: 'ghost', onClick: () => !t.calibrando && confirm('Restaurar TUDO para o padrão de fábrica (layout, luz, performance, macros)?') && mudar('padrão de fábrica', async () => { await t.padraoFabrica(); await t.voltar(hid); conhecidas = new Set(); }, { reler: true }) }, 'Restaurar padrão de fábrica'),
        h('button', { class: 'ghost', onClick: async () => { if (t.calibrando) return alert('Termine a calibração antes de sair desta aba.'); await parar(); sair(); } }, 'Desconectar')), rodape()));
    if (kb) painel();
  }
  await carregar();
}
