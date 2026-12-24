// Funções que uma tecla pode ter nos teclados do qmk.top: 4 bytes [tipo, x, y, z]. Lista, nomes e a janela de escolha.
import { h } from './ui.js';
import { keyName, MODS } from './keyboard.js';
import { fullKeyboard } from './keypicker.js';
import { MACROS, hexa } from './v3.js';

const midia = (c) => [3, 0, c & 255, c >> 8];
export const NADA = [0, 0, 0, 0], tecla = (c) => [0, 0, c, 0];
const MIDIA = [['Play', 0xcd], ['Próxima', 0xb5], ['Anterior', 0xb6], ['Stop', 0xb7], ['Mudo', 0xe2], ['Vol+', 0xe9], ['Vol-', 0xea], ['Player', 0x183], ['E-mail', 0x18a], ['Calculadora', 0x192], ['Arquivos', 0x194], ['Buscar', 0x221], ['Navegador', 0x223], ['Brilho +', 0x6f], ['Brilho -', 0x70]].map(([n, c]) => [n, midia(c)]);
const MOUSE = [['Clique esq.', 240, 0], ['Clique dir.', 241, 0], ['Clique do meio', 242, 0], ['Voltar', 243, 0], ['Avançar', 244, 0], ['Mouse ←', 246, 251], ['Mouse →', 246, 5], ['Mouse ↑', 247, 251], ['Mouse ↓', 247, 5], ['Roda +', 245, 1], ['Roda -', 245, 255]].map(([n, y, z]) => [n, [1, 0, y, z]]);
const ESPECIAIS = [['Fn', [10, 1, 0, 0]], ['Nenhuma', NADA]];
const MODOS_MACRO = ['Um toque: executa', 'Um toque: repete sem parar; outro toque para', 'Segurar: repete; soltar para'];
const NOMES = new Map([...MIDIA, ...MOUSE, ESPECIAIS[0], ['Mídia', midia(0x283)]].map(([n, v]) => [hexa(v), n]));

export function nomeV3(s) {
  if (!s || s.every((x) => !x)) return '';
  const [tipo, ...l] = s, n = NOMES.get(hexa(s));
  if (n) return n;
  if (tipo === 0) return l.filter(Boolean).map((u) => (u >= 224 && u <= 231 && l.filter(Boolean).length > 1 ? MODS[(u - 224) % 4][1] : keyName(u))).join('+');
  if (tipo === 9) return `Macro ${l[1] + 1}`;
  return hexa(s); // função que ainda não sabemos o nome: mostra os bytes
}
// o teclado guarda até três códigos por tecla: modificadores primeiro, a tecla por último
export function atalho(mods, c) { const l = [...[0, 1, 2, 3].filter((i) => mods >> i & 1).map((i) => 224 + i), c]; return l.length > 3 ? null : [0, ...(l.length === 1 ? [0, c, 0] : [...l, 0].slice(0, 3))]; }

const CATS = ['Combinações', 'Mídia', 'Mouse', 'Especial', 'Macros'];
let cat = 0, mods = 0, modoMacro = 0; // a escolha continua quando a tela é refeita
export function listaFuncoes(ao, { quais = [0, 1, 2, 3, 4], juntas = false } = {}) {
  const el = h('div', { class: juntas ? 'content-av picker v3-lista' : 'content-av' });
  const grade = (l) => h('div', { class: 'keygrid' }, l.map(([n, v]) => h('button', { class: 'keybtn', 'data-v': hexa(v), onClick: () => ao(v) }, n)));
  const desenha = () => {
    if (juntas && !quais.includes(0)) return el.replaceChildren(...quais.map((i) => h('div', { class: 'v3-funcoes' }, h('h3', {}, CATS[i]), grade([, MIDIA, MOUSE, ESPECIAIS][i]))));
    const c = quais.includes(cat) ? cat : quais[0];
    el.replaceChildren(quais.length < 2 ? '' : h('div', { class: 'row tight v1-listas' }, quais.map((i) => h('button', { class: 'ghost' + (i === c ? ' on' : ''), onClick: () => { cat = i; desenha(); } }, CATS[i]))),
      ...(c === 0 ? [h('div', { class: 'row tight combine' }, MODS.map(([bit, n]) => h('button', { class: 'ghost' + (mods & bit ? ' on' : ''), onClick: () => { mods ^= bit; desenha(); } }, n)), h('span', { class: 'muted' }, '+ clique na tecla abaixo')),
          h('p', { class: 'muted small center' }, 'Sem modificador, vale a tecla sozinha. Cabem até três teclas ao todo.'),
          fullKeyboard((k) => { const v = atalho(mods, k); if (v) ao(v); else alert('Estes teclados aceitam até três teclas por combinação.'); }, juntas ? undefined : 42)]
        : c === 1 ? [grade(MIDIA)] : c === 2 ? [grade(MOUSE)] : c === 3 ? [grade(ESPECIAIS)]
        : [h('div', { class: 'row tight v1-listas' }, MODOS_MACRO.map((n, i) => h('button', { class: 'ghost' + (i === modoMacro ? ' on' : ''), onClick: () => { modoMacro = i; desenha(); } }, n))), grade(Array.from({ length: MACROS }, (_, i) => [`Macro ${i + 1}`, [9, modoMacro, i, 0]]))]));
  };
  desenha();
  return el;
}
export function escolherFuncao(titulo) {
  return new Promise((ok) => {
    let r = null;
    const dlg = h('dialog', { class: 'dlg' }, h('div', { class: 'picker-head' }, h('h3', {}, titulo), h('div', { class: 'row tight' }, h('button', { class: 'ghost', onClick: () => { r = NADA; dlg.close(); } }, 'Nenhuma'), h('button', { class: 'ghost', onClick: () => dlg.close() }, 'Fechar'))),
      listaFuncoes((v) => { r = v; dlg.close(); }));
    dlg.addEventListener('close', () => { dlg.remove(); ok(r); });
    document.body.append(dlg); dlg.showModal();
  });
}
