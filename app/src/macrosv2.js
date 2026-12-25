// Macros do Sparklink v2: leitura, gravação conferida e caracteres especiais (Alt + 0ddd no teclado numérico, montado como macro comum: não depende do firmware modificado).
import { run, log } from './ui.js';
import { store } from './store.js';

export const MACRO_BASE = 0xf500; // M0
const ALT = 0xe2, ATRASO = 1; // ms por ação: curto, para uma tecla apertada logo depois não cair no meio do Alt

// o que o teclado tem em cada macro; lido uma vez e atualizado a cada gravação
let lendo = null;
export const esquecerMacros = () => { store.macros = null; lendo = null; };
export function lerMacros() {
  if (store.macros) return Promise.resolve(store.macros);
  return (lendo ??= (async () => {
    const { kb } = store; let n = 16, cabem = 960; // ações somadas de todos os macros
    try { const e = await run('getMacroSpaceInfo', () => kb.getMacroSpaceInfo()); n = e.macroCount || 16; cabem = e.macroNumber || 960; } catch {}
    const l = []; l.cabem = cabem;
    for (let i = 0; i < n; i++) { if (store.kb !== kb) throw new Error('teclado trocado'); l.push(await lerMacro(i)); }
    return (store.macros = l);
  })().finally(() => { lendo = null; }));
}
async function lerMacro(i) {
  const { kb } = store, m = { mode: 0, repNum: 1, actions: [] }, md = await run('getMacroMode', () => kb.getMacroMode({ macroId: i }));
  m.mode = md.mode || 0; m.repNum = md.repNum || 1;
  if (md.valid) for (let o = 0; o * 15 < md.actNum; o++) m.actions.push(...(await run('getMacroData', () => kb.getMacroData({ macroId: i, offset: o }))).macros);
  m.actions = m.actions.slice(0, md.valid ? md.actNum : 0);
  return m;
}
const iguais = (a, b) => a.length === b.length && a.every((x, k) => !x.status === !b[k].status && x.delay === b[k].delay && x.keyCode === b[k].keyCode);

// grava e confere relendo. Erro com `aviso` = texto pronto para mostrar
export async function gravarMacro(i, { mode, repNum, actions }) {
  const { kb } = store, n = actions.length, l = await lerMacros(), falha = (aviso) => Object.assign(new Error(aviso), { aviso });
  // sem espaço, o firmware não avisa e ainda apaga o macro que estava ali
  const livres = l.cabem - l.reduce((t, x, j) => t + (j === i ? 0 : x.actions.length), 0);
  if (n > livres) throw falha(`Este macro tem ${n} ações, mas só cabem ${livres} no teclado. Tire algumas ações, dele ou de outro macro.`);
  try {
    // o tamanho vai antes: sem ele, o teclado ignora as ações de um macro ainda vazio
    await run('setMacroMode', () => kb.setMacroMode({ macroId: i, actNum: n, repNum, mode, valid: n ? 1 : 0 }));
    for (let o = 0; o * 15 < n; o++) await run('setMacroData', () => kb.setMacroData({ macroId: i, offset: o, actions: actions.slice(o * 15, o * 15 + 15) }));
    l[i] = await lerMacro(i);
    if (!iguais(l[i].actions, actions)) throw new Error('a releitura não bateu');
  } catch (e) { log(`✗ Macro M${i}:`, String(e?.message || e)); throw falha('O teclado não confirmou o macro. Veja o log (clique na versão, embaixo do menu) e tente de novo.'); }
  log(`Macro M${i} salvo (${n} ações).`);
}

// ---- caracteres: o número é o da tabela Windows-1252, que o Alt + 0ddd usa em qualquer idioma ----
const ALTOS = '€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ'; // 0x80 a 0x9f
export function numeroDe(ch) {
  const c = ch.codePointAt(0), a = c ? ALTOS.indexOf(ch) : -1;
  if (a >= 0) return 0x80 + a;
  return (c > 0x20 && c < 0x7f) || (c > 0xa0 && c <= 0xff && c !== 0xad) ? c : 0;
}
const caractereDe = (n) => (n >= 0x80 && n < 0xa0 ? ALTOS[n - 0x80] : String.fromCharCode(n));
const acoesDe = (n) => [[1, ALT], ...[...String(n).padStart(4, '0')].flatMap((d) => { const k = d === '0' ? 0x62 : 0x58 + +d; return [[1, k], [0, k]]; }), [0, ALT]].map(([status, keyCode]) => ({ status, keyCode, delay: ATRASO }));
// o caractere que um macro escreve, ou ''. Sai do conteúdo guardado no teclado, então vale em qualquer navegador
export function caractereDoMacro(m) {
  const a = m?.actions; if (a?.length !== 10) return '';
  const n = +[1, 3, 5, 7].map((i) => (a[i].keyCode === 0x62 ? 0 : a[i].keyCode - 0x58)).join('');
  return n > 0x20 && n < 256 && acoesDe(n).every((x, i) => !x.status === !a[i].status && x.keyCode === a[i].keyCode) && numeroDe(caractereDe(n)) === n ? caractereDe(n) : '';
}
export const caractereDoCodigo = (c) => (c >= MACRO_BASE && c < MACRO_BASE + 64 ? caractereDoMacro(store.macros?.[c - MACRO_BASE]) : '');

// devolve o código da tecla para o caractere; repete o macro que já existe ou ocupa o primeiro vazio
export async function macroDoCaractere(ch) {
  const n = numeroDe(ch); if (!n) throw Object.assign(new Error(), { aviso: `O Windows não escreve "${ch}" por este método. Só valem os caracteres da tabela dele, como letras acentuadas, símbolos e moedas.` });
  const l = await lerMacros(), ja = l.findIndex((m) => caractereDoMacro(m) === ch && m.repNum === 1 && m.mode < 4);
  if (ja >= 0) return MACRO_BASE + ja;
  const emUso = new Set(Object.values(store.layers).flat(2)), vazios = l.flatMap((m, i) => (m.actions.length ? [] : [i])), i = vazios.find((x) => !emUso.has(MACRO_BASE + x)) ?? vazios[0];
  if (i == null) throw Object.assign(new Error(), { aviso: `Os ${l.length} macros do teclado já estão em uso. Limpe um deles em Macro para usar este caractere.` });
  await gravarMacro(i, { mode: 0, repNum: 1, actions: acoesDe(n) });
  return MACRO_BASE + i;
}

export const GRUPOS = [
  ['Mais usados', 'ºª°§€£¢©®™'], ['Números', '¹²³¼½¾±×÷µ'], ['Pontuação', '–—…•“”‘’«»'], ['Acentos sem espera', '\'"`~^´¨'], ['Letras', 'çÇãÃõÕáéíóúâêôàñ'],
];
const NOMES = { º: 'Ordinal masculino', ª: 'Ordinal feminino', '°': 'Grau', '§': 'Parágrafo', '–': 'Meia-risca', '—': 'Travessão', '´': 'Acento agudo', '`': 'Crase', '^': 'Circunflexo', '¨': 'Trema', '·': 'Ponto médio', µ: 'Micro' };
export const nomeCaractere = (ch) => NOMES[ch] ?? `Caractere ${ch}`;
