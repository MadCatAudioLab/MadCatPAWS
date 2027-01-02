// Terceira família: teclas avançadas dos magnéticos (SOCD, DKS, MT, TGL) e macros. Só monta a tela; os comandos estão em v3.js.
// As funções avançadas usam os mapas 1 a 3 do perfil: MT = mapa 0 ao segurar, mapa 1 no toque; DKS = uma tecla por mapa.
import { h, log, stepper, toggle } from './ui.js';
import { keyName } from './keyboard.js';
import { codeToHid } from './hidcodes.js';
import { COL, RT, TIPO, MACROS, montarMacro, hexa } from './v3.js';
import { nomeV3, escolherFuncao, NADA, MODOS_MACRO } from './v3funcoes.js';
import { temSocd, temTapHold, lerPar, regPar, lerTH, regTH, gravarOps, VAZIO, SEGURAR, ESPERA } from './v3opcoes.js';

export const TIPOS = [
  ['SOCD', 'Duas teclas opostas (ex.: A e D): define qual delas vale quando as duas estão pressionadas.'],
  ['DKS', 'Até 4 teclas, cada uma ligada em pontos diferentes da descida e da subida.'],
  ['MT', 'Um toque envia uma função e segurar envia outra.'],
  ['TGL', 'Um toque mantém a tecla pressionada; outro toque solta.'],
];
const FASES = ['Descendo, ponto 1', 'Descendo, ponto 2', 'Subindo, ponto 2', 'Subindo, ponto 1'];
const CELULA = [['·', 'Nada neste ponto'], ['Toque', 'Aperta e solta'], ['Segura', 'Aperta e solta no ponto seguinte'], ['Mantém', 'Aperta e continua se o ponto seguinte também for Mantém']];
const nomeTipo = (m) => ({ [TIPO.DKS]: 'DKS', [TIPO.MT]: 'MT', [TIPO.TGL]: 'TGL', [TIPO.TGL_REPETE]: 'TGL', [TIPO.SOCD]: 'SOCD', [TIPO.SOCD_NEUTRO]: 'SOCD', [TIPO.SOCD_VENCE]: 'SOCD', [TIPO.SOCD_PERDE]: 'SOCD' })[m & 15];
const MODOS_SOCD = [['A última pressionada vence', 7, 7], ['Nenhuma das duas é enviada', 8, 8], ['A primeira tecla tem prioridade', 9, 10], ['A segunda tecla tem prioridade', 10, 9]];
const MAIS_FUNDA = 4, SOCD_PATCH = [...MODOS_SOCD.map(([n]) => n), 'RS: vale a que estiver mais funda']; // com o firmware MadCatPAWS v2
export const tipoV3 = (d, k) => (d.col ? nomeTipo(d.col[COL.modo][k] ?? 0) : undefined);
export const celulas = (b) => [0, 1, 2, 3].map((i) => (b >> (2 * i)) & 3), juntar = (l) => l.reduce((s, x, i) => s | (x << (2 * i)), 0);
let tipo = '', form = null, dono = '';

// tira a função da tecla e, no SOCD, da parceira. No MT, a tecla volta a ser a do toque
export async function tirarV3(t, d, k) {
  const n = tipoV3(d, k), l = [k], par = d.col[COL.par][k];
  if (n === 'SOCD' && par < 126 && tipoV3(d, par) === 'SOCD') l.push(par);
  if (d.ops && (n === 'SOCD' || n === 'MT')) await gravarOps(t, d, [[n === 'SOCD' ? Math.min(...l) : k, VAZIO]]);
  await t.gravarColunas(l.flatMap((x) => [...(n === 'SOCD' ? [[COL.par, x, 255]] : []), [COL.modo, x, d.col[COL.modo][x] & RT]]));
  for (const x of l) { d.col[COL.modo][x] &= RT; if (n === 'SOCD') d.col[COL.par][x] = 255; }
  if (n === 'MT') d.base[k] = await t.gravarTecla(d.perfil, k, d.sub[1][k]);
}
export async function porV3(t, d, l, n, f) {
  const [k, b] = l, modo = (x) => d.col[COL.modo][x] & RT, por = async (sub, v) => { const m = sub ? d.sub[sub] : d.base; if (m[k].some((x, i) => x !== v[i])) m[k] = await t.gravarTecla(d.perfil, k, v, { sub }); };
  let g;
  if (n === 'SOCD' && !temSocd(t, d)) g = [[COL.par, k, b], [COL.par, b, k], [COL.modo, k, modo(k) | (f.fundo ? 64 : 0) | MODOS_SOCD[f.modo][1]], [COL.modo, b, modo(b) | (f.fundo ? 64 : 0) | MODOS_SOCD[f.modo][2]]];
  if (n === 'SOCD' && temSocd(t, d)) { g = [[COL.par, k, b], [COL.par, b, k], [COL.modo, k, modo(k) | TIPO.SOCD], [COL.modo, b, modo(b) | TIPO.SOCD]]; await gravarOps(t, d, [regPar(t, k, b, f)]); }
  if (n === 'MT' && temTapHold(t, d)) { if (f.duplo.some(Boolean)) await por(2, f.duplo); await gravarOps(t, d, [regTH(k, f)]); }
  if (n === 'MT') { await por(1, f.teclas[0]); await por(0, f.teclas[1]); g = [[COL.tempo, k, Math.max(1, Math.round(f.tempo / 10))], [COL.modo, k, modo(k) | TIPO.MT]]; }
  if (n === 'TGL') { await por(0, f.teclas[0]); g = [[COL.modo, k, modo(k) | (f.repete ? TIPO.TGL_REPETE : TIPO.TGL)]]; }
  if (n === 'DKS') { for (let i = 0; i < 4; i++) await por(i, f.teclas[i]); g = [[COL.inicio, k, t.deMm(COL.inicio, f.pontos[0])], [COL.curso, k, t.deMm(COL.curso, f.pontos[1])], [COL.acoes, k, f.fases.map(juntar)], [COL.modo, k, modo(k) | TIPO.DKS]]; }
  await t.gravarColunas(g);
  for (const [c, x, v] of g) d.col[c][x] = v;
}
export function lerForm(t, d, k) {
  const n = tipoV3(d, k), s = [d.base, d.sub[1], d.sub[2], d.sub[3]].map((m) => m[k]);
  if (n === 'MT') return { teclas: [s[1], s[0]], tempo: d.col[COL.tempo][k] * 10, ...(temTapHold(t, d) ? lerTH(d, k) : {}) };
  if (n === 'TGL') return { teclas: [s[0]], repete: (d.col[COL.modo][k] & 15) === TIPO.TGL_REPETE };
  if (n === 'DKS') return { teclas: s, fases: d.col[COL.acoes][k].map(celulas), pontos: [t.emMm(COL.inicio, d.col[COL.inicio][k]), t.emMm(COL.curso, d.col[COL.curso][k])] };
  if (temSocd(t, d)) return lerPar(t, d, k, d.col[COL.par][k]);
  return { modo: Math.max(0, MODOS_SOCD.findIndex((x) => x[1] === (d.col[COL.modo][k] & 15))), fundo: !!(d.col[COL.modo][k] & 64) };
}

export function painelAvancadasV3({ t, d, qual: q, sel, mudar, limpar, escolher, redesenhar }) {
  if (q !== tipo) { tipo = q; form = null; }
  const chave = `${tipo}:${sel.join(',')}`, dupla = tipo === 'SOCD', teclas = dupla ? sel.slice(0, 2) : sel.slice(-1);
  if (dono !== chave) { dono = chave; form = null; }
  const th = temTapHold(t, d), par = temSocd(t, d);
  const box = h('div', { class: 'content-av' }), usadas = d.lugares.filter((k) => tipoV3(d, k) === tipo);
  box.append(h('p', { class: 'muted center' }, tipo === 'MT' && th ? 'Um toque envia uma função, segurar envia outra e o toque duplo, uma terceira.' : TIPOS.find(([n]) => n === tipo)[1]));
  const novo = (a) => ({ SOCD: { modo: 0, margem: 0.05 }, MT: { teclas: [a, NADA], tempo: th ? SEGURAR : 200, duplo: NADA, outra: false, espera: ESPERA }, TGL: { teclas: [a], repete: false }, DKS: { teclas: [a, NADA, NADA, NADA], fases: [[3, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], pontos: [0.5, 2] } })[tipo];
  if (teclas.length < (dupla ? 2 : 1)) { // sem tecla, as opções aparecem apagadas
    box.append(h('p', { class: 'v3-aviso center' }, dupla ? 'Clique em duas teclas no teclado acima para criar o par' : 'Clique em uma tecla no teclado acima para configurar'));
    form = novo(NADA); box.append(h('div', { class: 'v3-espera', inert: true }, editor())); form = null;
  } else {
    const k = teclas[0], a = d.base[k];
    form ??= tipoV3(d, k) === tipo ? lerForm(t, d, k) : novo(a);
    box.append(editor());
  }
  if (usadas.length) box.append(h('div', { class: 'adv-list' }, usadas.filter((k) => !dupla || !(usadas.includes(d.col[COL.par][k]) && d.col[COL.par][k] < k)).map((k) => h('div', { class: 'adv-item' }, h('b', {}, dupla ? `${nomeV3(d.base[k])} ↔ ${nomeV3(d.base[d.col[COL.par][k]])}` : nomeV3(tipo === 'MT' ? d.sub[1][k] : d.base[k])),
    h('button', { class: 'ghost small-btn', onClick: () => escolher(dupla ? [k, d.col[COL.par][k]] : [k]) }, 'Editar'),
    h('button', { class: 'ghost small-btn', onClick: () => mudar(`excluir ${tipo} de ${k}`, async () => { await tirarV3(t, d, k); form = null; redesenhar(); }) }, 'Excluir')))));
  return box;

  function editor() {
    const f = h('div', { class: 'adv-form' }), outra = teclas.map((k) => tipoV3(d, k)).find((x) => x && x !== tipo);
    const vaga = (rotulo, i) => h('div', { class: 'slot' }, h('span', { class: 'muted small' }, rotulo), h('button', { class: 'ghost', onClick: async () => { const v = await escolherFuncao(rotulo); if (v) { if (i === 'duplo') form.duplo = v; else form.teclas[i] = v; redesenhar(); } } }, nomeV3(i === 'duplo' ? form.duplo : form.teclas[i]) || 'Nenhuma'));
    const mm = (rotulo, i) => stepper({ label: rotulo, min: 0.1, max: 3.5, step: t.unidade >= 0.1 ? 0.1 : 0.01, value: form.pontos[i], unit: 'mm', onChange: (v) => { form.pontos[i] = v; } });
    if (outra) f.append(h('p', { class: 'warn' }, `Esta tecla já usa ${outra}. Salvar substitui a função atual.`));
    if (dupla && d.soUltima) { form.modo = 0; form.fundo = false; }
    if (dupla && par) f.append(...[h('p', { class: 'center' }, teclas.map((k) => nomeV3(d.base[k])).join(' ↔ ')), h('div', { class: 'grid-btns v3-pares' }, SOCD_PATCH.map((n, i) => h('div', { class: 'mode-opt' + (form.modo === i ? ' on' : ''), 'data-socd': i, onClick: () => { form.modo = i; redesenhar(); } }, n))),
      toggle({ label: 'As duas valem quando chegam ao fundo', value: !!form.fundo, onChange: (v) => { form.fundo = v; } }),
      form.modo === MAIS_FUNDA ? stepper({ label: 'Diferença para trocar de tecla', min: 0, max: 0.5, step: 0.01, value: form.margem, unit: 'mm', onChange: (v) => { form.margem = v; } }) : null,
      h('p', { class: 'muted small' }, 'Alguns jogos proíbem SOCD, como o Counter-Strike 2. Confira a regra antes de jogar.')].filter(Boolean));
    else if (dupla) f.append(...[h('p', { class: 'center' }, teclas.map((k) => nomeV3(d.base[k])).join(' ↔ ')), h('div', { class: 'grid-btns v3-pares' }, MODOS_SOCD.slice(0, d.soUltima || (d.ficha && !d.ficha.s) ? 1 : 4).map(([n], i) => h('div', { class: 'mode-opt' + (form.modo === i ? ' on' : ''), onClick: () => { form.modo = i; redesenhar(); } }, n))), d.soUltima ? null : toggle({ label: 'As duas até o fundo: valem as duas', value: !!form.fundo, onChange: (v) => { form.fundo = v; } })].filter(Boolean));
    if (tipo === 'MT' && th) {
      const duplo = form.duplo.some(Boolean), ms = (rotulo, c) => stepper({ label: rotulo, min: 10, max: 1000, step: 10, value: form[c], unit: 'ms', onChange: (v) => { form[c] = v; } });
      f.append(h('div', { class: 'slots' }, vaga('Ao tocar', 0), vaga('Ao segurar', 1), vaga('Toque duplo', 'duplo')), ms('Tempo para contar como segurar', 'tempo'),
        ...(duplo ? [ms('Espera pelo segundo toque', 'espera'), h('p', { class: 'muted small' }, 'O toque simples só sai depois dessa espera, ou assim que você apertar outra tecla.')] : []),
        toggle({ label: 'Apertar outra tecla no meio também conta como segurar', value: !!form.outra, onChange: (v) => { form.outra = v; } }), h('p', { class: 'muted small' }, 'Ligue em letras e quando segurar for Shift, Ctrl ou Fn: evita erros digitando rápido.'));
    } else if (tipo === 'MT') f.append(h('div', { class: 'slots' }, vaga('Ao tocar', 0), vaga('Ao segurar', 1)), stepper({ label: 'Tempo para contar como segurar', min: 10, max: 1000, step: 10, value: form.tempo || 200, unit: 'ms', onChange: (v) => { form.tempo = v; } }));
    if (tipo === 'TGL') f.append(h('div', { class: 'slots' }, vaga('Tecla', 0)), h('div', { class: 'grid-btns' }, ['Fica pressionada', 'Fica repetindo'].map((n, i) => h('div', { class: 'mode-opt' + (+form.repete === i ? ' on' : ''), onClick: () => { form.repete = !!i; redesenhar(); } }, n))));
    if (tipo === 'DKS') f.append(h('div', { class: 'dks v3-dks' }, h('span'), FASES.map((n) => h('span', { class: 'muted small' }, n)), [0, 1, 2, 3].map((i) => [vaga(`Tecla ${i + 1}`, i), ...form.fases[i].map((c, e) => h('button', { class: 'dks-cell' + (c ? ' on' : ''), title: CELULA[c][1], onClick: () => { form.fases[i][e] = (c + 1) % 4; redesenhar(); } }, CELULA[c][0]))]).flat()),
      h('p', { class: 'muted small' }, 'Clique em cada quadro para trocar: Toque aperta e solta; Segura vai até o ponto seguinte; Mantém continua enquanto os próximos também forem Mantém.'),
      h('div', { class: 'slots' }, mm('Ponto 1', 0), mm('Ponto 2', 1)));
    f.append(h('div', { class: 'row tight' }, h('button', { onClick: salvar }, 'Salvar'), h('button', { class: 'ghost', onClick: () => { form = null; limpar(); } }, 'Cancelar')));
    return f;
  }
  function salvar() {
    const f = JSON.parse(JSON.stringify(form)), n = tipo, l = [...teclas], sem = (v) => v.every((x) => !x);
    if (n === 'MT' && th ? sem(f.teclas[0]) || (sem(f.teclas[1]) && sem(f.duplo)) : n === 'MT' ? f.teclas.some(sem) : f.teclas && sem(f.teclas[0])) return alert('Escolha todas as teclas antes de salvar.');
    if (n === 'DKS' && f.pontos[1] <= f.pontos[0]) return alert('O ponto 2 precisa ser mais fundo que o ponto 1.');
    if (n === 'MT') f.tempo ||= 200;
    mudar(`${n} em ${l.join(' ')} ${JSON.stringify(f)}`, async () => {
      for (const k of l) if (tipoV3(d, k)) { const mesma = tipoV3(d, k) === n && n !== 'SOCD'; if (!mesma) await tirarV3(t, d, k); }
      await porV3(t, d, l, n, f); form = null; limpar(); redesenhar();
    });
  }
}

// ---- macros: 50, do teclado todo; qualquer tecla pode chamar qualquer um. Este teclado devolve o conteúdo ----
let qual = 0, mac = null, macDe = '';
// com o firmware MadCatPAWS, a tela é a do MK60 (Victor, 02/01/2027): Lista de macros | Ajuste | Gravação. O modo vai na tecla, não no macro: fica lembrado aqui até ser atribuído
const modos = new Map(); let fixo = false, fixoMs = 10;
export const macroAberto = (d) => [9, modos.get(qual) ?? [...(d.base ?? []), ...(d.fns ?? []).flat()].find((v) => v?.[0] === 9 && v[2] === qual)?.[1] ?? 0, qual, 0];
export function abrirMacroV3(v) { if (v?.[0] !== 9 || v[2] >= MACROS) return false; modos.set(v[2], v[1]); if (qual !== v[2]) { qual = v[2]; mac = null; } return true; }
export function painelMacroV3({ t, d, mudar, redesenhar, usar, letra }) {
  const mk = !!t.paws, box = h('div', { class: mk ? 'cards macro-cards v3-macros' : 'content-av' }), id = `${t.info.id}-${qual}`;
  if (!mk) box.append(h('div', { class: 'row v1-listas' }, h('label', {}, 'Macro ', h('select', { onChange: (e) => { qual = +e.target.value; mac = null; redesenhar(); } }, Array.from({ length: MACROS }, (_, i) => h('option', { value: i, selected: i === qual }, String(i + 1)))))),
    usar(qual));
  let espera = null; // no nosso firmware a tela aparece na hora, e só o quadro da gravação espera a leitura
  if (!mac || macDe !== id) {
    espera = h('p', { class: 'muted center' }, 'Lendo o macro…'); macDe = id; mac = null; if (!mk) box.append(espera);
    t.lerMacro(qual).then((m) => { if (macDe === id) { mac = m; mac.vezes ||= 1; redesenhar(); } }, (e) => { log(`✗ v3 macro: ${e?.message || e}`); if (macDe !== id) return; if (mk) { macDe = ''; espera.textContent = 'Não foi possível ler os macros. Abra a tela de novo.'; } else { mac = { vezes: 1, acoes: [] }; redesenhar(); } });
    if (!mk) return box;
  }
  const m = mac ?? { vezes: 1, acoes: [] }, lista = h('div', { class: 'rec-list' });
  const num = (v, min, max, f) => h('input', { type: 'number', class: 'num', min, max, value: v, onChange: (e) => { const x = Math.min(max, Math.max(min, Math.round(+e.target.value) || min)); e.target.value = x; f(x); } });
  const nomeAcao = (a) => (a.mouse ? `Mouse ${a.mouse.join(', ')}` : a.tecla >= 0xf0 ? ['Clique esq.', 'Clique dir.', 'Clique do meio', 'Voltar', 'Avançar'][a.tecla - 0xf0] ?? 'Mouse' : keyName(a.tecla));
  const cabe = () => { try { montarMacro(m); return true; } catch { return false; } };
  const acoes = () => lista.replaceChildren(m.acoes.length ? h('div', { class: 'acts' }, m.acoes.map((a, i) => h('div', { class: 'act' }, h('span', { class: a.aperta ? 'down' : 'up' }, a.mouse ? '↔' : a.aperta ? '↓' : '↑'), h('b', {}, nomeAcao(a)), h('span', { class: 'muted' }, 'e espera'), num(a.espera, 0, a.mouse ? 255 : 65535, (x) => { a.espera = x; }), h('span', { class: 'muted' }, 'ms'), h('button', { class: 'icon-btn', onClick: () => { m.acoes.splice(i, 1); acoes(); } }, '✕'))))
    : h('p', { class: 'muted center' }, 'Clique em "Iniciar gravação" e pressione as teclas no seu teclado.'));
  let gravando = false, antes = 0;
  const ouvir = (e) => {
    if (!lista.isConnected) return parar();
    const c = codeToHid(e.code); if (!c || e.repeat) return;
    e.preventDefault();
    const agora = performance.now(), ultima = m.acoes.at(-1); if (ultima && antes) ultima.espera = mk && fixo ? fixoMs : Math.min(65535, Math.round(agora - antes));
    m.acoes.push({ tecla: c, aperta: e.type === 'keydown', espera: mk ? fixoMs : 10 });
    if (!cabe()) { m.acoes.pop(); parar(); log('O macro encheu: não cabem mais ações.'); }
    antes = agora; acoes();
  };
  const parar = () => { gravando = false; bt.textContent = 'Iniciar gravação'; bt.classList.remove('danger'); for (const ev of ['keydown', 'keyup']) window.removeEventListener(ev, ouvir, true); };
  const bt = h('button', { onClick: () => { if (gravando) return parar(); bt.blur(); gravando = true; antes = 0; bt.textContent = 'Parar gravação'; bt.classList.add('danger'); for (const ev of ['keydown', 'keyup']) window.addEventListener(ev, ouvir, true); } }, 'Iniciar gravação');
  const grava = (v) => { parar(); const n = qual; mudar(`macro ${n + 1}: ${v ? v.acoes.length : 0} ações`, async () => { await t.gravarMacro(n, v); mac = null; redesenhar(); }); };
  const salvar = () => { parar(); if (m.acoes.length && !cabe()) return alert('O macro ficou grande demais para o teclado. Tire algumas ações.'); grava(m.acoes.length ? JSON.parse(JSON.stringify(m)) : null); };
  const limpar = () => { parar(); m.acoes = []; acoes(); };
  acoes();
  if (mk) {
    const modo = macroAberto(d)[1], lido = (i) => (t.lidos ?? t.parte)?.[i], letras = Array.from({ length: MACROS }, () => h('span', { class: 'mbtn-car' }));
    const itens = letras.map((l, i) => h('button', { class: 'mbtn' + (i === qual ? ' on' : ''), 'data-v': hexa([9, modos.get(i) ?? 0, i, 0]), onClick: () => { parar(); qual = i; mac = null; redesenhar(); } }, `M${i + 1}`, l));
    const marcar = () => itens.forEach((b, i) => { const x = lido(i); b.classList.toggle('has', !!x?.acoes.length); letras[i].textContent = (x && letra(x)) || ''; letras[i].hidden = !letras[i].textContent; }); // sem refazer a tela: pode haver uma gravação em andamento
    marcar(); if (!t.lidos && !espera) t.lerMacros().then(marcar, (e) => log(`✗ v3 macros: ${e?.message || e}`));
    if (espera) lista.replaceChildren(espera);
    box.append(
      h('div', { class: 'card' }, h('h3', {}, 'Lista de macros'), h('div', { class: 'macro-list' }, itens)),
      h('div', { class: 'card' }, h('h3', {}, 'Ajuste do macro'), h('div', { class: 'rgbrow' }, 'Macro selecionado', h('span', { class: 'macro-tag' }, `Macro ${qual + 1}`)), h('p', {}, 'Modo do macro'),
        h('div', { class: 'grid-btns' }, MODOS_MACRO.map((n, i) => h('div', { class: 'mode-opt' + (i === modo ? ' on' : ''), 'data-modo': i, onClick: (e) => { if (e.target.tagName === 'INPUT' || i === modo) return; modos.set(qual, i); redesenhar(); } }, h('span', {}, n), i === modo && !i ? num(m.vezes, 1, 65535, (x) => { m.vezes = x; }) : null))),
        h('p', { class: 'muted small' }, 'O modo vale para a tecla que recebe o macro. Mudou o modo? Atribua o macro à tecla de novo.')),
      h('div', { class: 'card rec' }, h('h3', {}, 'Gravação do macro'), lista, h('div', { class: 'rec-foot' }, toggle({ label: 'Atraso fixo', value: fixo, onChange: (v) => { fixo = v; } }), num(fixoMs, 0, 65535, (x) => { fixoMs = x; }), h('span', { class: 'muted' }, 'ms'), bt, ...['Salvar', 'Limpar'].map((n, i) => h('button', { class: 'ghost', disabled: !!espera, onClick: i ? limpar : salvar }, n)))));
    bt.disabled = !!espera;
    return box;
  }
  box.append(h('div', { class: 'row v1-listas' }, h('label', {}, 'Repetições ', num(m.vezes, 1, 65535, (x) => { m.vezes = x; }))), lista,
    h('div', { class: 'row v1-listas' }, bt, h('button', { class: 'ghost', onClick: limpar }, 'Limpar'), h('button', { onClick: salvar }, 'Salvar')));
  return box;
}
