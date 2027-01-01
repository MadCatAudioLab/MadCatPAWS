// Funções que uma tecla pode ter nos teclados do qmk.top: 4 bytes [tipo, x, y, z]. Lista, nomes e a janela de escolha.
import { h } from './ui.js';
import { keyName, MODS } from './keyboard.js';
import { fullKeyboard } from './keypicker.js';
import { fullKeyboardLayout } from './fullkeyboard.js';
import { MACROS, hexa } from './v3.js';
import { tr } from './i18n.js';

const midia = (c) => [3, 0, c & 255, c >> 8];
// firmware MadCatPAWS do FUN60: 0a 01 L M. L = 0 Fn1 (o código da tecla Fn que já vem no teclado), 1 Fn2, 2 Fn3; M = 0 momentary, 1 one-shot, 2 toggle. No oficial, todas agem como a Fn
let patch = false, semMac = false; export const usarPatch = (v, mac = false) => { patch = !!v; semMac = mac; };
export const MODOS_FN = ['Momentary', 'One-shot', 'Toggle'], CAMADAS = [1, 2, 3], codigoFn = (n, modo = 0) => [10, 1, n - 1, modo];
export const fnDe = (s) => (patch && ehFn(s) ? (s[2] <= 2 && s[3] <= 2 ? { n: s[2] + 1, modo: s[3] } : { n: 1, modo: 0 }) : null); // qual Fn, com o modo
export const NADA = [0, 0, 0, 0], tecla = (c) => [0, 0, c, 0];
const MIDIA = [['Play', 0xcd], ['Próxima', 0xb5], ['Anterior', 0xb6], ['Stop', 0xb7], ['Mudo', 0xe2], ['Vol+', 0xe9], ['Vol-', 0xea], ['Player', 0x183], ['E-mail', 0x18a], ['Calculadora', 0x192], ['Arquivos', 0x194], ['Buscar', 0x221], ['Navegador', 0x223], ['Brilho +', 0x6f], ['Brilho -', 0x70]].map(([n, c]) => [n, midia(c)]);
const MOUSE = [['Clique esq.', 240, 0], ['Clique dir.', 241, 0], ['Clique do meio', 242, 0], ['Voltar', 243, 0], ['Avançar', 244, 0], ['Mouse ←', 246, 251], ['Mouse →', 246, 5], ['Mouse ↑', 247, 251], ['Mouse ↓', 247, 5], ['Roda +', 245, 1], ['Roda -', 245, 255]].map(([n, y, z]) => [n, [1, 0, y, z]]);
const ESPECIAIS = [['Fn', [10, 1, 0, 0]], ['Nenhuma', NADA]];
// numa camada Fn, a tecla vazia (0) vale a da camada anterior, o △ do MK60; a que não faz nada é 0a 0b, que o nosso firmware ignora
export const EM_BRANCO = [10, 11, 0, 0];
const ESPECIAIS_PATCH = [['Sem função', NADA], ...CAMADAS.map((n) => [`Fn${n}`, codigoFn(n)])]; // o modo se escolhe no quadro Modo da Fn
const ESPECIAIS_FN = [['Sem função', EM_BRANCO], ['△', NADA], ...ESPECIAIS_PATCH.slice(1)];
const ESPECIAIS_MT = [...ESPECIAIS_PATCH, ...[1, 2].flatMap((m) => CAMADAS.map((n) => [`Fn${n} ${MODOS_FN[m]}`, codigoFn(n, m)]))]; // no tap/hold não há quadro: o modo vai na própria função
// trocar de perfil pela tecla: o site não oferece, mas o teclado traz de fábrica na Fn (G84 HE: Z X C V; o Victor confirmou Fn+X = perfil 2)
const WINMAC = [10, 5, 3, 0]; // FUN60 Pro, Fn+O de fábrica: segurar 3 s troca o sistema (lido no firmware e visto no simulador). O Ultra tem uma chave física
const PERFIS = [...[0, 1, 2, 3].map((n) => [`Perfil ${n + 1}`, [8, 0, 4, n]]), ['Perfil +', [8, 0, 1, 0]], ['Perfil -', [8, 0, 2, 0]], ['Trocar perfil', [8, 0, 3, 0]]];
const MODOS_MACRO = ['Um toque: executa', 'Um toque: repete sem parar; outro toque para', 'Segurar: repete; soltar para'];
// funções do próprio teclado, que vêm de fábrica na camada Fn: [bytes, nome curto, explicação]. Nomes: tabela pública do sharkfin; as do G84 HE batem com o manual dele.
// 0a = teclado · 0d = luz · 0e = conexão. Servem em qualquer tecla e camada (Victor, G84 HE, 24/12/2026: o firmware grava e executa)
const DO_TECLADO = [
  [[10, 2, 0, 0], 'Reset', 'Restaura o teclado para o padrão de fábrica'], [[10, 3, 0, 0], 'Trava Win', 'Trava e destrava a tecla Win'], [[10, 6, 0, 0], 'Escritório / jogo'], [[10, 7, 0, 0], 'Trava teclado'], [[10, 8, 0, 0], 'Bateria', 'Mostra a carga da bateria'],
  [[10, 9, 0, 0], 'Liga luz', 'Liga e desliga a luz'], [[10, 10, 0, 0], 'WASD / setas', 'Troca WASD com as setas'], [[10, 11, 0, 0], 'Matriz Fn'], [[10, 12, 0, 0], 'Economia', 'Economia de energia: liga e desliga a luz'], [[10, 13, 0, 0], 'Trava Fn'], [[10, 14, 0, 0], 'Função da roda'], [[10, 15, 0, 0], 'Troca Caps'], [[10, 17, 0, 0], 'Luz do Caps'],
  [[10, 18, 0, 0], 'Desligar'], [[10, 19, 0, 0], 'Troca Fn'], [[10, 20, 0, 0], 'Alt+Tab'], [[10, 21, 0, 0], 'Idioma'], [[10, 22, 0, 0], 'Luz de carga'],
  [[13, 0, 0, 0], 'Liga luz', 'Liga e desliga a luz'], [[13, 1, 0, 0], 'Efeito', 'Troca o efeito de luz'], [[13, 1, 1, 0], 'Efeito +'], [[13, 1, 2, 0], 'Efeito -'], [[13, 2, 0, 0], 'Brilho luz'], [[13, 2, 1, 0], 'Luz +', 'Aumenta o brilho da luz'], [[13, 2, 2, 0], 'Luz -', 'Diminui o brilho da luz'],
  [[13, 3, 0, 0], 'Veloc.', 'Troca a velocidade do efeito'], [[13, 3, 1, 0], 'Veloc. +', 'Aumenta a velocidade do efeito'], [[13, 3, 2, 0], 'Veloc. -', 'Diminui a velocidade do efeito'], [[13, 5, 0, 0], 'Sentido', 'Troca o sentido do efeito'], [[13, 5, 0, 1], 'Sentido →'], [[13, 5, 0, 2], 'Sentido ←'],
  [[13, 5, 1, 0], 'Cor', 'Troca a cor da luz'], [[13, 5, 1, 2], 'Branco'], [[13, 5, 1, 3], 'Cor +'], [[13, 5, 1, 4], 'Cor -'], [[13, 6, 128, 0], 'Cor por tecla'],
  [[13, 8, 0, 0], 'Luz lateral', 'Troca o efeito da luz lateral'], [[13, 8, 1, 0], 'Brilho lateral'], [[13, 8, 2, 0], 'Veloc. lateral'], [[13, 8, 3, 0], 'Cor lateral'],
  ...[0, 1, 2, 3, 4].map((n) => [[14, 0, n, 0], `BT ${n + 1}`, `Bluetooth, aparelho ${n + 1}`]), [[14, 0, 5, 0], '2.4G', 'Conexão pelo receptor 2.4G'], [[14, 0, 6, 0], 'Cabo', 'Conexão pelo cabo'], [[14, 0, 255, 0], 'Conexão', 'Troca o tipo de conexão'], [[14, 1, 0, 0], 'Parear 2.4G'], [[14, 1, 1, 0], 'Parear BT'],
];
const NOMES = new Map([...MIDIA, ...MOUSE, ESPECIAIS[0], ['Mídia', midia(0x283)], ...PERFIS, ...DO_TECLADO.map(([v, n]) => [n, v])].map(([n, v]) => [hexa(v), n]));
const EXPLICA_PATCH = new Map([...CAMADAS.flatMap((n) => [[codigoFn(n), `A camada Fn${n} vale enquanto você segura a tecla`], [codigoFn(n, 1), `Só a próxima tecla sai da camada Fn${n}`], [codigoFn(n, 2), `Um toque liga a camada Fn${n}, outro desliga`]]),
  [EM_BRANCO, 'Sem função'], [NADA, 'Sem função'], [WINMAC, 'Segure por uns 3 segundos para trocar entre Windows e Mac']].map(([v, e]) => [hexa(v), e]));
const EXPLICA = new Map(DO_TECLADO.filter((x) => x[2]).map(([v, , e]) => [hexa(v), e]));
const COMUNS = [0, 1, 2, 3, 4, 8, 9]; // tecla, mouse, energia do computador, mídia, roda, perfil e macro. O resto é função do próprio teclado
const doTipo = (n) => DO_TECLADO.filter(([v]) => v[0] === n).map(([v, nome]) => [nome, v]);
let lateral = true; export const usarLateral = (v) => { lateral = v; }; // sem luz lateral, as funções dela saem das listas
const LUZ_TODA = doTipo(13), daLuz = () => LUZ_TODA.filter(([, v]) => lateral || v[1] !== 8), CONEXAO = doTipo(14), TECLADO = doTipo(10);
export const ehFn = (s) => !!s && s[0] === 10 && s[1] === 1;
const explica = (v) => (patch && EXPLICA_PATCH.get(hexa(v))) || EXPLICA.get(hexa(v));
const doTeclado = (s) => !!s && !COMUNS.includes(s[0]) && !ehFn(s);
// o que perguntar antes de pôr a função; null = nada
export function cuidado(s) {
  if (hexa(s) === '0a020000') return 'Reset apaga todas as suas mudanças no teclado, em todos os perfis. Um toque nesta tecla pode bastar. Colocar mesmo assim?';
  return s[0] === 10 && [7, 13, 18].includes(s[1]) ? 'Esta função pode travar ou desligar o teclado, e ainda não foi testada. Se travar, desconecte o cabo e conecte de novo; se continuar, troque a função pelo app. Colocar mesmo assim?' : null;
}
export const explicaV3 = (s) => explica(s) ?? nomeV3(s);

export function nomeV3(s) {
  if (!s || s.every((x) => !x)) return '';
  if (patch && hexa(s) === hexa(EM_BRANCO)) return '';
  if (ehFn(s)) return fnDe(s) ? `Fn${fnDe(s).n}` : 'Fn';
  const [tipo, ...l] = s, n = NOMES.get(hexa(s));
  if (n) return n;
  if (hexa(s) === hexa(WINMAC)) return 'Win/Mac';
  if (tipo === 0) return l.filter(Boolean).map((u) => (u >= 224 && u <= 231 && l.filter(Boolean).length > 1 ? MODS[(u - 224) % 4][1] : keyName(u))).join('+');
  if (tipo === 9) return `Macro ${l[1] + 1}`;
  return doTeclado(s) ? 'Sistema' : hexa(s); // função que ainda não sabemos o nome; os bytes ficam no balão
}
// o teclado guarda até três códigos por tecla: modificadores primeiro, a tecla por último
export function atalho(mods, c) { const l = [...[0, 1, 2, 3].filter((i) => mods >> i & 1).map((i) => 224 + i), c]; return l.length > 3 ? null : [0, ...(l.length === 1 ? [0, c, 0] : [...l, 0].slice(0, 3))]; }

// o que um item das listas põe na tecla (arrastar): botão com data-v (os 4 bytes) ou tecla do teclado de escolha, com os modificadores marcados. null = passa de três teclas
export const doItem = (el) => (el.dataset.v ? el.dataset.v.match(/../g).map((x) => parseInt(x, 16)) : atalho(comMods ? mods : 0, +el.dataset.code));
export const PASSOU = 'Estes teclados aceitam até três teclas por combinação.';

const CATS = ['Combinações', 'Mídia', 'Mouse', 'Especial', 'Macros', 'Perfis', 'Luz', 'Conexão', 'Teclado'];
let cat = 0, mods = 0, modoMacro = 0, busca = '', comMods = true;
const especiais = () => (patch ? ESPECIAIS_MT : ESPECIAIS);
const doTecladoLista = () => (patch ? TECLADO.filter(([, v]) => [2, 3, 8, 9, 10, 12].includes(v[1])) : TECLADO); // com o patch, só as que o firmware do FUN60 executa (lido na tabela dele; Matriz Fn e Trava Fn perderam o efeito)
// // a escolha continua quando a tela é refeita
export function listaFuncoes(ao, { quais = [0, 1, 2, 3, 4], juntas = false } = {}) {
  const el = h('div', { class: juntas ? 'content-av picker v3-lista' : 'content-av' }); comMods = true;
  const grade = (l) => h('div', { class: 'keygrid' }, l.map(([n, v]) => h('button', { class: 'keybtn', 'data-v': hexa(v), title: explica(v) ?? '', 'aria-label': n, onClick: () => ao(v) }, patch && v === NADA ? '\u00a0' : n))); // com o patch, a tecla vazia fica em branco, como na Sparklink
  const desenha = () => {
    if (juntas && !quais.includes(0)) {
      const q = busca.trim().toLowerCase(), grupos = quais.map((i) => [CATS[i], [, MIDIA, MOUSE, especiais(), , PERFIS, daLuz(), CONEXAO, doTecladoLista()][i].filter(([n, v]) => !q || `${n} ${tr(n)} ${explica(v) ?? ''} ${tr(explica(v) ?? '')}`.toLowerCase().includes(q))]).filter(([, l]) => l.length);
      const l = grupos.length ? grupos.map(([n, x]) => h('div', { class: 'v3-funcoes' }, h('h3', {}, n), grade(x))) : [h('p', { class: 'muted center' }, 'Nenhuma função com esse nome.')];
      return el.replaceChildren(...l);
    }
    const c = quais.includes(cat) ? cat : quais[0];
    el.replaceChildren(quais.length < 2 ? '' : h('div', { class: 'row tight v1-listas' }, quais.map((i) => h('button', { class: 'ghost' + (i === c ? ' on' : ''), onClick: () => { cat = i; desenha(); } }, CATS[i]))),
      ...(c === 0 ? [h('div', { class: 'row tight combine' }, MODS.map(([bit, n]) => h('button', { class: 'ghost' + (mods & bit ? ' on' : ''), onClick: () => { mods ^= bit; desenha(); } }, n)), h('span', { class: 'muted' }, '+ clique na tecla abaixo')),
          h('p', { class: 'muted small center' }, 'Sem modificador, vale a tecla sozinha. Cabem até três teclas ao todo.'),
          fullKeyboard((k) => { const v = atalho(mods, k); if (v) ao(v); else alert(PASSOU); }, juntas ? undefined : 42)]
        : c === 1 ? [grade(MIDIA)] : c === 2 ? [grade(MOUSE)] : c === 3 ? [grade(especiais())]
        : [h('div', { class: 'row tight v1-listas' }, MODOS_MACRO.map((n, i) => h('button', { class: 'ghost' + (i === modoMacro ? ' on' : ''), onClick: () => { modoMacro = i; desenha(); } }, n))), grade(Array.from({ length: MACROS }, (_, i) => [`Macro ${i + 1}`, [9, modoMacro, i, 0]]))]));
  };
  desenha();
  return el;
}
// com o firmware MadCatPAWS: as categorias da aba Teclas do MK60, na mesma ordem (Victor, 27/12/2026). Caracteres e Macros têm tela própria
const DO_PATCH = { especial: (semFio, fn) => [['Especial', fn ? ESPECIAIS_FN : ESPECIAIS_PATCH]], 'm-usar': () => MODOS_MACRO.map((n, i) => [n, Array.from({ length: MACROS }, (_, k) => [`Macro ${k + 1}`, [9, i, k, 0]])]), midia: () => [['Mídia', MIDIA]], 'f-luz': () => [['Iluminação', [['Liga luz', [10, 9, 0, 0]], ...daLuz().filter(([, v]) => hexa(v) !== '0d000000')]]], controle: (semFio) => [['Perfis', PERFIS], ['Teclado', doTecladoLista().filter(([, v]) => semFio || v[1] !== 8).concat(semFio || semMac ? [] : [['Windows / Mac', WINMAC]])]], conexao: () => [['Conexão', CONEXAO]], mouse: () => [['Mouse', MOUSE]] };
export const abasPatch = (semFio) => [['presets', 'Predefinições'], ['combo', 'Básico'], ['especial', 'Especial'], ['caracteres', 'Caracteres'], ['midia', 'Mídia'], ['f-luz', 'Iluminação'], ['controle', 'Controle'], ...(semFio ? [['conexao', 'Conexão']] : []), ['mouse', 'Mouse'], ['m-usar', 'Macros'], ['combine', 'Combine']];
export function listaPatch(ao, id, { semFio, fn = false, escolhida, abaixo = null }) {
  const el = h('div', { class: 'content-av picker v3-lista' }), aviso = h('span', { class: 'v3-aviso small' + (escolhida ? ' muted' : '') }, escolhida ? 'Clique, ou arraste até uma tecla. No teclado de cima, arraste uma tecla sobre outra para trocar as duas.' : 'Selecione uma tecla no teclado acima, ou arraste uma função até ela.');
  const grade = (l) => h('div', { class: 'keygrid' }, l.map(([n, v]) => h('button', { class: 'keybtn', 'data-v': hexa(v), title: n === '△' ? 'Transparente: usa a função da camada anterior (Fn3 → Fn2 → Fn1 → principal)' : explica(v) ?? '', 'aria-label': n, onClick: () => ao(v) }, n === 'Sem função' ? '\u00a0' : n)));
  const campo = h('input', { type: 'text', placeholder: 'Buscar tecla', 'aria-label': 'Buscar tecla', value: busca, style: { width: '260px' }, onInput: () => { busca = campo.value; desenha(); } });
  const pega = (c) => { const v = atalho(comMods ? mods : 0, c); if (v) ao(v); else alert(PASSOU); };
  function desenha() {
    while (el.children.length > 1) el.lastChild.remove(); // a cabeça fica: trocar o campo tiraria o cursor
    const q = busca.trim().toLowerCase(); comMods = id === 'combine' && !q;
    if (q) {
      const tudo = [...fullKeyboardLayout().map((k) => [keyName(k.code), tecla(k.code)]), ...Object.keys(DO_PATCH).filter((x) => semFio || x !== 'conexao').flatMap((x) => DO_PATCH[x](semFio, fn).flatMap(([, l]) => l))];
      const l = tudo.filter(([n, v]) => `${n} ${tr(n)} ${explica(v) ?? ''} ${tr(explica(v) ?? '')}`.toLowerCase().includes(q));
      return el.append(l.length ? grade(l) : h('p', { class: 'muted center' }, 'Nenhuma função com esse nome.'));
    }
    if (id === 'combo') return el.append(fullKeyboard(pega));
    if (id === 'combine') return el.append(h('div', { class: 'row tight combine' }, MODS.map(([bit, n]) => h('button', { class: 'ghost' + (mods & bit ? ' on' : ''), onClick: () => { mods ^= bit; desenha(); } }, n)), h('span', { class: 'muted' }, '+ clique na tecla abaixo'), h('span', { class: 'muted small' }, 'Cabem até três teclas ao todo.')), fullKeyboard(pega));
    const g = DO_PATCH[id](semFio, fn); el.append(...(g.length > 1 ? g.map(([n, l]) => h('div', { class: 'v3-funcoes' }, h('h3', {}, n), grade(l))) : [grade(g[0][1])]), abaixo ? abaixo() : '');
  }
  el.append(h('div', { class: 'picker-head' }, h('h3', {}, 'Todas as teclas'), aviso, campo)); desenha();
  return el;
}
export function escolherFuncao(titulo) {
  return new Promise((ok) => {
    let r = null;
    const dlg = h('dialog', { class: 'dlg' }, h('div', { class: 'picker-head' }, h('h3', {}, titulo), h('div', { class: 'row tight' }, h('button', { class: 'ghost', onClick: () => { r = NADA; dlg.close(); } }, patch ? 'Sem função' : 'Nenhuma'), h('button', { class: 'ghost', onClick: () => dlg.close() }, 'Fechar'))),
      listaFuncoes((v) => { r = v; dlg.close(); }));
    dlg.addEventListener('close', () => { dlg.remove(); ok(r); });
    document.body.append(dlg); dlg.showModal();
  });
}
