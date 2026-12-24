// Tela dos teclados da família antiga (v1). As teclas avançadas e os macros ficam em v1avancadas.js; exportar e importar, em v1arquivo.js. Firmware fica de fora: o arquivo desta família não diz de que placa é.
import { h, dicaSerie, log, stepper, slider, toggle, rgbToHex, hexToRgb } from './ui.js';
import { painelAvancadas, painelMacro } from './v1avancadas.js';
import { exportarV1, importarV1 } from './v1arquivo.js';
import { graficoCurso } from './graficocurso.js';
import { regua } from './regua.js';
import { ajustaJanela, mudarAjuste } from './escala.js';
import { fullKeyboard } from './keypicker.js';
import { store, COLS, ROWS } from './store.js';
import { createKeyboard, keyName, MODS } from './keyboard.js';
import { AJUSTES, UMA_VEZ, botaoChaveV1, corDaLuz, ligadaV1, naLuz, notaChaveV1, painelLuzV1, painelMouseV1 } from './v1paws.js';
import { mostraFirmwareV1, painelFirmwareV1 } from './v1firmware.js';
import { CAMPO, MODO, AV, POR_TECLA, combineV1, ehCombineV1 } from './v1.js';

// a v1 informa linha e coluna, mas não a largura: desenho pelo padrão ANSI, a partir do código da tecla (número = código em RATIO)
const LARGURA = { 42: 5, 43: 3, 49: 3, 57: 4, 40: 6, 225: 6, 229: 8, 44: 9, 224: 2, 226: 2, 227: 2, 228: 2, 230: 2, 231: 2, 101: 2, 1: 2 };
const UNIDADES = { 1: 1, 2: 1.25, 3: 1.5, 4: 1.75, 5: 2, 6: 2.25, 8: 2.75, 9: 6.25 };
const NOMES = { 1: '△', 61441: 'Fn1', 61442: 'Fn2', 61443: 'Fn3', 61457: 'Fn1 uma vez', 61458: 'Fn2 uma vez', 61459: 'Fn3 uma vez', 61697: 'Win', 61698: 'Mac', 61704: 'Perfil 1', 61705: 'Perfil 2', 61706: 'Perfil 3', 61708: 'Perfil 4', 62217: 'Trava Win', 62224: 'Luz modo+', 62225: 'Luz sentido', 62255: 'Luz modo-', 62226: 'Luz +', 62227: 'Luz -', 61696: 'Restaurar', 61699: 'Calibrar', 4483: 'Player', 4490: 'E-mail', 4498: 'Calculadora', 4500: 'Arquivos', 4641: 'Buscar', 4643: 'Navegador', 29441: 'Clique esq.', 29442: 'Clique dir.', 29443: 'Clique do meio', 29444: 'Mouse ←', 29445: 'Mouse →', 29446: 'Mouse ↑', 29447: 'Mouse ↓', 29448: 'Roda +', 29449: 'Roda -', 62228: 'Luz veloc.+', 62229: 'Luz veloc.-', 62231: 'Luz', 4277: 'Próxima', 4278: 'Anterior', 4279: 'Stop', 4301: 'Play', 4322: 'Mudo', 4329: 'Vol+', 4330: 'Vol-' };
// só códigos da documentação da v1; os de mídia, luz e sistema também estão no mapa de fábrica do WIN 60 HE MAX. "Restaurar" fica de fora de propósito
export const LISTAS = [['Básico'], ['Fn e perfis', [0, 1, 61441, 61442, 61443, 61704, 61705, 61706, 61708, 61697, 61698, 62217]], ['Mídia', [4301, 4277, 4278, 4279, 4322, 4329, 4330, 4483, 4490, 4498, 4500, 4641, 4643]], ['Iluminação', [62231, 62224, 62255, 62225, 62226, 62227, 62228, 62229]], ['Mouse', [29441, 29442, 29443, 29444, 29445, 29446, 29447, 29448, 29449]], ['Combine']];
const AVANCADAS = Object.fromEntries(Object.entries(AV).map(([n, v]) => [v, n === 'MACRO' ? 'Macro' : n]));
const POLLING = ['8 kHz', '4 kHz', '2 kHz', '1 kHz', '500 Hz', '250 Hz', '125 Hz'];
export const nome = (c) => (c == null ? '?' : ehCombineV1(c) ? [...MODS.filter(([b]) => (c >> 8) & b).map(([, n]) => n), c & 255 ? keyName(c & 255) : ''].filter(Boolean).join('+') : NOMES[c] ?? (c === 0 ? '' : c < 256 ? keyName(c) : `0x${c.toString(16)}`));

function formato(posicoes) {
  const estilos = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({ row: 0, col: 0, ratio: 0 })));
  const x = {};
  for (const p of [...posicoes].sort((a, b) => a.linha - b.linha || a.coluna - b.coluna)) {
    const ratio = LARGURA[p.tecla] ?? 1;
    if (!estilos[p.linha]) continue;
    estilos[p.linha][p.coluna] = { row: p.linha, col: x[p.linha] ?? 0, ratio };
    x[p.linha] = (x[p.linha] ?? 0) + UNIDADES[ratio];
  }
  return estilos;
}

export async function lerTudo(t, passo = () => {}) {
  const le = async (rotulo, f) => { try { const v = await f(); log(`v1 ${rotulo}:`, v?.cru ? { ...v, cru: undefined } : v); return v; } catch (e) { d.incompleto = true; log(`✗ v1 ${rotulo}: ${e?.message || e}`); return null; } };
  const d = { info: t.info, incompleto: false }; // incompleto: alguma leitura ficou sem resposta
  t.semLinhas = false;
  for (const q of ['nome', 'protocolo', 'perfil', 'sistema', 'polling', 'precisao', 'cursoGeral', 'luz']) d[q] = await le(q, () => t[q]());
  passo('Lendo as teclas…');
  d.posicoes = (await le('posicoes', () => t.posicoes())) ?? [];
  const teclas = [...new Set(d.posicoes.map((p) => p.tecla))];
  t.lugares = d.posicoes; if (t.semLinhas) { d.incompleto = true; log('✗ v1 posicoes: faltou uma parte das fileiras'); }
  const campo = (rotulo, n) => le(rotulo, async () => { const m = await t.campo(teclas, n); if (m.size < teclas.length) { d.incompleto = true; log(`✗ v1 ${rotulo}: ${teclas.length - m.size} de ${teclas.length} teclas sem resposta`); } return Object.fromEntries(m); });
  d.camadas = [];
  for (let c = 0; c < 4; c++) d.camadas.push((await campo(`camada ${c}`, c)) ?? {});
  passo('Lendo o acionamento…');
  for (const [k, n] of Object.entries(CAMPO)) d[k] = (await campo(k, n)) ?? {};
  d.cores = (await le('cores', async () => Object.fromEntries(await t.cores(teclas)))) ?? {};
  if (await le('firmware modificado', () => t.verPaws())) { d.paws = {}; for (const i of AJUSTES) d.paws[i] = (await le(`ajuste ${i}`, () => t.ajuste(i))) ?? [0, 0, 0, 0]; }
  log('v1 pacotes:', t.trafego.map((par) => par.map((b) => [...b.slice(0, 4 + b[1])].map((n) => n.toString(16).padStart(2, '0')).join('')).join('>')).join(' '));
  return d;
}

const mm = (v) => (v == null || v === 65535 ? '?' : `${v / 1000}`);
export async function mostrarV1(app, t, { nomeUsb, topo, rodape, sair, hid }) {
  let camada = 0, aba = 'teclas', lista = 0, sel = [], ocupado = false, d;
  let mods = 1, combo = 0, pincel = '#ff0000', vivo = null, luzTecla = false; // Combine, cor por tecla e leitura contínua
  const aviso = h('p', { class: 'muted' }, 'Lendo o teclado…');

  async function carregar() {
    sel = []; await pararVivo();
    app.replaceChildren(h('div', { class: 'connect' }, topo(), aviso, rodape()));
    d = await lerTudo(t, (s) => { aviso.textContent = s; });
    desenhar();
  }
  // uma gravação por vez; falhou, relê tudo para a tela mostrar o que ficou no teclado
  async function mudar(rotulo, f, { reler = false } = {}) {
    if (ocupado) return;
    await pararVivo();
    ocupado = true; app.firstChild.inert = true;
    let falhou = false;
    try { log(`v1 → ${rotulo}`); await f(); log(`v1 ← ${rotulo}: ok`); } catch (e) { falhou = true; log(`✗ v1 ${rotulo}: ${e?.message || e}`); }
    ocupado = false; if (app.firstChild) app.firstChild.inert = false;
    if (falhou) alert('O teclado não confirmou a mudança. Copie o log e envie para vermos.');
    if (falhou || reler) await carregar();
  }

  async function pararVivo() { const v = vivo; if (!v) return; v.on = false; await v.fim; }
  // lê o curso de todas as teclas sem pausa, até sair da aba; `ao` recebe [[tecla, mm, apertada]]
  function comecarVivo(ao, aoFim) {
    const v = vivo = { on: true };
    v.fim = (async () => {
      try {
        while (v.on && app.querySelector('.v1')) {
          const c = await t.cursos(), e = await t.estados();
          if (v.on) ao(d.posicoes.map((p) => [p, c[p.linha][p.coluna] / 1000, !!e[p.linha][p.coluna]]));
          await new Promise((ok) => requestAnimationFrame(ok));
        }
      } catch (x) { log(`✗ v1 leitura ao vivo: ${x?.message || x}`); }
      try { await aoFim?.(); } catch (x) { log(`✗ v1 leitura ao vivo: ${x?.message || x}`); }
      if (vivo === v) vivo = null;
    })();
  }

  function desenhar() {
    const modoDe = (c) => (d.modo[c] ?? 0) >> 4 & 15, avancada = (c) => AVANCADAS[(d.modo[c] ?? 0) & 15];
    const de = new Map(d.posicoes.map((p) => [`${p.linha}-${p.coluna}`, p.tecla])), tecla = (k) => de.get(`${k.row}-${k.col}`);
    const curso = (c) => (modoDe(c) === MODO.geral && d.cursoGeral ? d.cursoGeral.curso * 1000 : d.curso[c]);
    const conteudo = h('div', { class: 'content' }), paws = ligadaV1(t) && !!d.paws, naLuzTecla = () => aba === 'luz' && paws && luzTecla;
    const opcoes = (itens, atual, f) => itens.map((n, i) => h('button', { class: 'ghost' + (i === atual ? ' on' : ''), onClick: () => i !== atual && f(i) }, n));
    let kb = null; const fundo = new Map(), agora = new Map(); // calibração: o ponto mais fundo de cada tecla; Travel Test: [mm, apertada]
    if (d.posicoes.length) {
      store.styles = formato(d.posicoes);
      kb = createKeyboard({
        selectable: true,
        label: (k) => nome(d.camadas[camada][tecla(k)]),
        badge: (k) => (camada ? '' : avancada(tecla(k)) ?? ''),
        cantos: (k) => { const c = tecla(k); return camada || !['curso'].includes(aba) ? null : modoDe(c) === MODO.rt ? [mm(d.curso[c]), mm(d.pressionar[c]), mm(d.soltar[c])] : [mm(curso(c))]; },
        color: (k) => {
          const c = tecla(k), a = agora.get(c);
          if (aba === 'travel') return a?.[0] > 0.05 ? (a[1] ? '#1f5cff' : '#6f97ff') : null;
          if (naLuzTecla()) return naLuz(d, c) ? corDaLuz(d) : null;
          return aba === 'luz' && d.luz?.modo === POR_TECLA && d.cores[c] ? rgbToHex(d.cores[c]) : null;
        },
        info: (k) => (aba === 'calibracao' && vivo ? { topo: fundo.get(tecla(k)) ? 'Apertada' : '', pe: fundo.get(tecla(k))?.toFixed(2) ?? '', classe: fundo.get(tecla(k)) ? 'cal-sim' : 'cal-nao' } : null),
        onSelect: (l) => {
          if (['calibracao', 'travel', 'config'].includes(aba) || (aba === 'luz' && !naLuzTecla() && d.luz?.modo !== POR_TECLA)) return l.length && kb.select(() => false);
          const nova = l.find((k) => !sel.includes(tecla(k))); // em Teclas, uma por vez: a troca não pode ir para duas sem querer
          if (['teclas', 'macros'].includes(aba) && l.length > 1) { sel = []; return kb.select((k) => k === (nova ?? l[0])); }
          if (aba === 'avancadas' && l.length > 2) { const velhas = l.filter((k) => k !== nova); return kb.select((k) => k === nova || k === velhas.at(-1)); }
          const antes = sel.filter((x) => l.some((k) => tecla(k) === x)); // na ordem em que foram escolhidas
          sel = [...antes, ...l.map(tecla).filter((x) => !antes.includes(x))]; painel();
        },
      });
    }
    const bts = ['Camada principal', 'Camada Fn1', 'Camada Fn2', 'Camada Fn3'].map((n, i) => h('button', { class: 'ghost' + (i === camada ? ' on' : ''), onClick: () => { camada = i; bts.forEach((b, j) => b.classList.toggle('on', i === j)); kb?.refresh(); } }, n));
    const abas = [['teclas', 'Teclas'], ['curso', 'Performance'], ['calibracao', 'Calibration'], ['travel', 'Travel Test'], ['avancadas', 'Teclas avançadas'], ['macros', 'Macros'], ['luz', 'Iluminação'], ['config', 'Configurações']].map(([id, n]) => h('button', { class: 'ghost' + (id === aba ? ' on' : ''), onClick: async () => { await pararVivo(); agora.clear(); fundo.clear(); aba = id; kb?.select(() => false); abas.forEach((b) => b.classList.toggle('on', b.dataset.id === id)); kb?.refresh(); painel(); }, 'data-id': id }, n));

    const atribuir = (code) => {
      if (!sel.length) return log('Selecione primeiro uma tecla no teclado de cima.');
      const c = camada, alvo = [...sel];
      return mudar(`camada ${c}, teclas ${alvo.join(' ')} = ${code}`, async () => { for (const x of alvo) d.camadas[c][x] = await t.gravar(x, c, code); kb.refresh(); });
    };
    // valores em mm; o modo muda só os 4 bits dele, a função avançada da tecla fica
    const ajustar = (modo, campos = {}) => {
      const alvo = [...sel];
      return mudar(`acionamento de ${alvo.join(' ')}: modo ${modo} ${JSON.stringify(campos)}`, async () => {
        for (const c of alvo) {
          if (d.modo[c] == null) throw new Error('o teclado não informou o modo desta tecla'); // gravar sem saber apagaria a função avançada dela
          for (const [k, v] of Object.entries(campos)) d[k][c] = await t.gravar(c, CAMPO[k], Math.round(v * 1000));
          const m = modo << 4 | (d.modo[c] & 15);
          if (d.modo[c] !== m) d.modo[c] = await t.gravar(c, CAMPO.modo, m);
        }
        kb.refresh(); painel();
      });
    };
    function painel() {
      conteudo.replaceChildren();
      if (aba === 'luz' && paws) conteudo.append(h('div', { class: 'row tight v1-listas' }, opcoes(['Luz do teclado', 'Luz da tecla e Caps'], luzTecla ? 1 : 0, (i) => { luzTecla = !!i; kb.select(() => false); kb.refresh(); painel(); })));
      if (naLuzTecla()) return conteudo.append(painelLuzV1({ t, d, sel, mudar, limpar: () => kb.select(() => false), redesenhar: () => { kb.refresh(); painel(); } }));
      if (aba === 'luz') return painelLuz();
      if (aba === 'config') return conteudo.append(toggle({ label: 'Ajustar o tamanho do app à janela', value: ajustaJanela(), onChange: mudarAjuste }));
      if (aba === 'calibracao') return painelCalibracao();
      if (aba === 'travel') return painelTravel();
      if (aba === 'avancadas') return conteudo.append(painelAvancadas({ t, d, sel, mudar, limpar: () => kb.select(() => false), escolher: (l) => kb.select((k) => l.includes(tecla(k))), redesenhar: () => { kb.refresh(); painel(); } }));
      if (aba === 'macros') return conteudo.append(painelMacro({ t, d, tecla: sel[0], mudar, redesenhar: () => { kb.refresh(); painel(); } }));
      const mouse = () => paws && aba === 'teclas' && LISTAS[lista][0] === 'Mouse' && conteudo.append(painelMouseV1({ t, d, mudar, redesenhar: painel }));
      if (!sel.length) { conteudo.append(h('p', { class: 'muted center' }, 'Selecione teclas no teclado acima (clique ou arraste).')); return mouse(); }
      if (aba === 'teclas') {
        const [aqui, l] = LISTAS[lista], L = paws && aqui === 'Fn e perfis' ? l.flatMap((c) => (c === 61443 ? [c, ...UMA_VEZ] : [c])) : l;
        conteudo.append(h('div', { class: 'row tight v1-listas' }, opcoes(LISTAS.map(([n]) => n), lista, (i) => { lista = i; painel(); })),
          ...(LISTAS[lista][0] === 'Combine' ? [h('div', { class: 'row tight combine' }, MODS.map(([bit, n]) => h('button', { class: 'ghost' + (mods & bit ? ' on' : ''), onClick: () => { mods ^= bit; painel(); } }, n)), h('span', { class: 'muted' }, '+'), h('span', { class: 'macro-tag' }, combo ? keyName(combo) : 'Escolha a tecla abaixo'),
            h('button', { disabled: !mods || !combo, onClick: () => atribuir(combineV1(mods, combo)) }, 'Aplicar na tecla')), fullKeyboard((c) => { if (c >= 224) mods ^= 1 << ((c - 224) % 4); else combo = c; painel(); }, 42)]
            : [L ? h('div', { class: 'keygrid' }, L.map((c) => h('button', { class: 'keybtn', 'data-code': c, onClick: () => atribuir(c) }, nome(c) || 'Nenhuma'))) : fullKeyboard(atribuir, 42)]));
        return mouse();
      }
      const c = sel.at(-1), rt = modoDe(c) === MODO.rt, { passo = 0.01, min = 0.1, max = 3.5 } = d.precisao ?? {};
      const barra = (label, k, modo) => stepper({ label, min: k.startsWith('morta') ? 0 : k === 'curso' ? min : passo, max: k.startsWith('morta') ? 1 : max, step: passo, value: (k === 'curso' ? curso(c) : d[k][c] ?? 0) / 1000, unit: 'mm', vertical: true, onChange: (v) => ajustar(modo, { [k]: v }) });
      if (camada) conteudo.append(h('p', { class: 'muted center' }, 'O acionamento vale para a tecla em todas as camadas.'));
      conteudo.append(
        h('div', { class: 'row v1-listas' }, opcoes(['Curso geral', 'Curso próprio', 'Rapid Trigger (RT)'], modoDe(c), (m) => ajustar(m))),
        modoDe(c) === MODO.geral ? h('div', { class: 'row-center' }, h('div', { class: 'center' }, h('p', { class: 'muted' }, 'O curso geral vale para todas as teclas que não têm curso próprio nem Rapid Trigger.'),
          d.cursoGeral && stepper({ label: 'Curso geral', min, max, step: passo, value: d.cursoGeral.curso, unit: 'mm', vertical: true, onChange: (v) => mudar(`curso geral ${v}`, async () => { d.cursoGeral = await t.mudarCursoGeral(v); kb.refresh(); }) })))
          : h('div', { class: 'row-center' }, barra(rt ? 'Primeiro acionamento' : 'Curso de acionamento', 'curso', modoDe(c)),
            ...(rt ? [barra('Sensibilidade ao pressionar', 'pressionar', MODO.rt), barra('Sensibilidade ao soltar', 'soltar', MODO.rt)] : []),
            barra('Zona morta ao pressionar', 'mortaPressionar', modoDe(c)), barra('Zona morta ao soltar', 'mortaSoltar', modoDe(c))));
    }
    function painelLuz() {
      if (!d.luz) return conteudo.append(h('p', { class: 'muted center' }, 'O teclado não informou a luz.'));
      const luz = (o) => mudar(`luz ${JSON.stringify(o)}`, async () => { d.luz = await t.mudarLuz(o); if (sel.length) kb.select(() => false); kb.refresh(); painel(); });
      const modo = (m, n) => h('button', { class: 'keybtn' + (d.luz.modo === m ? ' on' : ''), onClick: () => luz({ modo: m }) }, n);
      const cor = (valor, ao) => h('input', { type: 'color', value: valor, onChange: (e) => ao(e.target.value) });
      const pintar = (l) => mudar(`pintar ${l.join(' ')} ${pincel}`, async () => { for (const [k, v] of await t.pintar(l, hexToRgb(pincel))) d.cores[k] = v; kb.refresh(); painel(); });
      conteudo.append(h('div', { class: 'v1-luz' }, toggle({ label: 'Luz ligada', value: d.luz.ligada, onChange: (v) => luz({ ligada: v }) }),
        // na 1.1.1 do WIN 60 HE MAX o brilho vai de 0 a 4 e a velocidade de 0 a 5; o manual do SDK cita brilho 80, então outro modelo pode usar 0 a 100
        slider({ label: 'Brilho', max: d.luz.brilho <= 4 ? 4 : 100, value: d.luz.brilho, onChange: (v) => luz({ brilho: v }) }),
        slider({ label: 'Velocidade', max: Math.max(5, d.luz.velocidade), value: d.luz.velocidade, onChange: (v) => luz({ velocidade: v }) }),
        h('div', { class: 'keygrid' }, modo(0, 'Cor fixa'), modo(POR_TECLA, 'Cor por tecla'), Array.from({ length: 20 }, (_, i) => modo(i + 1, `L${i + 1}`))),
        d.luz.modo === POR_TECLA ? h('div', { class: 'row' }, h('span', {}, 'Selecione teclas no teclado acima e escolha a cor.'), cor(pincel, (v) => { pincel = v; }),
          h('button', { onClick: () => (sel.length ? pintar([...sel]) : log('Selecione uma ou mais teclas.')) }, 'Pintar as teclas selecionadas'), h('button', { class: 'ghost', onClick: () => pintar([...new Set(d.posicoes.map((p) => p.tecla))]) }, 'Pintar todas'))
          : h('div', {}, h('p', { class: 'muted small' }, 'As sete cores guardadas no teclado. No modo Cor fixa, vale a marcada.'), h('div', { class: 'row v1-cores' }, d.luz.cores.map((c, i) => h('label', { class: 'v1-cor' + (d.luz.fixa === i ? ' on' : '') },
            cor(rgbToHex(c), (v) => luz({ cores: d.luz.cores.map((x, k) => (k === i ? hexToRgb(v) : x)) })), h('button', { class: 'ghost small-btn', onClick: () => luz({ fixa: i }) }, 'Usar')))))));
    }
    // o teclado calibra as teclas apertadas até o fundo entre iniciar e encerrar; ele não diz quais já terminaram, então a tela mostra o que foi apertado
    function painelCalibracao() {
      const g = graficoCurso(), n = h('b', {}, '0');
      const bt = h('button', { class: 'cal-btn' + (vivo ? ' danger' : ''), onClick: async () => {
        if (vivo) { bt.disabled = true; await pararVivo(); log(`v1 calibração encerrada: ${fundo.size} tecla(s) apertada(s).`); fundo.clear(); kb.refresh(); return painel(); }
        try { await t.iniciarCalibracao(); } catch (e) { return log(`✗ v1 calibração: ${e?.message || e}`); }
        comecarVivo((l) => {
          for (const [p, mm] of l) if (mm > 1 && mm > (fundo.get(p.tecla) ?? 0)) fundo.set(p.tecla, mm);
          g.ponto(Math.max(0, ...l.map((x) => x[1]))); n.textContent = fundo.size; kb.refresh();
        }, () => t.encerrarCalibracao());
        bt.textContent = 'Parar calibração'; bt.classList.add('danger'); kb.refresh();
      } }, 'Iniciar calibração');
      conteudo.append(h('div', { class: 'live-box' }, h('h3', {}, 'Calibração do teclado'), bt, h('p', { class: 'small' }, 'Inicie sem nenhuma tecla apertada. Depois aperte cada tecla até o fundo e solte, e pare a calibração no fim.'), h('p', { class: 'muted small' }, 'Teclas apertadas: ', n), g.el));
    }
    function painelTravel() {
      const r = regua(); let atual = null;
      conteudo.append(h('div', { class: 'live-box' }, h('p', { class: 'muted small' }, 'Aperte uma tecla para ver o curso dela.')), r.el);
      r.mostrar(0, false);
      comecarVivo((l) => {
        for (const [p, mm, on] of l) { if (mm > 0.05 && !(agora.get(p.tecla)?.[0] > 0.05)) atual = p.tecla; agora.set(p.tecla, [mm, on]); }
        const a = agora.get(atual); r.mostrar(a?.[0] ?? 0, !!a?.[1]); kb.refresh();
      });
    }

    const dado = (n, v) => h('div', {}, h('span', { class: 'muted small' }, n), h('b', {}, v ?? '—'));
    app.replaceChildren(h('div', { class: 'connect v1' }, topo(), !t.info.gravando && kb && botaoChaveV1(t, desenhar), notaChaveV1(t), h('h2', { class: 'v1-nome' }, h('span', { title: dicaSerie(t.info.serie) }, d.nome || nomeUsb)),
      t.info.gravando ? h('p', { class: 'warn' }, mostraFirmwareV1(t) ? 'Este teclado está no modo de gravação de firmware e não digita até receber um inteiro. Escolha o arquivo abaixo.' : 'Este teclado está no modo de gravação de firmware. Use o atualizador do fabricante.')
        : h('p', { class: 'warn' }, 'Suporte em teste: ainda não confirmado num teclado de verdade desta família. Se algo sair errado, use Restaurar padrão de fábrica, copie o log e envie.'),
      d.incompleto && kb && h('p', { class: 'warn' }, 'O teclado não respondeu a uma parte das perguntas, então alguns valores podem faltar, também no arquivo exportado. Copie o log e envie para vermos.'),
      h('div', { class: 'v1-dados' }, dado('Firmware', t.info.versao), h('div', {}, h('span', { class: 'muted small' }, 'Taxa de polling'), d.polling ? h('select', { onChange: (e) => { const i = +e.target.value; if (!confirm('Trocar a taxa de polling reinicia o teclado. Ele volta sozinho em alguns segundos. Continuar?')) return desenhar(); mudar(`polling ${POLLING[i]}`, async () => { await t.trocarPolling(i); await t.voltar(hid); }, { reler: true }); } }, POLLING.map((n, i) => h('option', { value: i, selected: n === d.polling }, n))) : h('b', {}, '—')), dado('Curso geral', d.cursoGeral && `${d.cursoGeral.curso} mm`),
        h('div', {}, h('span', { class: 'muted small' }, 'Perfil'), h('div', { class: 'row tight' }, opcoes(['1', '2', '3', '4'], d.perfil, (i) => mudar(`perfil ${i + 1}`, () => t.trocarPerfil(i), { reler: true })))),
        d.sistema && h('div', {}, h('span', { class: 'muted small' }, 'Sistema'), h('div', { class: 'row tight' }, opcoes(['WIN', 'MAC'], d.sistema === 'Mac' ? 1 : 0, (i) => mudar(`sistema ${i ? 'Mac' : 'Windows'}`, () => t.trocarSistema(!!i), { reler: true }))))),
      ...(kb ? [h('div', { class: 'row' }, bts), kb.el, h('p', { class: 'muted small' }, 'O tamanho das teclas no desenho é aproximado: este teclado não informa a largura delas.'),
        !t.info.gravando && h('div', { class: 'panel v1-painel' }, h('div', { class: 'row' }, abas), conteudo)] : [!(t.info.gravando && mostraFirmwareV1(t)) && h('p', { class: 'warn' }, 'O teclado não informou as teclas. Copie o log e envie para vermos.')]),
      mostraFirmwareV1(t) && painelFirmwareV1(t, { antes: pararVivo }),
      h('div', { class: 'row' }, h('button', { onClick: () => navigator.clipboard?.writeText(document.getElementById('log').textContent) }, 'Copiar log'),
        !t.info.gravando && kb && h('button', { class: 'ghost', onClick: () => exportarV1(t, d) }, 'Exportar'),
        !t.info.gravando && kb && h('button', { class: 'ghost', onClick: async () => { const a = await importarV1(t, d); if (a) mudar('importar perfil', () => a.aplicar((s) => log('v1 importar:', s)), { reler: true }); } }, 'Importar'),
        !t.info.gravando && h('button', { class: 'ghost', onClick: () => confirm('Restaurar TUDO para o padrão de fábrica (layout, luz, performance, macros)?') && mudar('padrão de fábrica', async () => { await t.padraoFabrica(); await t.voltar(hid); }, { reler: true }) }, 'Restaurar padrão de fábrica'),
        h('button', { class: 'ghost', onClick: async () => { await pararVivo(); sair(); } }, 'Desconectar')), rodape()));
    painel();
  }
  await carregar();
}
