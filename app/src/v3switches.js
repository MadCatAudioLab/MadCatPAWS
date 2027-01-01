// MonsGeek FUN60 Pro com o firmware MadCatPAWS v6: até dois switches da lista da família v2, além da curva de fábrica (D7 17 e 18 em v3.js). O firmware monta a curva com o curso e o coeficiente.
// Cada tecla usa a curva de fábrica (0), a vaga A (6) ou a vaga B (7). Vale para os quatro perfis. De fábrica, os seis modelos do hub têm a mesma curva neste teclado: escolher entre eles não muda nada.
import { h, log } from './ui.js';
import { listaV2 } from './switches.js';
import { COL } from './v3.js';

const VAGAS = [6, 7], LETRA = ['A', 'B'];
let grupos = null, busca = '';
const lista = () => (grupos ??= listaV2()), igual = (x, y) => !!x && !!y && x.id === y.id && x.curso === y.curso && x.coef === y.coef;
export const ehVaga = (n) => VAGAS.includes(n), nomeVaga = (s) => (s ? lista().flatMap((b) => b.items).find((x) => x.axisV2Id === s.id)?.name ?? `Switch ${s.id}` : 'vaga livre');
export const vagaValida = (v) => v === null || (!!v && [v.id, v.curso, v.coef].every(Number.isInteger) && v.id > 0 && v.id < 65536 && v.curso >= 2000 && v.curso <= 4500 && v.coef >= 2000 && v.coef <= 60000);

export function painelSwitchesPatch({ t, d, sel, mudar, redesenhar, recolorir }) {
  const S = d.col[COL.switches], V = d.vagas, atual = sel.length ? S[sel.at(-1)] : null, usam = (n) => d.lugares.filter((k) => S[k] === n);
  const por = async (teclas, n) => { const l = teclas.map((k) => [COL.switches, k, n]); await t.gravarColunas(l); for (const [, k] of l) S[k] = n; };
  const aplicar = (n) => mudar(`switch ${n} em ${sel.join(' ')}`, async () => { await por(sel, n); log('Switch trocado. Refaça a calibração.'); redesenhar(); });
  const escolher = (x) => {
    const novo = { id: x.axisV2Id, curso: x.axisRangeMax, coef: x.axisCoefficient }; let v = V.findIndex((s) => igual(s, novo));
    if (v < 0) v = V.findIndex((s, i) => !s || !usam(VAGAS[i]).some((k) => !sel.includes(k))); // vaga livre, ou usada só pelas teclas escolhidas
    if (v < 0) return alert(`O teclado guarda dois switches por vez, e os dois estão em uso: ${V.map((s, i) => `${nomeVaga(s)} (${usam(VAGAS[i]).length} teclas)`).join(' e ')}. Passe as teclas de um deles para outro switch antes.`);
    return mudar(`switch ${x.name} na vaga ${LETRA[v]}, teclas ${sel.join(' ')}`, async () => { if (!igual(V[v], novo)) V[v] = await t.gravarVaga(v, novo); await por(sel, VAGAS[v]); log('Switch trocado. Refaça a calibração.'); redesenhar(); });
  };
  const opcoes = [[0, 'Curva de fábrica', 'A que veio no teclado'], ...V.flatMap((s, i) => (s ? [[VAGAS[i], nomeVaga(s), `${s.curso / 1000} mm · ${usam(VAGAS[i]).length} teclas`]] : []))];
  const caixa = h('div', { class: 'v3-sw-lista' }), filtro = h('input', { type: 'text', style: { width: '260px' }, placeholder: 'Buscar switch', value: busca, 'aria-label': 'Buscar switch', onInput: () => { busca = filtro.value; mostrar(); } });
  const mostrar = () => { const q = busca.trim().toLowerCase(); caixa.replaceChildren(...lista().map((b) => [b.brand, b.items.filter((x) => !q || `${x.name} ${x.zh ?? ''} ${b.brand}`.toLowerCase().includes(q))]).filter(([, l]) => l.length).map(([marca, l]) => h('div', {}, h('h4', {}, marca), h('div', { class: 'keygrid v3-switches' }, l.map((x) => h('button', { class: 'keybtn' + (ehVaga(atual) && V[atual - 6]?.id === x.axisV2Id ? ' on' : ''), 'data-sw-lista': x.axisV2Id, title: `${x.axisRangeMax / 1000} mm`, onClick: () => escolher(x) }, x.name)))))); };
  mostrar();
  return h('div', { class: 'content-av' },
    h('p', { class: 'muted small center' }, 'Troque só se você trocou o switch. O teclado guarda até dois modelos da lista, para os quatro perfis. Depois de trocar, refaça a calibração.'),
    h('div', { class: 'keygrid v3-switches' }, opcoes.map(([n, nome, nota]) => h('button', { class: 'keybtn' + (n === atual || (n === 0 && atual != null && atual < 6) ? ' on' : ''), 'data-sw': n, title: nota, onClick: () => aplicar(n) }, nome))), h('div', { class: 'row-center' }, filtro), caixa);
}
