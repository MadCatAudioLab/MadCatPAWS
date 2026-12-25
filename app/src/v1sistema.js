// WIN 60 HE MAX com o firmware modificado (v2): Windows ou Mac pelo app, predefinições e modo da Fn. Só aparece com a chave MadCat ligada.
// O firmware modificado tem um conjunto de teclas por perfil (o oficial guardava dois, um por sistema). Aqui, escolher o sistema troca as teclas do perfil em uso (pedido do Victor, 25/12/2026).
import { h, log } from './ui.js';
import { icon } from './icons.js';
import { PRESETS } from './presets.js';
import { AV, combineV1, ehCombineV1 } from './v1.js';
import { FN, fnDaTecla, nomeFn } from './v1paws.js';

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
  if (c >= 0xf205 && c <= 0xf208) return [61704, 61705, 61706, 61708][c - 0xf205];
  if (c === 0xf307) return 62231;
  if (RATO[c]) return RATO[c];
  if (c >> 12 === 1) return combineV1(c >> 8 & 15, c & 255);
  if (c >> 12 === 2) return 0x1000 | (c & 0xfff);
  throw new Error(`código sem equivalente: 0x${c.toString(16)}`);
}
// posição da predefinição (linha e coluna do MK60) -> tecla deste teclado, pela ordem em cada fileira
function lugares(d) {
  const m = new Map();
  for (let l = 1; l <= 5; l++) {
    const cols = PRESETS.qwerty.base.filter(([r]) => r === l).map(([, c]) => c).sort((a, b) => a - b), ks = d.posicoes.filter((p) => p.linha === l).sort((a, b) => a.coluna - b.coluna);
    if (cols.length !== ks.length) throw new Error('este teclado tem outra disposição de teclas');
    cols.forEach((c, i) => m.set(`${l}-${c}`, ks[i].tecla));
  }
  return m;
}
export async function aplicarPresetV1(t, d, id, relerMt) {
  const p = PRESETS[id], em = lugares(d), mac = sistemaDe(d) === 'mac', de = (l) => new Map(l.map(([r, c, v]) => [em.get(`${r}-${c}`), deV2(v)]));
  const camadas = [de(p.base), de(p.fn1), de(p.fn2)];
  guarda(t, d, null);
  for (let c = 0; c < 3; c++) for (const tecla of em.values()) await grava(t, d, c, tecla, camadas[c].get(tecla) ?? 1);
  for (const { row, col, data } of p.mt) {
    const tecla = em.get(`${row}-${col}`), velha = Object.keys(AV).find((n) => AV[n] === ((d.modo[tecla] ?? 0) & 15)), mexidas = new Set([tecla]);
    if (velha && velha !== 'MT') (await t.tirarAvancada(tecla, velha)).forEach((k) => mexidas.add(k));
    await t.gravarAvancada(tecla, 'MT', { teclas: [deV2(data.kcs[1]), deV2(data.kcs[0])], tempo: data.time, duplo: 0, espera: 0, outra: data.outra });
    await relerMt([...mexidas]);
  }
  if (mac) await usarSistema(t, d, true);
  log(`Predefinição "${p.nome}" aplicada.`);
}
export function painelPresetsV1({ t, d, mudar, redesenhar, relerMt }) {
  return h('div', {}, h('div', { class: 'presets-teclas' }, Object.entries(PRESETS).map(([id, p]) => h('div', { class: 'card' }, h('h3', {}, p.nome), h('p', { class: 'muted small' }, `${p.desc}\n${p.descMt}`),
    h('div', { class: 'row' }, h('button', { 'data-preset': id, onClick: () => confirm(`Substituir as teclas do perfil ${(d.perfil ?? 0) + 1} (principal, Fn1 e Fn2) pela predefinição ${p.nome}?`) && mudar(`predefinição ${p.nome}`, async () => { await aplicarPresetV1(t, d, id, relerMt); redesenhar(); }) }, icon('Keyboard', 16), 'Carregar'))))),
  h('p', { class: 'muted small' }, 'Vale para o perfil em uso. Luz, curso e a Fn3 não mudam. Para ir e voltar entre os perfis pelo teclado, carregue uma predefinição em cada perfil.'));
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
