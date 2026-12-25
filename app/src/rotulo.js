// O que cada tecla é e faz: nome no desenho e texto do balão.
// Com MT na camada principal, o nome é o do toque (pedido do Victor, 23/12/2026: Caps com MT em cima, e não o Fn1 que ficou por baixo).
import { store } from './store.js';
import { keyMap } from './keymap.js';
import { keyName, isCombine } from './keyboard.js';
import { nomeSaida as saidaTecla } from './caracteres.js';
import { caractereDoCodigo } from './macrosv2.js';
import { nomeCaractere } from './altcode.js';

export const NOMES_MODO = ['', 'DKS', 'MPT', 'MT', 'TGL', 'END', 'SOCD', 'RS'];
const MT = 3;
const nomeSaida = (c) => caractereDoCodigo(c) || saidaTecla(c); // macro que escreve um caractere aparece como o caractere
const codigo = (k, camada) => store.layers[camada]?.[k.row]?.[k.col];
export const avancada = (k, camada = 0) => (camada === 0 ? store.advanced?.get(`${k.row}-${k.col}`) : null) ?? null;
export const mtDe = (k, camada = 0) => { const a = avancada(k, camada); return a?.mode === MT && a.data?.kcs?.[0] ? a : null; };
export function rotulo(k, camada = 0) {
  const mt = mtDe(k, camada);
  if (mt && mt.data.kcs[0] >= 0xf110 && mt.data.kcs[0] < 0xf130) return `Fn${mt.data.kcs[0] & 15}`; // o modo vai na etiqueta
  return mt ? nomeSaida(mt.data.kcs[0]) : caractereDoCodigo(codigo(k, camada)) || keyName(codigo(k, camada));
}
export const resumoMT = (d) => [['toque', d.kcs[0]], ['segurar', d.kcs[1]], ['duplo', d.duplo]].filter(([, c]) => c).map(([n, c]) => `${n} ${nomeSaida(c)}`).join(' · ');

const LUZ = ['Troca o efeito da luz', 'Troca a cor da luz', 'Aumenta o brilho da luz', 'Diminui o brilho da luz', 'Acelera o efeito da luz', 'Desacelera o efeito da luz', 'Volta ao efeito anterior', 'Liga ou desliga a luz', 'Inverte o sentido do efeito'];
const TEXTO = {
  0: 'Sem função', 1: 'Transparente: usa a função da camada anterior (Fn3 → Fn2 → Fn1 → principal)',
  0x39: 'Caps Lock', 0x2a: 'Apaga para trás', 0x4c: 'Apaga para a frente', 0x46: 'Captura a tela', 0x65: 'Menu de contexto',
  0xe0: 'Ctrl esquerdo', 0xe1: 'Shift esquerdo', 0xe2: 'Alt esquerdo', 0xe3: 'Windows esquerdo', 0xe4: 'Ctrl direito', 0xe5: 'Shift direito', 0xe6: 'Alt direito', 0xe7: 'Windows direito',
  0xf100: 'Volta à camada principal', 0xf101: 'Abre a camada Fn1', 0xf102: 'Abre a camada Fn2', 0xf103: 'Abre a camada Fn3',
  0x1152: 'Mission Control do macOS', 0x1329: 'Gerenciador de Tarefas do Windows', 0x1807: 'Mostra a área de trabalho', 0x1808: 'Explorador de Arquivos', 0x1815: 'Executar do Windows',
  0x206f: 'Aumenta o brilho da tela', 0x2070: 'Diminui o brilho da tela', 0x20b5: 'Próxima faixa', 0x20b6: 'Faixa anterior', 0x20b7: 'Para a reprodução', 0x20cd: 'Reproduz ou pausa', 0x20e2: 'Tira ou devolve o som', 0x20e9: 'Aumenta o volume', 0x20ea: 'Diminui o volume',
  0x2183: 'Abre o player de música', 0x218a: 'Abre o e-mail', 0x2192: 'Abre a calculadora', 0x2194: 'Abre o Meu Computador', 0x2223: 'Abre o navegador',
  0x4000: 'Solta os botões do mouse', 0x4100: 'Clique esquerdo', 0x4200: 'Clique direito', 0x4300: 'Clique do meio', 0x4400: 'Botão Avançar do mouse', 0x4500: 'Botão Voltar do mouse', 0x4600: 'Move o cursor para a esquerda', 0x4700: 'Move o cursor para a direita', 0x4800: 'Move o cursor para cima', 0x4900: 'Move o cursor para baixo', 0x4a01: 'Rola para cima', 0x4b01: 'Rola para baixo',
  0xf200: 'Restaura o padrão de fábrica (segurar)', 0xf201: 'Muda para o layout Windows (segurar)', 0xf202: 'Muda para o layout Mac (segurar)', 0xf203: 'Calibra as teclas (segurar)', 0xf209: 'Trava a tecla Windows',
};
export function descricao(c) {
  if (c == null || c < 0) return '';
  if (TEXTO[c]) return TEXTO[c];
  if (c >= 0xf205 && c <= 0xf208) return `Entra no perfil ${store.configs?.[c - 0xf205]?.name ?? c - 0xf204}`;
  if (c >= 0xf300 && c < 0xf340 && LUZ[c & 15]) return LUZ[c & 15];
  if (caractereDoCodigo(c)) return `Escreve ${nomeCaractere(caractereDoCodigo(c))}, pela macro M${c - 0xf500}`;
  if (c >= 0xf500 && c <= 0xf50f) return `Executa a macro M${c - 0xf500}`;
  if (isCombine(c)) { const n = nomeSaida(c); return n !== keyName(c) ? `Caractere ${n}` : `Atalho ${n}`; }
  return keyMap[c] ? `Tecla ${keyMap[c].n}` : keyName(c);
}

// no MT, [ é o caractere, não a tecla "[ {"
const FN_TOQUE = { 0xf110: 'vale só para a próxima tecla', 0xf120: 'liga a camada; outro toque volta' }, FN_MODO = { 0xf110: 'One-shot', 0xf120: 'Toggle' };
const saida = (c) => (FN_TOQUE[c & 0xfff0] ? `Fn${c & 15}: ${FN_TOQUE[c & 0xfff0]}` : ''
) ||  (caractereDoCodigo(c) ? descricao(c) : nomeSaida(c) !== keyName(c) ? `Caractere ${nomeSaida(c)}` : descricao(c));

// balão de uma tecla do desenho: { titulo, linhas: [[nome, texto]] }
export function dicaTecla(k, camada = 0, sticky = false) {
  const a = avancada(k, camada), d = a?.data, linhas = [];
  const nome = (r, c) => keyName(store.layers[0]?.[r]?.[c]);
  const soFn = mtDe(k, camada) && !d.kcs[1] && !d.duplo && FN_MODO[d.kcs[0] & 0xfff0]; // tecla só Fn, com um modo
  if (soFn) return { titulo: `${rotulo(k, camada)} · ${soFn}`, linhas: [['', FN_TOQUE[d.kcs[0] & 0xfff0]]] };
  if (mtDe(k, camada)) {
    linhas.push(['Ao tocar', saida(d.kcs[0])]);
    if (d.kcs[1]) linhas.push(['Ao segurar', d.kcs[1] > 0xf100 && d.kcs[1] < 0xf104 ? `Abre a camada Fn${d.kcs[1] & 15} (momentary)` : saida(d.kcs[1])], ['Conta como segurar', `${d.time} ms`]);
    if (d.duplo) linhas.push(['Toque duplo', saida(d.duplo)]);
  } else if (a && d) {
    if (d.row2 != null) linhas.push(['Par', `${nome(k.row, k.col)} ↔ ${nome(d.row2, d.col2)}`]);
    else linhas.push(['Teclas', [d.kcs].flat().filter(Boolean).map(keyName).join(' / ')]);
  } else linhas.push(['', descricao(codigo(k, camada))]);
  if (sticky) linhas.push(['Sticky', 'um toque vale para a próxima tecla']);
  return { titulo: [rotulo(k, camada).trim(), a ? NOMES_MODO[a.mode] : ''].filter(Boolean).join(' · '), linhas };
}
