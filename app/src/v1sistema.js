// WIN 60 e WIN 68 HE MAX com o firmware modificado: Windows ou Mac pelo app, predefinições e modo da Fn. Só aparece com o nosso firmware.
// O firmware modificado tem um conjunto de teclas por perfil (o oficial guardava dois, um por sistema). Aqui, escolher o sistema troca as teclas do perfil em uso (pedido do Victor, 25/12/2026).
import { h, log } from './ui.js';
import { icon } from './icons.js';
import { PRESETS, ORDEM } from './presets.js';
import { LAYOUTS, trocaDe } from './letras.js';
import { AV, combineV1, ehCombineV1 } from './v1.js';
import { FN, TEM, tem, fnDaTecla, nomeFn } from './v1paws.js';
import { modeloV1 } from './v1modelos.js';

const GUI = 227, ALT = 226, TRAVA_WIN = 62217, CTRL = 1, CMD = 8;
const letra = (c) => c >= 4 && c <= 29, EDICAO = [29, 27, 6, 25]; // Z X C V
const guarda = (t, d, v) => { const k = `v1-sistema-${t.info.placa}-${d.perfil ?? 0}`; try { if (v === null) localStorage.removeItem(k); else if (v) localStorage.setItem(k, JSON.stringify(v)); return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

// 'win', 'mac' ou '' (as duas teclas têm outras funções), sempre pelo que está gravado no teclado
export const sistemaDe = (d) => { const a = d.camadas[0][GUI], b = d.camadas[0][ALT]; return a === ALT || (b === GUI && a !== GUI) ? 'mac' : a === GUI || b === ALT ? 'win' : ''; };

const grava = async (t, d, camada, tecla, code) => { if (d.camadas[camada][tecla] !== code) d.camadas[camada][tecla] = await t.gravar(tecla, camada, code); };
export async function usarSistema(t, d, mac) {
  if (mac && await t.travaWin()) await t.soltarTravaWin(); // com ela ligada, o Command ficaria mudo
  for (const [tecla, outra] of [[GUI, ALT], [ALT, GUI]]) if ([GUI, ALT].includes(d.camadas[0][tecla])) await grava(t, d, 0, tecla, mac ? outra : tecla);
  const teclas = [...new Set(d.posicoes.map((p) => p.tecla))], antes = guarda(t, d);
  if (mac) { // atalhos de letra com Ctrl viram Command; a trava da tecla Windows sai, como no conjunto Mac de fábrica
    const mudou = [];
    for (let c = 0; c < 4; c++) for (const k of teclas) {
      const v = d.camadas[c][k], novo = v === TRAVA_WIN ? 1 : ehCombineV1(v) && (v >> 8 & 15) === CTRL && letra(v & 255) ? combineV1(CMD, v & 255) : null;
      if (novo !== null) { mudou.push([c, k, v, novo]); guarda(t, d, mudou); await grava(t, d, c, k, novo); }
    }
    if (!mudou.length) guarda(t, d, []);
  } else {
    if (antes) for (const [c, k, v, novo] of antes) { if (d.camadas[c]?.[k] === novo) await grava(t, d, c, k, v); } // só o que o app trocou: Win+V e outros atalhos da pessoa ficam
    else for (let c = 0; c < 4; c++) for (const k of teclas) { const v = d.camadas[c][k]; if (ehCombineV1(v) && (v >> 8 & 15) === CMD && EDICAO.includes(v & 255)) await grava(t, d, c, k, combineV1(CTRL, v & 255)); }
    guarda(t, d, null);
  }
}
export function botoesSistema({ t, d, mudar, redesenhar }) {
  const atual = sistemaDe(d), bt = (id, nome, ic, dica) => h('button', { class: 'ghost sistema' + (atual === id ? ' on' : ''), 'data-sistema': id, 'aria-pressed': String(atual === id), title: dica, onClick: () => {
    if (atual === id) return;
    if (!atual) return alert('As teclas L-Gui e L-Alt têm outras funções neste perfil. Ponha Win e Alt nelas para usar esta troca.');
    mudar(`sistema ${nome}`, async () => { await usarSistema(t, d, id === 'mac'); redesenhar(); });
  } }, icon(ic, 24), h('span', {}, nome));
  return h('div', { class: 'sistemas', role: 'group', 'aria-label': 'Sistema' },
    bt('win', 'Windows', 'Grid2x2', 'Teclas deste perfil para Windows'), bt('mac', 'Mac', 'Command', 'Teclas deste perfil para Mac: Command ao lado do espaço e atalhos com Command'));
}

// ---- predefinições: as mesmas do MK60, com os códigos desta família ----
const RATO = { 0x4100: 29441, 0x4200: 29442, 0x4300: 29443, 0x4600: 29444, 0x4700: 29445, 0x4800: 29446, 0x4900: 29447, 0x4a01: 29448, 0x4b01: 29449, 0x4400: 0x1225, 0x4500: 0x1224 }; // este teclado só declara 3 botões de mouse: Avançar e Voltar vão como teclas do navegador
export function deV2(c) {
  if (c < 256) return c;
  if (c >= 0xf101 && c <= 0xf103) return FN.momentary + (c & 3);
  if (c >= 0xf121 && c <= 0xf123) return FN.toggle + (c & 3);
  if (c >= 0xf205 && c <= 0xf208) return [61704, 61705, 61706, 61708][c - 0xf205];
  if (c === 0xf307) return 62231;
  if (RATO[c]) return RATO[c];
  if (c >> 12 === 1) return combineV1(c >> 8 & 15, c & 255);
  if (c >> 12 === 2) return 0x1000 | (c & 0xfff);
  throw new Error(`código sem equivalente: 0x${c.toString(16)}`);
}
// posição da predefinição (linha e coluna do MK60) -> tecla deste teclado, pela ordem em cada fileira. As teclas a mais do WIN 68 HE MAX (setas e coluna da direita) ficam em `extras`
function lugares(d, modelo) {
  const m = new Map(), fn2 = new Map(), usadas = new Set();
  for (let l = 1; l <= 5; l++) {
    const cols = PRESETS.qwerty.base.filter(([r]) => r === l).map(([, c]) => c).sort((a, b) => a - b), ks = d.posicoes.filter((p) => p.linha === l).sort((a, b) => a.coluna - b.coluna), na = (c) => ks.find((p) => p.coluna === c)?.tecla;
    if (l === 5 && modelo?.pe) { for (const c of cols) { const k = na(modelo.pe[c]); if (k) m.set(`5-${c}`, k); } for (const [c, x] of Object.entries(modelo.peFn2)) fn2.set(`5-${c}`, na(x)); }
    else if (cols.length === ks.length || (modelo?.pe && cols.length < ks.length)) cols.forEach((c, i) => m.set(`${l}-${c}`, ks[i].tecla));
    else throw new Error('este teclado tem outra disposição de teclas');
  }
  m.forEach((k) => usadas.add(k));
  return { em: m, emFn2: (p) => fn2.get(p) ?? m.get(p), extras: d.posicoes.filter((p) => !usadas.has(p.tecla)) };
}
const deFabricaEm = (modelo, c, { linha, coluna }) => modelo.fabrica[c]?.[linha - 1]?.[coluna] ?? 1;
export async function aplicarPresetV1(t, d, id, relerMt) {
  const p = PRESETS[id], modelo = modeloV1(t), { em, emFn2, extras } = lugares(d, modelo), mac = sistemaDe(d) === 'mac', de = (l, onde = (x) => em.get(x)) => new Map(l.map(([r, c, v]) => [onde(`${r}-${c}`), deV2(v)]).filter(([k]) => k));
  const camadas = [de(p.base), de(p.fn1), de(p.fn2, emFn2), de(p.fn3)], presos = [];
  for (const { row, col, modoFn, data } of p.mt) {
    const tecla = em.get(`${row}-${col}`);
    if (modoFn) { if (tem(t, TEM.toggle)) camadas[0].set(tecla, deV2(data.kcs[0])); } // aqui o modo da Fn é função da própria tecla
    else { presos.push([tecla, data]); camadas[data.kcs[1] & 3].has(tecla) || camadas[data.kcs[1] & 3].set(tecla, 1); } // na camada que ela mesma abre fica △: vazia, não foi provado que solta
  }
  guarda(t, d, null);
  for (let c = 0; c < 4; c++) for (const tecla of em.values()) await grava(t, d, c, tecla, camadas[c].get(tecla) ?? 0);
  for (let c = 0; c < 4; c++) for (const x of extras) await grava(t, d, c, x.tecla, camadas[c].get(x.tecla) ?? (c > 1 ? 0 : deFabricaEm(modelo, c, x))); // teclas que a predefinição não tem: as de fábrica na principal e na Fn1
  for (const [tecla, data] of presos) {
    const velha = Object.keys(AV).find((n) => AV[n] === ((d.modo[tecla] ?? 0) & 15)), mexidas = new Set([tecla]);
    if (velha && velha !== 'MT') (await t.tirarAvancada(tecla, velha)).forEach((k) => mexidas.add(k));
    await t.gravarAvancada(tecla, 'MT', { teclas: [deV2(data.kcs[1]), deV2(data.kcs[0])], tempo: data.time, duplo: 0, espera: 0, outra: data.outra });
    await relerMt([...mexidas]);
  }
  if (mac) await usarSistema(t, d, true);
  log(`Predefinição "${p.nome}" aplicada.`);
}
// firmware de fábrica: só as letras do layout. As camadas voltam às originais onde conhecemos o mapa do modelo; nos outros, ficam como estão
const camadasOriginais = (t, d) => temFabrica(t, d);
export async function aplicarCruV1(t, d, id, { semMac, relerModos }) {
  const troca = trocaDe(id);
  if (camadasOriginais(t, d)) await restaurarTeclasV1(t, d, { semMac, relerModos, troca });
  else for (const { tecla } of d.posicoes) if (troca.has(tecla) && !((d.modo[tecla] ?? 0) & 15)) await grava(t, d, 0, tecla, troca.get(tecla)); // nesta família o número da tecla é o código da letra impressa
  log(`Predefinição "${LAYOUTS[id].nome}" aplicada, sem as funções do patch.`);
}
export function painelPresetsV1({ t, d, mudar, redesenhar, semMac, relerMt }) {
  const completa = semMac, nota = completa ? 'Vale para o perfil em uso: teclas, camadas Fn e tap/hold. Luz e curso não mudam. Para ir e voltar entre os perfis pelo teclado, carregue uma predefinição em cada perfil.'
    : camadasOriginais(t, d) ? 'Vale para o perfil em uso. As teclas voltam às de fábrica nas 4 camadas, só com as letras do layout. Luz, curso e as teclas avançadas não mudam.' : 'Vale para o perfil em uso. Só as letras mudam. As camadas Fn, a luz, o curso e as teclas avançadas ficam como estão.';
  return h('div', {}, h('div', { class: 'presets-teclas' }, ORDEM.map((id) => h('div', { class: 'card' }, h('h3', {}, PRESETS[id].nome), h('p', { class: 'muted small' }, !completa ? LAYOUTS[id].desc : modeloV1(t).pe ? PRESETS[id].desc.replace('A última tecla liga', 'A tecla Fn liga') : PRESETS[id].desc),
    h('div', { class: 'row' }, h('button', { 'data-preset': id, onClick: () => confirm(`Carregar a predefinição ${PRESETS[id].nome} no perfil ${(d.perfil ?? 0) + 1}?\n\n${nota}\n\nExporte seu perfil antes se quiser poder voltar.`) && mudar(`predefinição ${PRESETS[id].nome}`, async () => { await (completa ? aplicarPresetV1(t, d, id, relerMt) : aplicarCruV1(t, d, id, { semMac, relerModos: relerMt })); redesenhar(); }) }, icon('Keyboard', 16), 'Carregar'))))),
  h('p', { class: 'muted small' }, nota));
}

// ---- modo da Fn: um por tecla (regras do Victor para o MK60) ----
const MODOS = [
  ['momentary', 'Momentary', (n) => `A camada Fn${n} vale enquanto você segura a tecla.`],
  ['oneshot', 'One-shot', (n) => `Aperte a Fn${n}: só a próxima tecla sai da camada Fn${n}, mesmo que você segure. Desiste em 3 segundos ou com outro toque.`],
  ['toggle', 'Toggle on/off', (n) => `Aperte a Fn${n} para ligar a camada e de novo para voltar. Segurar não muda nada.`],
];
export function quadroModoFnV1({ t, d, n, mudar, redesenhar }) {
  const teclas = [...new Set(d.posicoes.map((p) => p.tecla))], livre = (k) => !((d.modo[k] ?? 0) & 15), nomes = (l) => l.map((k) => nomeFn(d, k)).join(' e ');
  const puras = teclas.filter((k) => livre(k) && fnDaTecla(d.camadas[0][k])?.n === n), mt = teclas.filter((k) => d.mt?.[k]), segura = mt.filter((k) => [d.mt[k].teclas[0], d.mt[k].duplo].includes(FN.momentary + n)), toca = mt.filter((k) => { const f = fnDaTecla(d.mt[k].teclas[1]); return f?.n === n && f.modo !== 'momentary'; });
  const modos = new Set(puras.map((k) => fnDaTecla(d.camadas[0][k]).modo)), atual = modos.size === 1 ? [...modos][0] : !puras.length && segura.length ? 'momentary' : '';
  const box = h('fieldset', { class: 'modo-fn', disabled: !puras.length }, h('legend', {}, `Modo da Fn${n}`));
  for (const [m, nome, texto] of MODOS) {
    const l = h('label', { class: 'com-dica' }, h('input', { type: 'radio', name: 'modo-fn-v1', value: m, checked: m === atual, onChange: () => mudar(`Fn${n}: ${m}`, async () => {
      for (const k of puras) { for (let c = 1; c < 4; c++) await grava(t, d, c, k, 1); await grava(t, d, 0, k, FN[m] + n); } // com outra função na camada, a mesma tecla não voltaria
      redesenhar();
    }) }), h('span', {}, nome));
    l.dica = () => ({ titulo: nome, linhas: [['', texto(n)]] }); box.append(l);
  }
  const recado = puras.length ? (segura.length ? `No segurar de ${nomes(segura)}, a Fn${n} continua momentary.` : '') : toca.length ? `A Fn${n} está no tap/hold de ${nomes(toca)}. Mude em Teclas avançadas.` : segura.length ? `A Fn${n} está no segurar de ${nomes(segura)}: ali ela é sempre momentary.` : `Nenhuma tecla abre a Fn${n}. Ponha uma em Fn e perfis.`;
  return h('div', { class: 'modo-fn-caixa' }, box, recado && h('p', { class: 'muted small', role: 'status' }, recado));
}

// ---- teclas de fábrica ----
// O protocolo desta família não informa o mapa de fábrica. Os do WIN 60 e do WIN 68 HE MAX foram lidos no firmware oficial 1.1.1 (v1modelos.js).
export const temFabrica = (t, d) => !!modeloV1(t) && d.posicoes.every((p) => modeloV1(t).fabrica[0][p.linha - 1]?.[p.coluna]);
// Teclas de fábrica nas 4 camadas do perfil em uso, no sistema em uso. Saem também os macros e caracteres postos nas teclas (na v1 eles são função da tecla) e o tap/hold das predefinições;
// as funções avançadas que a pessoa criou, a luz e o curso ficam. Cada gravação é conferida (`gravar`).
export async function restaurarTeclasV1(t, d, { semMac, relerModos, troca }) {
  const modelo = modeloV1(t), macDoTeclado = !semMac && d.sistema === 'Mac', mac = semMac && sistemaDe(d) === 'mac';
  const deFabrica = (c, p) => { const v = original(c, p); return !c && troca ? troca.get(v) ?? v : v; };
  const original = (c, { linha, coluna }) => {
    if (macDoTeclado && modelo.fabricaMac) return modelo.fabricaMac[c]?.[linha - 1]?.[coluna] ?? 1;
    const v = deFabricaEm(modelo, c, { linha, coluna });
    if (macDoTeclado) return v === GUI ? ALT : v === ALT ? GUI : v === TRAVA_WIN ? 1 : v; // no WIN 60, o conjunto Mac de fábrica só muda nisto
    return semMac && (v === 0xf101 || v === 0xf102) ? 0 : v;
  };
  const nosso = PRESETS.qwerty.mt.filter((x) => !x.modoFn).map((x) => x.data.kcs.map(deV2)); // tap/hold que as predefinições põem no Caps e no Enter
  for (const { tecla } of d.posicoes) {
    const modo = (d.modo[tecla] ?? 0) & 15, m = d.mt?.[tecla];
    const tipo = modo === AV.MACRO ? 'MACRO' : modo === AV.MT && m && !m.duplo && nosso.some(([toca, segura]) => tecla === toca && m.teclas[1] === toca && m.teclas[0] === segura) ? 'MT' : null;
    if (tipo) await relerModos(await t.tirarAvancada(tecla, tipo));
  }
  if (semMac) guarda(t, d, null);
  const ordem = [...d.posicoes].sort((a, b) => (deFabrica(0, b) === FN.momentary + 1) - (deFabrica(0, a) === FN.momentary + 1)); // a Fn primeiro: se parar no meio, a camada continua abrindo
  for (let c = 0; c < 4; c++) for (const p of ordem) await grava(t, d, c, p.tecla, deFabrica(c, p));
  if (mac) await usarSistema(t, d, true);
}
