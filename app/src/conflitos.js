// Regra do Victor (23/12/2026): com o sticky keys ligado, a função avançada que conflita fica inativa. Medido no simulador da v9:
// 1) END, em qualquer tecla: o firmware põe a tecla na lista sem avisar o sticky (0x08012B7C), e o Shift vale para mais de uma letra;
// 2) qualquer função avançada na própria tecla do modificador: ela não passa pela varredura comum e o sticky dela nunca liga.
// SOCD, RS, DKS, MPT, MT e TGL nas outras teclas funcionam junto. O teclado não tem "inativo": a função sai dele e a cópia fica no navegador.
import { run, log } from './ui.js';
import { store, loadAdvanced } from './store.js';
import { keyName } from './keyboard.js';
import { lerSticky } from './pawsluz.js';
import { lerAvancada, gravarMT } from './taphold.js';
import { gravarSOCD } from './pares.js';
import { toFile, fromFile } from './configfile.js';

const NOMES = ['', 'DKS', 'MPT', 'MT', 'TGL', 'END', 'SOCD', 'RS'], END = 5;
const id = (k) => `${k.row}-${k.col}`;
const codigo = (k) => store.layers[0]?.[k.row]?.[k.col] ?? 0;
const par = (x) => (x.data?.row2 != null ? { row: x.data.row2, col: x.data.col2 } : null);

export const modsSticky = async () => (await lerSticky().catch(() => null))?.mods ?? 0;
// a tecla física é um modificador com sticky ligado?
export const ehSticky = (cod, mods) => cod >= 0xe0 && cod <= 0xe7 && !!(mods & (1 << (cod - 0xe0)));
export const conflita = (x, mods) => !!mods && (x.mode === END || ehSticky(codigo(x), mods) || (!!par(x) && ehSticky(codigo(par(x)), mods)));
export const descreve = (x) => `${NOMES[x.mode] ?? 'Função'} em ${[x, par(x)].filter(Boolean).map((k) => keyName(codigo(k))).join(' e ')}`;

// conflitos gravados no perfil atual; um par conta uma vez
export async function conflitos(mods) {
  if (!mods) return [];
  const vistos = new Set();
  return [...(await loadAdvanced()).values()].filter((x) => {
    if (vistos.has(id(x)) || !conflita(x, mods)) return false;
    if (par(x)) vistos.add(id(par(x)));
    return true;
  });
}

// ---- cópias das funções inativas, por teclado e perfil ----
const chave = () => `inativas-${store.info?.sn ?? store.dev?.productId}-${store.currentConfig}`;
export const inativas = () => { try { return JSON.parse(localStorage.getItem(chave())) || []; } catch { return []; } };
const guardar = (l) => (l.length ? localStorage.setItem(chave(), JSON.stringify(l)) : localStorage.removeItem(chave()));
export const guardarInativas = (l) => { try { guardar(l); } catch {} };
export const esquecerInativas = () => { try { guardar([]); } catch {} };

async function reler({ row, col }) {
  const r = await lerAvancada({ row, col });
  if (store.advanced) r?.mode ? store.advanced.set(`${row}-${col}`, r) : store.advanced.delete(`${row}-${col}`);
  return r;
}

export async function inativar(lista) {
  if (!lista.length) return;
  const teclas = new Set(lista.flatMap((x) => [x, par(x)]).filter(Boolean).map(id));
  guardar([...inativas().filter((x) => !teclas.has(id(x))), ...structuredClone(lista)]); // a cópia vem antes: se não der para guardar, nada é apagado
  for (const x of lista) {
    for (const k of [x, par(x)].filter(Boolean)) {
      await run('setHigherKeyNONE', () => store.kb.setHigherKeyNONE({ row: k.row, col: k.col, mode: 'NONE', data: { mode: 0 } }));
      if ((await reler(k))?.mode) throw new Error(`o teclado não desativou ${descreve(x)}`);
    }
    log(`${descreve(x)}: inativa por causa do sticky keys.`);
  }
}

// devolve ao teclado o que não conflita mais
export async function reativar(mods) {
  const lista = inativas();
  if (!lista.length) return [];
  const adv = await loadAdvanced(), voltaram = [], ficam = [];
  for (const x of lista) {
    if (conflita(x, mods)) { ficam.push(x); continue; }
    if ([x, par(x)].filter(Boolean).some((k) => adv.has(id(k)))) { log(`${descreve(x)} não voltou: a tecla já tem outra função.`); continue; }
    const [nome, dados] = fromFile(toFile(x), { row: x.row, col: x.col });
    try {
      if (nome === 'MT') await gravarMT(dados);
      else if (nome === 'SOCD') await gravarSOCD(dados);
      else await run(`setHigherKey${nome}`, () => store.kb[`setHigherKey${nome}`](dados));
      const r = await reler(x);
      if (par(x)) await reler(par(x));
      if (r?.mode !== x.mode) throw new Error('o teclado não confirmou');
      voltaram.push(x); log(`${descreve(x)}: ativa de novo.`);
    } catch (e) { ficam.push(x); log(`✗ ${descreve(x)} não voltou: ${e?.message || e}`); }
  }
  guardar(ficam);
  return voltaram;
}
