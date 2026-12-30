// Tela dos teclados MADLIONS / FGG (quarta família), na moldura das outras (cascaDe, em main.js) e com os estilos v3-* e v1-*.
// Serve às duas famílias do hub.fgg.com.cn e às da AULA: `t` é TecladoFgg (fgg.js), TecladoArb (arbiter.js, NANO68) TecladoVgn (vgn.js, FLASH68) ou um dos AULA (hero.js, hfd.js, rlw.js, photon.js), com os mesmos métodos. O que um não tem vem null e some da tela.
// O que é só de alguns vem em campos de `t`: grupo (camadas por sistema), perfis, efeitos, lateralNomes, taxas, sonos, tipos, mortaPorTecla, trocas (switch de cada tecla), restaura, recado, listas, fnLista, luzLista e mouseLista (funções que ele aceita), emTeste (listas com aviso de teste), macroModos, filtros, soTeclas, semPaginas, tempoMin.
// Fora de propósito: padrão de fábrica do teclado e, na família do NANO68, gravar firmware.
import { corCurso } from './tema.js';
import { h, dicaSerie, log, stepper, slider, toggle, rgbToHex, hexToRgb } from './ui.js';
import { icon } from './icons.js';
import { arrastavel } from './arrastar.js';
import { pincelLigado, usarPincel, soltarPincel, marcarPincel, notaPincel } from './pincel.js';
import { LAYOUTS, SEM_LETRAS, acharLetras, trocaDe } from './letras.js';
import { rodaV3 } from './v3cor.js';
import { encaixar } from './telav3.js';
import { regua } from './regua.js';
import { escala, ajustaJanela, mudarAjuste } from './escala.js';
import { fullKeyboard } from './keypicker.js';
import { IDIOMAS, idioma, mudarIdioma } from './caracteres.js';
import { codeToHid } from './hidcodes.js';
import { store, ROWS, physicalKeys } from './store.js';
import { desenharModelo } from './v3desenho.js';
import { createKeyboard, keyName, MODS } from './keyboard.js';
import { caractereDa, semEspaco, sequenciaDe } from './altcode.js';
import { quadroCaracteres } from './telacaracteres.js';
import { MODO, BRILHO_MAX, vagaDe as vagaFgg, lerMacro, escreverMacro } from './fgg.js';
import { vagaAv } from './hero.js';
import { painelFirmwareFgg } from './fggfirmware.js';
import { exportarFgg, abrirFgg, aplicarFgg, conferirFgg } from './fggarquivo.js';
import { abrirTodos, exportarTodos, importarTodos, FALHA_TODOS, NOTA_TODOS } from './saida.js';
import { progress } from './configfile.js';

const vagaDe = (c) => vagaFgg(c) ?? vagaAv(c), desvio = (t, tp) => ({ TGL: 1, END: 2 }[tp] ?? 0) * t.vagas;
const TESTADOS = []; // números de modelo confirmados num teclado de verdade (tiram a etiqueta "não testado")
const NOMES = { 0: '', 1: '△', 0x64: '\\ |', 0xa5: 'Desligar', 0xa6: 'Suspender', 0xa7: 'Acordar', 0xa8: 'Mudo', 0xa9: 'Vol+', 0xaa: 'Vol-', 0xab: 'Próxima', 0xac: 'Anterior', 0xad: 'Stop', 0xae: 'Play', 0xaf: 'Player', 0xb1: 'E-mail', 0xb2: 'Calculadora', 0xb3: 'Meu PC', 0xb4: 'Buscar', 0xb5: 'Navegador', 0xb6: 'Voltar', 0xb7: 'Avançar', 0xbd: 'Tela +', 0xbe: 'Tela -', 0xc2: 'Launchpad',
  0xcd: 'Mouse ↑', 0xce: 'Mouse ↓', 0xcf: 'Mouse ←', 0xd0: 'Mouse →', 0xd1: 'Clique esq.', 0xd2: 'Clique dir.', 0xd3: 'Clique do meio', 0xd4: 'Botão 4', 0xd5: 'Botão 5', 0xd9: 'Roda +', 0xda: 'Roda -',
  0x7820: 'Luz', 0x7821: 'Luz modo+', 0x7822: 'Luz modo-', 0x7823: 'Cor +', 0x7824: 'Cor -', 0x7827: 'Luz +', 0x7828: 'Luz -', 0x7829: 'Luz veloc.+', 0x782a: 'Luz veloc.-', 0x7e01: 'WASD ↔ setas', 0x7e02: 'WIN ↔ MAC', 0x7e03: 'Trava Win', 0x7e04: 'NKRO ↔ 6KRO',
  0xb8: 'Parar página', 0xb9: 'Atualizar', 0xba: 'Favoritos', 0xe002: 'Fn2', 0xe003: 'Fn3', 0xe010: 'Principal', 0xf002: 'Trava Win', 0xf003: 'WASD ↔ setas', 0xf004: 'Modo WIN', 0xf005: 'Modo MAC', 0xf006: 'WIN ↔ MAC', 0xf008: 'Reset (segurar)', 0xf010: 'Lateral +', 0xf011: 'Lateral -', 0xf012: 'Lateral veloc.+', 0xf013: 'Lateral veloc.-', 0xf014: 'Lateral modo+', 0xf015: 'Lateral modo-', 0xf016: 'Lateral cor+', 0xf017: 'Lateral cor-', 0xf02e: 'Luz modo+', 0xf02f: 'Luz modo-', 0xf030: 'Luz modo', 0xf032: 'Luz +', 0xf033: 'Luz -', 0xf035: 'Luz', 0xf036: 'Luz veloc.+', 0xf037: 'Luz veloc.-', 0xf03c: 'Cor +', 0xf03d: 'Cor -', 0xf0a0: 'NKRO ↔ 6KRO', 0x7c12: 'Todas as cores', 0x7c13: 'Trocar cor', 0x7c14: 'Trocar cor de fundo', 0x7c15: 'Apagar as luzes', 0x7c16: 'Travar teclado', 0x7c0c: 'Lateral cor+', 0x7c0d: 'Lateral cor-', 0x7c0e: 'Trocar perfil', 0x7c0f: 'Abrir o VGN HUB', 0x7c10: 'Luz sentido', 0x7c11: 'Luz ciclo de cores',
  0x7c00: 'Luz modo+', 0x7c01: 'Luz modo-', 0x7c02: 'Luz +', 0x7c03: 'Luz -', 0x7c04: 'Luz veloc.+', 0x7c05: 'Luz veloc.-', 0x7c06: 'Lateral modo+', 0x7c07: 'Lateral modo-', 0x7c08: 'Lateral +', 0x7c09: 'Lateral -', 0x7c0a: 'Lateral veloc.+', 0x7c0b: 'Lateral veloc.-' };
const lista = (de, ate) => Object.keys(NOMES).map(Number).filter((c) => c >= de && c <= ate);
// atalhos prontos, com nome: modificadores << 8 | tecla (1 Ctrl, 2 Shift, 4 Alt, 8 Win), os mesmos códigos do Combine
const ATALHOS = new Map([[0x106, 'Copiar'], [0x119, 'Colar'], [0x11b, 'Recortar'], [0x11d, 'Desfazer'], [0x11c, 'Refazer'], [0x104, 'Selecionar tudo'], [0x116, 'Salvar'], [0x109, 'Procurar'], [0x111, 'Novo'], [0x112, 'Abrir'], [0x113, 'Imprimir'], [0x117, 'Nova aba'], [0x11a, 'Fechar aba'], [0x807, 'Área de trabalho'], [0x80f, 'Bloquear o PC'], [0x43d, 'Fechar janela'], [0x42b, 'Trocar de janela'], [0x82b, 'Visão de tarefas'], [0x329, 'Gerenciador de tarefas'], [0xa16, 'Captura de tela'], [0x808, 'Explorador'], [0x80c, 'Configurações'], [0x815, 'Executar'], [0x837, 'Emojis']]);
const LISTAS = [['Básico'], ['Fn e sistema', [0, 1, 0x5221, 0x5223, 0x7e02, 0x7e03, 0x7e01, 0x7e04]], ['Mídia', lista(0xa5, 0xc2)], ['Iluminação', lista(0x7820, 0x782a)], ['Mouse', lista(0xcd, 0xda)], ['F13 a F24', Array.from({ length: 12 }, (_, i) => 104 + i)], ['Macros'], ['Atalhos', [...ATALHOS.keys()]], ['Combine']];
// família do NANO68: sem "reset" na lista, de propósito
const LISTAS_ARB = LISTAS.map(([n, l]) => (n === 'Fn e sistema' ? [n, [0, 0x5221, 0xe002, 0xe003, 0xe010, 0xf006, 0xf004, 0xf005, 0xf002, 0xf003, 0xf0a0]] : n === 'Iluminação' ? [n, lista(0xf010, 0xf03d)] : n === 'Mídia' ? [n, [...lista(0xa8, 0xb7), 0xb8, 0xb9, 0xba, 0xbd, 0xbe]] : n === 'Mouse' ? [n, lista(0xd1, 0xd5)] : [n, l]));
const LISTAS_HERO = LISTAS.map(([n, l]) => (n === 'Fn e sistema' ? [n, [0, 0x5221, 0xe002, 0x7d00, 0x7d01, 0x7d02, 0xf004, 0xf005, 0xf002]] : n === 'Iluminação' ? [n, lista(0x7c00, 0x7c0b)] : n === 'Mídia' ? [n, [...lista(0xa8, 0xb9), 0xba, 0xbd, 0xbe]] : n === 'Mouse' ? [n, lista(0xd1, 0xd5)] : [n, l]));
const ehCombine = (c) => c >= 0x100 && c < 0x2000;
export const nomeFgg = (c) => {
  if (c == null) return '?';
  const v = vagaDe(c); if (v) return v[0];
  if (c >= 0x7700 && c < 0x77c0) return `M${(c & 63) + 1}${['', ' até outra', ' segurando'][(c - 0x7700) >> 6]}`;
  if (c >= 0x7d00 && c < 0x7d08) return `Perfil ${c - 0x7d00 + 1}`;
  if (c > 0xffff) return 'Especial';
  if (c >= 0x5220 && c < 0x5230) return c === 0x5221 ? 'Fn' : c === 0x5223 ? 'Fn Mac' : `Fn (${c & 15})`;
  if (ehCombine(c)) return [...MODS.filter(([b]) => (c >> 8) & b).map(([, n]) => n), c & 255 ? keyName(c & 255) : ''].filter(Boolean).join('+');
  return NOMES[c] ?? (c < 256 ? keyName(c) : `0x${c.toString(16)}`);
};
const nome = nomeFgg;
// número, nome, usa a cor escolhida, tem velocidade
const EFEITOS = [[0, 'Desligada'], [1, 'Cor por tecla'], [2, 'Cor fixa', 1], [3, 'Foco', 1], [4, 'Arco-íris vertical (parado)', 1], [5, 'Arco-íris horizontal (parado)', 1], [6, 'Respiração', 1, 1], [7, 'Faixa 1', 1, 1], [8, 'Faixa 2', 1, 1], [9, 'Cata-vento 1', 1, 1], [11, 'Cata-vento 2', 1, 1], [13, 'Ciclo de cores', 0, 1], [19, 'Redemoinho 1', 0, 1], [23, 'Redemoinho 2', 0, 1], [25, 'Natal'], [26, 'Respiração colorida', 1, 1], [28, 'Flutuação colorida', 1, 1], [30, 'Chuva digital'], [31, 'Acende ao apertar', 1, 1], [36, 'Cruz ao apertar', 1, 1], [39, 'Arco-íris ao apertar', 0, 1]];
const EFEITOS_ARB = [[0, 'Desligada'], [1, 'Cor por tecla'], [4, 'Cor fixa', 1], [3, 'Escada', 1], [5, 'Respiração', 1, 1], [2, 'Ciclo de cores', 0, 1], [6, 'Flores', 0, 1], ...['Onda', 'Onda vertical', 'Fonte', 'Via Láctea', 'Rotação', 'Maré', 'Mar', 'Ondas ao apertar', 'Ondas ao apertar, fundo aceso', 'Só a tecla', 'Grade', 'Piano', 'Correnteza', 'Chuva', 'Estrelas', 'Fogos', 'Faixa'].map((n, i) => [i + 7, n, 1, 1])];
const LATERAL = ['Desligada', 'Onda', 'Ciclo de cores', 'Cor fixa', 'Respiração'], FASES = ['Descendo, no começo', 'Descendo, no fundo', 'Subindo, no fundo', 'Subindo, no começo'];
const TIPOS = [['SOCD', 'Duas teclas opostas (ex.: A e D): define qual delas vale quando as duas estão pressionadas.'], ['RS', 'Entre duas teclas, vale a que estiver mais funda.'], ['OKS', 'Entre duas teclas, soltar uma aciona a outra: ao soltar o D, por exemplo, o A é acionado.'], ['MT', 'Um toque envia uma função e segurar envia outra.'], ['TGL', 'Um toque mantém a tecla pressionada; outro toque solta.'], ['DKS', 'Até 4 teclas, cada uma ligada em pontos diferentes da descida e da subida.'], ['MPT', 'Até 3 funções na mesma tecla, cada uma em uma profundidade.'], ['END', 'Envia outra tecla ao soltar.']];
const SOCD = ['A última pressionada vence', 'A primeira tecla tem prioridade', 'A segunda tecla tem prioridade', 'Nenhuma das duas é enviada'];
const DUPLAS = ['SOCD', 'RS', 'OKS'], LETRAS = Array.from({ length: 26 }, (_, i) => i + 4), NUMEROS = Array.from({ length: 10 }, (_, i) => i + 30), WASD = [26, 4, 22, 7];
const PAGINAS = [['luz', 'Iluminação', 'Sparkles'], ['performance', 'Performance', 'Gauge', [['curso', 'Curso'], ['rt', 'Rapid Trigger'], ['calibracao', 'Calibração'], ['ajustes', 'Zona morta e ajustes']]], ['teclas', 'Teclas', 'Keyboard'], ['avancadas', 'Teclas avançadas', 'LayoutGrid'], ['macros', 'Macros', 'SquareCode'], ['config', 'Configurações', 'Settings'], ['perfis', 'Perfis']];
const guarda = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, JSON.stringify(v)); return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const copia = (o) => JSON.parse(JSON.stringify(o)), mesmaCor = (a, b) => a && b && a.R === b.R && a.G === b.G && a.B === b.B;

export async function lerTudoFgg(t, passo = () => {}) {
  const d = { incompleto: false };
  const le = async (rotulo, f) => { try { const v = await f(); log(`fgg ${rotulo}:`, v); return v; } catch (e) { d.incompleto = true; log(`✗ fgg ${rotulo}: ${e?.message || e}`); return null; } };
  passo('Lendo as teclas…');
  d.camadas = await le('camadas', () => t.mapa()); if (!d.camadas) { t.travar('ele não informou as teclas'); return d; }
  passo('Lendo o acionamento…');
  d.limites = await t.limites(); log('fgg limites:', d.limites);
  d.curso = await le('curso', () => t.curso()); d.rt = await le('rapid trigger', () => t.rt());
  // sem os limites, a escala sai dos próprios valores: em centésimos, nenhum curso passa de 4 mm (400)
  if (t.passo === 100 && d.curso?.some((v) => v > 400)) { t.passo = 1000; log('fgg escala: milésimos de mm'); }
  for (const q of ['opcoes', 'morta', 'jogo', 'fundo', ...(t.semLuz ? [] : ['luz', 'cores', 'lateral'])]) d[q] = await le(q, () => t[q]());
  d.macros = await le('macros', () => t.macros());
  if (t.perfil) { d.perfil = await le('perfil', () => t.perfil()); d.nomesPerfis = await t.nomesPerfis?.().catch(() => null); }
  if (t.trocas) { d.trocas = await le('switches', () => t.trocas()); d.listaTrocas = await t.listaTrocas(); }
  passo('Lendo teclas avançadas…');
  d.pares = await le('pares', () => t.pares()); d.toques = {}; d.dks = {}; d.mpt = {};
  for (const v of new Set(d.camadas.flat().filter(vagaDe))) { const [tipo, i] = vagaDe(v); if (tipo === 'DKS') d.dks[i] = await le(`DKS ${i}`, () => t.dks(i)); else if (tipo === 'MPT') d.mpt[i] = await le(`MPT ${i}`, () => t.mpt(i)); else { const k = i + desvio(t, tipo); d.toques[k] = await le(`${tipo} ${i}`, () => t.toque(k)); } }
  // o teclado devolve as cores corrigidas; se nada mudou desde a última vez, vale a que foi escolhida aqui
  const m = guarda(`fgg-cores-${t.dev.productId}`) ?? {};
  if (d.luz && mesmaCor(m.luz?.lido, d.luz.cor)) d.luz.cor = m.luz.cor;
  d.cores?.forEach((c, i) => { if (mesmaCor(m[i]?.lido, c)) d.cores[i] = m[i].cor; });
  log('fgg pacotes:', t.trafego.map((p) => p.map((b) => [...b].map((n) => n.toString(16).padStart(2, '0')).join('').replace(/(00)+$/, '')).join('>')).join(' '));
  return d;
}

// janela para escolher uma função (MT, TGL e DKS)
function escolher(titulo, cats = ['Básico', 'Caracteres', 'Atalhos', 'Mídia', 'Mouse']) {
  return new Promise((ok) => {
    let cat = cats[0], r = null, mods = 1;
    const corpo = h('div', { class: 'picker' }), fim = (c) => { r = c; dlg.close(); }, grade = (l) => h('div', { class: 'keygrid' }, l.map(([n, c]) => h('button', { class: 'keybtn', 'data-code': c, onClick: () => fim(c) }, n)));
    const bts = cats.map((n) => h('button', { class: 'ghost', onClick: () => { cat = n; desenha(); } }, n));
    function desenha() {
      bts.forEach((b, i) => b.classList.toggle('on', cats[i] === cat));
      if (cat === 'Básico') corpo.replaceChildren(fullKeyboard(fim, 42));
      else if (cat === 'Caracteres') corpo.replaceChildren(h('div', { class: 'row tight combine' }, h('span', { class: 'muted small' }, 'Idioma do teclado no Windows'), Object.entries(IDIOMAS).map(([k, v]) => h('button', { class: 'ghost small-btn' + (idioma() === k ? ' on' : ''), onClick: () => { mudarIdioma(k); desenha(); } }, v.nome))), grade(IDIOMAS[idioma()].lista.map(([n, c]) => [n, c & 0xfff])));
      else if (cat === 'Atalhos') corpo.replaceChildren(h('div', { class: 'row tight combine' }, MODS.map(([b, n]) => h('button', { class: 'ghost' + (mods & b ? ' on' : ''), onClick: () => { mods ^= b; desenha(); } }, n)), h('span', { class: 'muted' }, '+ clique na tecla abaixo')), fullKeyboard((c) => { if (c >= 224) { mods ^= 1 << ((c - 224) % 4); desenha(); } else fim(mods << 8 | c); }, 42));
      else corpo.replaceChildren(grade(LISTAS.find(([n]) => n === cat)[1].filter((c) => c > 1).map((c) => [nome(c), c])));
    }
    const dlg = h('dialog', { class: 'dlg' }, h('div', { class: 'picker-head' }, h('h3', {}, titulo), h('div', { class: 'row tight' }, h('button', { class: 'ghost', onClick: () => fim(0) }, 'Nenhuma'), h('button', { class: 'ghost', onClick: () => dlg.close() }, 'Fechar'))), h('div', { class: 'row tight dlg-cats' }, bts), corpo);
    dlg.addEventListener('close', () => { dlg.remove(); ok(r); }); desenha(); document.body.append(dlg); dlg.showModal();
  });
}

export async function mostrarFgg(app, t, { topo, rodape, sair, casca }) {
  const FN = t.fns, CAMADA = t.nomesCamadas, arb = t.familia === 'arb', EF = t.efeitos ?? (arb ? EFEITOS_ARB : EFEITOS), G = t.grupo ?? 2, daC = (c) => c - c % G, fnDe = (c) => FN[Math.floor(c / G)], porCamada = arb || !!t.grupo, LAT = t.lateralNomes ?? LATERAL, TP = TIPOS.filter(([n]) => (t.tipos ?? ['SOCD', 'RS', 'OKS', 'MT', 'TGL', 'DKS']).includes(n)); let calibrando = false, naLateral = false;
  let d, pagina = 'luz', aba = 'curso', camada = 0, qual = 0, tipo = 'SOCD', form = null, sel = [], mods = 1, combo = 0, pincel = '#ff0000', mac = 0, acoes = null, vivo = null, tamanho = 0, unidade, espera = 0, fila = Promise.resolve(), ativas = 0;
  const corTecla = () => d.luz?.efeito === 1 && !(naLateral && d.lateral);
  const sujo = new Set(), estado = h('span', { class: 'muted small fgg-salvo' }); let relogio = 0;
  const aviso = h('p', { class: 'muted' }, 'Lendo o teclado…'), chaveCores = `fgg-cores-${t.dev.productId}`;

  async function carregar() { await pararVivo(); sel = []; form = acoes = null; app.replaceChildren(h('div', { class: 'connect' }, topo(), aviso, rodape())); d = await lerTudoFgg(t, (s) => { aviso.textContent = s; }); camada = d.opcoes?.mac ? G : 0; desenhar(); }
  const dentro = (v) => { const [tp, n] = v; return (tp === 'DKS' ? d.dks[n]?.find((y) => y.tecla) : tp === 'MPT' ? d.mpt[n]?.find((y) => y.tecla) : null)?.tecla ?? d.toques[n + desvio(t, tp)]?.tocar; };
  // perfil ou sistema trocado pela tecla: relê, se o app não estiver no meio de nada
  t.aoMudar = (que, v) => { log(`⇠ teclado: ${que} ${v}`); if (que === 'perfil' && v === d?.perfil) return; clearTimeout(aviso.espera); aviso.espera = setTimeout(() => { if (d && !ativas && !vivo && !document.querySelector('dialog[open]')) carregar(); }, 400); };
  // uma operação inteira por vez: salvar a tabela não pode cruzar com outra mudança
  const emFila = (f) => { ativas++; const r = fila.then(f); fila = r.catch(() => {}).then(() => { ativas--; }); return r; };
  const mudar = (rotulo, f, { reler = false, falha = 'O teclado não confirmou a mudança. Copie o log e envie para vermos.' } = {}) => emFila(async () => {
    if (!t.liberado) return;
    await pararVivo(); const raiz = app.firstChild; raiz.inert = true; let falhou = false;
    try { log(`fgg → ${rotulo}`); await f(); log(`fgg ← ${rotulo}: ok`); } catch (e) { falhou = true; log(`✗ fgg ${rotulo}: ${e?.message || e}`); }
    raiz.inert = false;
    if (falhou) alert(falha);
    if (falhou || reler) await carregar();
  });
  // o curso e a luz valem na hora, mas só ficam no teclado sem o cabo depois de salvos: o app salva sozinho 2 s depois da última mudança, para gastar pouco a memória
  const marcar = (que) => { sujo.add(que); estado.textContent = 'Salvando…'; clearTimeout(relogio); relogio = setTimeout(salvar, 2000); };
  const salvar = () => emFila(async () => {
    clearTimeout(relogio); if (!sujo.size) return; if (vivo) { relogio = setTimeout(salvar, 2000); return; }
    const l = [...sujo]; sujo.clear();
    try { if (l.includes('curso')) await t.salvarCurso(); if (l.includes('luz')) await t.salvarLuz(); log(`fgg salvo: ${l.join(' ')}`); estado.textContent = 'Salvo no teclado.'; } catch (e) { log(`✗ fgg salvar: ${e?.message || e}`); estado.textContent = 'O teclado não confirmou. Veja o Log (clique na versão, embaixo do menu).'; }
  });
  async function pararVivo() { const v = vivo; if (!v) return; v.on = false; await v.fim; vivo = null; if (calibrando) { calibrando = false; try { await t.calibrar(false); log('fgg calibração: encerrada'); } catch (e) { log(`✗ fgg calibração: ${e?.message || e}`); } } else await t.desligarVivo?.().catch((e) => log(`✗ fgg leitura ao vivo: ${e?.message || e}`)); }
  const desconectar = async () => { await pararVivo(); if (sujo.size) await salvar(); sair(); };

  addEventListener('resize', function ao() {
    if (!t.dev.opened) return removeEventListener('resize', ao);
    clearTimeout(espera); espera = setTimeout(() => { if (app.querySelector('.fgg-casca') && !ativas && !vivo && unidade && Math.abs(unidade() - tamanho) >= 1) desenhar(); }, 300);
  });

  function desenhar() {
    sel = [];
    const copiarLog = () => navigator.clipboard?.writeText(document.getElementById('log').textContent);
    if (!d.camadas) return app.replaceChildren(h('div', { class: 'connect v1' }, topo(), h('h2', { class: 'v1-nome' }, t.nome), h('p', { class: 'warn' }, 'O teclado não informou as teclas. Copie o log e envie para vermos.'), h('div', { class: 'row' }, h('button', { onClick: copiarLog }, 'Copiar log'), h('button', { class: 'ghost', onClick: desconectar }, 'Desconectar')), rodape()));
    const ordem = t.desenho.flat().filter(([l]) => l >= 0).map(([l, c]) => l * t.cols + c), daFabrica = t.fabrica, fab = new Map(ordem.map((i, k) => [i, daFabrica ? daFabrica[0][k] : vagaDe(d.camadas[0][i]) ? 0 : d.camadas[0][i]]));
    const idx = (k) => k.row * t.cols + k.col, daTela = (el) => { const [r, c] = el.dataset.rc.split('-').map(Number); return r * t.cols + c; };
    const base = () => (d.opcoes?.mac ? G : 0), ehFn = () => pagina === 'teclas' && camada % G > 0, vazia = (c) => c === 0 || c === 1;
    const parDe = (i) => d.pares?.findIndex((p) => p.modo && (p.a === i || p.b === i)) ?? -1;
    const tipoDaTecla = (i) => { const v = vagaDe(d.camadas[base()][i]); if (v) return v[0]; const p = d.pares?.[parDe(i)]; return p ? (p.modo === 1 ? 'RS' : p.modo < 6 ? 'SOCD' : 'OKS') : null; };
    // macro que escreve um caractere (Alt + 0ddd) aparece como o caractere
    const carDoMacro = (i) => caractereDa(lerMacro(d.macros?.[i] ?? []).filter((a) => a.t !== 'espera').map((a) => [a.t === 'aperta', a.tecla])), carDe = (c) => (c >= t.cod.macro && c < t.cod.macro + 64 && carDoMacro(c - t.cod.macro)) || '';
    const rotulo = (c, i) => { if (carDe(c)) return carDe(c); const v = vagaDe(c); if (!v) return nome(c); const x = dentro(v); return x ? nome(x) : nome(fab.get(i)); };
    const mostrada = (i) => { const c = pagina === 'teclas' ? camada : base(); return ehFn() && vazia(d.camadas[c][i]) ? d.camadas[daC(c)][i] : d.camadas[c][i]; };
    const emPerf = (...l) => pagina === 'performance' && l.includes(aba), mmDe = (v) => String(Math.round(v / t.passo * 1000) / 1000), agora = new Map();
    let lugares = []; for (const [y, f] of t.desenho.entries()) { let x = 0; for (const [l, c, w, alt = 1] of f) { if (l >= 0) lugares.push(c * ROWS + l, x * 20, y * 20, w * 20, alt * 20); x += w; } }
    store.styles = desenharModelo(lugares, []).estilos;
    unidade = () => { const ks = physicalKeys(), m = (f) => Math.max(...ks.map(f)); return Math.max(34, Math.min(54, 0.3 * innerHeight / escala / m((k) => k.y + k.h), (innerWidth / escala - 740) / m((k) => k.x + k.w))); };
    const kb = createKeyboard({
      selectable: true, arrasta: () => pagina === 'teclas', unit: (tamanho = unidade()),
      label: (k) => rotulo(mostrada(idx(k)), idx(k)).replace(/([+/])(?=.)/g, '$1\u200b'),
      badge: (k) => { const i = idx(k); return ehFn() ? (vazia(d.camadas[camada][i]) ? '' : rotulo(d.camadas[daC(camada)][i], i)) : tipoDaTecla(i) ?? ''; },
      classe: (k) => { const i = idx(k); return [k.h > 1 && k.w === 1.5 && 'enter-iso', ehFn() && (vazia(d.camadas[camada][i]) ? 'herdada' : 'na-fn'), k.w < 1.4 && rotulo(mostrada(i), i).length > (ehFn() ? 5 : 7) && 'longa'].filter(Boolean).join(' '); },
      cantos: (k) => { const i = idx(k), r = d.rt?.[i]; return !emPerf('curso', 'rt') || !d.curso ? null : r?.liga ? [mmDe(d.curso[i]), mmDe(r.apertar), mmDe(r.soltar)] : [mmDe(d.curso[i])]; },
      color: (k) => { const i = idx(k), a = agora.get(i); if (vivo?.calib) return vivo.calib[i]?.ok ? '#1f8f4d' : '#6a6a6a'; if (vivo) return a > 0.05 ? corCurso(a * t.passo >= d.curso[i]) : null; return pagina === 'luz' && corTecla() && d.cores ? rgbToHex(d.cores[i]) : null; },
      onSelect: (l) => {
        if (['config', 'perfis'].includes(pagina) || emPerf('ajustes', 'calibracao') || (pagina === 'luz' && !corTecla())) return l.length && kb.select(() => false);
        const novaK = l.find((k) => !sel.includes(idx(k))), max = pagina === 'teclas' || (pagina === 'avancadas' && !DUPLAS.includes(tipo)) ? 1 : pagina === 'avancadas' ? 2 : 99;
        if (pagina === 'macros') return l.length && kb.select(() => false);
        if (l.length > max) { const velhas = l.filter((k) => k !== novaK).slice(-(max - 1) || Infinity); if (max === 1) sel = []; return kb.select((k) => k === novaK || (max > 1 && velhas.includes(k))); }
        const antes = sel.filter((x) => l.some((k) => idx(k) === x)); sel = [...antes, ...l.map(idx).filter((x) => !antes.includes(x))];
        if (pagina === 'avancadas') form = null;
        painel();
      },
    });
    const conteudo = h('div', { class: 'content' }), abas = h('div', { class: 'v3-abas' }), lateral = h('div', { class: 'subtabs' }), topoKb = h('div', { class: 'panel top-panel v3-topo' }), embaixo = h('div', { class: 'panel bottom-panel' }, lateral, conteudo), direita = h('div', { class: 'right' }), camadas = h('div', { class: 'row tight v1-camadas' });
    encaixar(conteudo);
    const cartao = (n, ...els) => h('div', { class: 'card v3-coluna' }, h('h3', {}, n), els), nota = (x) => h('p', { class: 'muted small' }, x), semDado = () => conteudo.append(h('p', { class: 'muted center' }, 'O teclado não informou estes ajustes. Copie o log e envie para vermos.'));
    const opcoes = (l, atual, f) => l.map((n, i) => h('button', { class: 'ghost' + (i === atual ? ' on' : ''), onClick: () => i !== atual && f(i) }, n));
    const pags = PAGINAS.filter(([id]) => (id !== 'luz' || !t.semLuz) && !t.semPaginas?.includes(id)); if (t.semLuz && pagina === 'luz') pagina = 'performance';
    const itens = pags.filter((p) => p[2]).map(([id, n, ic]) => h('button', { class: 'menu-item', 'data-pagina': id, onClick: () => ir(id) }, icon(ic, 20), h('span', {}, n)));
    const redesenhar = () => { menu(); kb.refresh(); painel(); };
    async function ir(p, a) { if (p === pagina && (!a || a === aba)) return; await pararVivo(); agora.clear(); const fica = p === pagina; pagina = p; if (a) aba = a; form = null; if (!fica && sel.length) kb.select(() => false); redesenhar(); }

    const LISTA = (t.grupo ? LISTAS_HERO : arb ? LISTAS_ARB : LISTAS).filter(([n]) => !t.listas || t.listas.includes(n)).filter(([n]) => n !== 'Iluminação' || !(t.semLuz || (t.fnLista && !t.luzLista))).map(([n, l]) => (n === 'Fn e sistema' && t.fnLista ? [n, t.fnLista] : n === 'Iluminação' && t.luzLista ? [n, t.luzLista] : n === 'Mídia' && t.midiaLista ? [n, t.midiaLista] : n === 'Mouse' && t.mouseLista ? [n, t.mouseLista] : n === 'Fn e sistema' && t.tipo === '60iso' ? [n, [...l, 0x32, 0x64]] : [n, l])).flatMap((x) => (x[0] === 'Macros' && d.macros?.length ? [['Caracteres'], x] : [x]));
    function menu() {
      itens.forEach((b) => b.classList.toggle('on', b.dataset.pagina === pagina));
      const ab = (PAGINAS.find(([id]) => id === pagina)[3] ?? []).filter(([id]) => !t.semPaginas?.includes(id)); abas.hidden = !ab.length;
      abas.replaceChildren(...ab.map(([id, nn]) => [id, id === 'ajustes' && t.mortaPorTecla ? 'Ajustes' : nn]).map(([id, n]) => h('button', { class: id === aba ? 'on' : '', 'data-id': id, onClick: () => ir(pagina, id) }, n)));
      topoKb.hidden = ['config', 'perfis'].includes(pagina);
      const l = pagina === 'luz' && d.lateral ? ['Teclas', 'Luz lateral'].map((n, i) => [n, !!i === naLateral, () => { naLateral = !!i; if (sel.length) kb.select(() => false); redesenhar(); }]) : pagina === 'teclas' ? [['Predefinições', qual < 0, () => { qual = -1; redesenhar(); }], ...LISTA.map(([n], i) => [n, i === qual, () => { qual = i; redesenhar(); }])] : pagina === 'avancadas' ? TP.map(([n]) => [n, n === tipo, () => { tipo = n; form = null; kb.select(() => false); redesenhar(); }]) : pagina === 'macros' ? (d.macros ?? []).map((m, i) => [`M${i + 1}${m.length ? ' •' : ''}`, i === mac, () => { mac = i; acoes = null; redesenhar(); }]) : [];
      lateral.hidden = !l.length; embaixo.classList.toggle('so-conteudo', !l.length); lateral.classList.toggle('fgg-macros', pagina === 'macros');
      lateral.replaceChildren(...l.map(([n, on, f]) => h('button', { class: 'ghost' + (on ? ' on' : ''), 'data-lista': n, onClick: () => !on && f() }, n)));
      const codigos = (l2) => (k) => l2.includes(fab.get(idx(k)));
      direita.replaceChildren(...(emPerf('curso', 'rt') || (pagina === 'luz' && corTecla()) ? [['Selecionar todas', () => true], ['WASD', codigos(WASD)], ['Números', codigos(NUMEROS)], ['Letras', codigos(LETRAS)], ['Desmarcar', () => false]].map(([n, f]) => h('button', { class: 'ghost side-btn', onClick: async () => { await pararVivo(); agora.clear(); kb.select(f); } }, n)) : []));
      camadas.hidden = pagina !== 'teclas';
      camadas.replaceChildren(...(d.opcoes?.mac != null ? [h('span', { class: 'v1-grupo' }, opcoes(['WIN', 'MAC'], d.opcoes.mac ? 1 : 0, (i) => mudar(`sistema ${i ? 'Mac' : 'Windows'}`, async () => { d.opcoes = await t.mudarOpcoes({ ...d.opcoes, mac: i }); camada = i ? G : 0; redesenhar(); })))] : []), h('span', { class: 'v1-grupo' }, opcoes(CAMADA, camada, (i) => { camada = i; redesenhar(); })));
    }

    // ---- teclas ----
    const quantasFn = (c, sem) => ordem.filter((i) => i !== sem && d.camadas[c][i] === fnDe(c)).length;
    const seguro = (i, c, code) => {
      const fnAqui = c % G === 0 && d.camadas[c][i] === fnDe(c) && code !== fnDe(c);
      return [fnAqui && !quantasFn(c, i) && 'Esta é a única tecla Fn deste mapa. Sem ela, a camada Fn não abre pelo teclado; pelo app dá para voltar. Continuar?',
        c % G > 0 && !vazia(code) && d.camadas[daC(c)][i] === (c % G === 2 ? t.fns2 : fnDe(c)) && 'Esta é a própria tecla Fn. Com outra função aqui, a camada pode ficar presa. Continuar?',
        c % G === 0 && vagaDe(d.camadas[c][i]) && `Esta tecla já usa ${vagaDe(d.camadas[c][i])[0]}. A nova função substitui a atual. Continuar?`].every((p) => !p || confirm(p));
    };
    // vazio ou △ em várias teclas: a tecla Fn e as avançadas ficam como estão
    const pintarTeclas = (l, code) => {
      const c = camada, m = d.camadas[c], vai = [...new Set(l)].filter((i) => m[i] !== code && (c % G ? ![fnDe(c), t.fns2].includes(d.camadas[daC(c)][i]) : !FN.includes(m[i]) && m[i] !== t.fns2 && !vagaDe(m[i])));
      if (vai.length) return mudar(`camada ${c}, teclas ${vai.join(' ')} = ${code}`, async () => { for (const i of vai) m[i] = await t.gravarTecla(c, i, code); redesenhar(); });
    };
    // QWERTY e Colemak-DH crus: só as letras do sistema em uso. As camadas Fn voltam às de fábrica quando o mapa é conhecido
    const aplicarCru = async (id) => {
      const c = base(), m = d.camadas[c], troca = trocaDe(id);
      const onde = daFabrica?.[c] ? new Map(ordem.map((i, k) => [i, daFabrica[c][k]]).filter(([, q]) => troca.has(q))) : acharLetras(t.desenho.map((f) => f.filter(([l]) => l >= 0).map(([l, x]) => ({ i: l * t.cols + x, code: m[l * t.cols + x] }))));
      if (!onde?.size) return alert(SEM_LETRAS);
      for (const [i, q] of onde) if (!vagaDe(m[i]) && m[i] !== troca.get(q)) m[i] = await t.gravarTecla(c, i, troca.get(q));
      if (daFabrica) for (let f = c + 1; f < c + G && f < CAMADA.length; f++) for (const [k, i] of ordem.entries()) if (daFabrica[f] && d.camadas[f][i] !== daFabrica[f][k]) d.camadas[f][i] = await t.gravarTecla(f, i, daFabrica[f][k]);
      log(`Predefinição "${LAYOUTS[id].nome}" aplicada, sem as funções do patch.`); redesenhar();
    };
    function painelPresets() {
      const texto = daFabrica ? 'Só as letras mudam na camada principal, e a camada Fn volta à de fábrica. Luz, curso e as teclas avançadas não mudam.' : 'Só as letras mudam. A camada Fn, a luz, o curso e as teclas avançadas ficam como estão.';
      conteudo.append(h('div', { class: 'presets-teclas' }, ['qwerty', 'colemak-dh'].map((id) => h('div', { class: 'card' }, h('h3', {}, LAYOUTS[id].nome), h('p', { class: 'muted small' }, LAYOUTS[id].desc),
        h('div', { class: 'row' }, h('button', { 'data-preset': id, disabled: !t.liberado, onClick: () => confirm(`Carregar a predefinição ${LAYOUTS[id].nome}?\n\n${texto}\n\nExporte antes se quiser poder voltar.`) && mudar(`predefinição ${LAYOUTS[id].nome}`, () => aplicarCru(id)) }, icon('Keyboard', 16), 'Carregar'))))), nota(texto));
    }
    const atribuir = (code, alvo = [...sel]) => {
      if (!alvo.length && code < 2 && pagina === 'teclas') return usarPincel(code, { code });
      if (!alvo.length) soltarPincel();
      if (!alvo.length) return conteudo.querySelector('.v3-aviso')?.animate([{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }], { duration: 250, iterations: 2 });
      const c = camada; if (!alvo.every((i) => seguro(i, c, code))) return;
      return mudar(`camada ${c}, tecla ${alvo.join(' ')} = ${code.toString(16)}`, async () => { for (const i of alvo) d.camadas[c][i] = await t.gravarTecla(c, i, code); redesenhar(); });
    };
    // o caractere é um macro: usa o que já existe, ou o primeiro vazio. O macro vai antes da tecla
    async function usarCaractere(ch, alvo = [...sel]) {
      if (!alvo.length) return atribuir(4, []);
      const c = camada; let i = d.macros.findIndex((_, k) => carDoMacro(k) === ch), seq = null;
      if (i < 0) try { seq = sequenciaDe(ch); i = d.macros.findIndex((m, k) => !m.length && k < 64); if (i < 0) throw semEspaco(d.macros.length); } catch (e) { return alert(e.aviso ?? String(e)); }
      const code = t.cod.macro + i; if (!alvo.every((x) => seguro(x, c, code))) return;
      return mudar(`caractere ${ch} no M${i + 1}, camada ${c}, tecla ${alvo.join(' ')}`, async () => {
        if (seq) { const novos = copia(d.macros); novos[i] = escreverMacro(seq.flatMap(([ap, tecla]) => [{ t: ap ? 'aperta' : 'solta', tecla }, { t: 'espera', ms: 5 }]).slice(0, -1)); await t.mudarMacros(novos); d.macros = novos; acoes = null; }
        for (const x of alvo) d.camadas[c][x] = await t.gravarTecla(c, x, code);
        redesenhar();
      });
    }
    const trocar = (a, b) => {
      const c = camada, m = d.camadas[c], va = m[a], vb = m[b]; if (va === vb) return;
      if (c % G && ![[a, vb], [b, va]].every(([i, v]) => seguro(i, c, v))) return;
      return mudar(`camada ${c}, tecla ${a} ↔ ${b}`, async () => { for (const [i, v] of FN.includes(vb) ? [[a, vb], [b, va]] : [[b, va], [a, vb]]) m[i] = await t.gravarTecla(c, i, v); kb.select((k) => idx(k) === b); redesenhar(); }); // se parar no meio, a função fica repetida, nunca perdida
    };
    const solta = { alvo: '.v3-topo [data-rc]' };
    arrastavel(conteudo, { ...solta, seletor: '[data-code]', dado: (el) => (pagina !== 'teclas' || qual < 0 || LISTA[qual][0] === 'Combine' ? null : { code: +el.dataset.code, texto: nome(+el.dataset.code) || 'Nenhuma' }), soltar: (x, el) => { const i = daTela(el); kb.select((k) => idx(k) === i); atribuir(x.code, [i]); } });
    arrastavel(conteudo, { ...solta, seletor: '[data-car]', dado: (el) => ({ car: el.dataset.car, texto: el.dataset.car }), soltar: (x, el) => { const i = daTela(el); kb.select((k) => idx(k) === i); usarCaractere(x.car, [i]); } });
    arrastavel(kb.el, { ...solta, seletor: '[data-rc]', pincel: () => { const p = pagina === 'teclas' && pincelLigado(); return p ? { dado: p.code, soltar: (code, els) => pintarTeclas(els.map(daTela), code) } : null; }, dado: (el) => { const i = daTela(el), v = d.camadas[camada][i]; return pagina !== 'teclas' || vazia(v) ? null : { i, texto: rotulo(v, i) }; }, soltar: (x, el) => trocar(x.i, daTela(el)) });
    const restaurarTeclas = () => (t.restaura ? confirm('Voltar todas as teclas deste perfil ao mapa de fábrica?') && mudar('teclas de fábrica', async () => { for (let c = 0; c < CAMADA.length; c++) await t.restaurarCamada(c); }, { reler: true }) : confirm('Voltar as teclas de todas as camadas ao mapa de fábrica? MT, TGL e DKS saem das teclas.') && mudar('teclas de fábrica', async () => { for (let c = 0; c < CAMADA.length; c++) for (const [k, i] of ordem.entries()) if (d.camadas[c][i] !== daFabrica[c][k]) d.camadas[c][i] = await t.gravarTecla(c, i, daFabrica[c][k]); redesenhar(); }));
    function painelTeclas() {
      if (qual < 0) return painelPresets();
      const [aqui, l] = LISTA[qual];
      if (!sel.length) conteudo.append(h('p', { class: 'v3-aviso center' }, aqui === 'Combine' ? 'Selecione uma tecla no teclado acima.' : 'Selecione uma tecla no teclado acima, ou arraste uma função até ela.'));
      if (t.emTeste?.includes(aqui)) conteudo.append(h('p', { class: 'warn small center' }, 'Em teste neste modelo: a função pode ser gravada e não fazer nada. Para desfazer, escolha outra em Básico.'));
      if (aqui === 'Combine') conteudo.append(h('div', { class: 'row tight combine fgg-centro' }, MODS.map(([b, n]) => h('button', { class: 'ghost' + (mods & b ? ' on' : ''), onClick: () => { mods ^= b; painel(); } }, n)), h('span', { class: 'muted' }, '+'), h('span', { class: 'macro-tag' }, combo ? keyName(combo) : 'Escolha a tecla abaixo'), h('button', { disabled: !mods || !combo, onClick: () => (t.maxMods && MODS.filter(([b]) => mods & b).length > t.maxMods ? alert(`Neste teclado a combinação aceita até ${t.maxMods} modificadores.`) : atribuir(mods << 8 | combo)) }, 'Aplicar na tecla')), fullKeyboard((c) => { if (c >= 224) mods ^= 1 << ((c - 224) % 4); else combo = c; painel(); }));
      else if (aqui === 'Básico') conteudo.append(fullKeyboard((c) => atribuir(c)));
      else if (aqui === 'Caracteres') conteudo.append(quadroCaracteres({ onde: new Map(d.macros.flatMap((_, i) => (carDoMacro(i) ? [[carDoMacro(i), `M${i + 1}`]] : []))), usar: (ch) => usarCaractere(ch) }));
      else conteudo.append(h('div', { class: 'keygrid fgg-grade' }, (aqui === 'Macros' ? [...(d.macros ?? []).map((_, i) => t.cod.macro + i), ...(t.macroModos || (t.grupo && !t.fnLista) ? [64, 128].flatMap((x) => (d.macros ?? []).flatMap((m, i) => (m.length ? [t.cod.macro + x + i] : []))) : [])] : l.filter((c) => camada % G || c !== 1)).map((c) => h('button', { class: 'keybtn', 'data-code': c, ...(c < 2 ? { 'data-pincel': c } : {}), onClick: () => atribuir(c) }, c === 1 ? '△ Igual à principal' : aqui === 'Atalhos' ? [h('span', {}, ATALHOS.get(c)), h('small', { class: 'muted' }, nome(c).replace('Gui', 'Win'))] : nome(c) || 'Nenhuma'))));
      if (aqui === 'Fn e sistema' && l.some((c) => c < 2)) conteudo.append(notaPincel());
      if (aqui === 'Fn e sistema' && (daFabrica || t.restaura)) conteudo.append(h('div', { class: 'row tight fgg-centro fgg-restaura' }, h('button', { class: 'ghost small-btn', onClick: restaurarTeclas }, 'Restaurar teclas de fábrica')));
    }

    // ---- performance ----
    const TAXAS = t.taxas ?? [[1, '8K'], [2, '4K'], [3, '2K'], [4, '1K']];
    function painelPerformance() {
      if (!d.curso || !d.rt || !d.opcoes || !d.morta) return semDado();
      if (aba === 'calibracao') return painelCalibracao();
      const L = d.limites, i = sel.at(-1) ?? ordem[0], tem = !!sel.length, u = (v) => Math.round(v * t.passo);
      const pede = (...els) => (tem ? els : [h('p', { class: 'v3-aviso' }, 'Selecione teclas no teclado acima.'), h('div', { class: 'v3-espera', inert: true }, els)]);
      const curso = (v) => { const alvo = [...sel]; return mudar(`curso ${v} mm em ${alvo.length} tecla(s)`, async () => { await t.mudarCurso(alvo.map((x) => [x, u(v)])); for (const x of alvo) d.curso[x] = u(v); marcar('curso'); kb.refresh(); painel(); }); };
      const rt = (o) => { const alvo = [...sel]; return mudar(`rapid trigger ${JSON.stringify(o)} em ${alvo.length} tecla(s)`, async () => { const l = alvo.map((x) => [x, { ...d.rt[x], ...o }]); await t.mudarRt(l); for (const [x, r] of l) d.rt[x] = r; marcar('curso'); kb.refresh(); painel(); }); };
      const barraCurso = (n) => stepper({ label: n, min: L.min, max: L.max, step: L.passo, value: d.curso[i] / t.passo, unit: 'mm', vertical: true, onChange: curso });
      const barraRt = (n, c) => stepper({ label: n, min: L.rtMin, max: L.rtMax, step: L.rtPasso, value: d.rt[i][c] / t.passo, unit: 'mm', vertical: true, onChange: (v) => rt({ [c]: u(v) }) });
      if (aba === 'ajustes') {
        const morta = (n, c) => stepper({ label: n, min: 0, max: 0.5, step: 0.01, value: d.morta[c], unit: 'mm', vertical: true, onChange: (v) => mudar(`zona morta ${c} ${v}`, async () => { d.morta = await t.mudarMorta({ ...d.morta, [c]: v }); painel(); }) });
        const op = (n, c) => d.opcoes[c] != null && toggle({ label: n, value: !!d.opcoes[c], onChange: (v) => mudar(`${c} ${v}`, async () => { d.opcoes = await t.mudarOpcoes({ ...d.opcoes, [c]: v ? 1 : 0 }); painel(); }) });
        return conteudo.append(h('div', { class: 'v3-cartoes' }, !t.mortaPorTecla && cartao('Zona morta', nota('Vale para o teclado todo. Um pouco de zona morta evita toques sem querer e falhas ao soltar.'), h('div', { class: 'row-center' }, morta('No topo', 'topo'), morta('No fundo', 'fundo'))),
          cartao('Ajustes do teclado', t.notaTravas && nota(t.notaTravas), op('Várias teclas ao mesmo tempo (NKRO)', 'nkro'), op('Travar a tecla Windows', 'win'), op('Trocar WASD com as setas', 'wasd'), op('Travar Shift + Tab', 'shifttab'), op('Travar Alt + Tab', 'alttab'), op('Travar Alt + F4', 'altf4'), op('Travar a tecla Menu', 'menu'), op('Calibração automática durante o uso', 'autocal'), op('Reduzir toques falsos em digitação rápida', 'engasgo'), op('Modo estável', 'estavel'), op('Teclado em modo Mac', 'macm'),
            ...(d.opcoes.sono == null || !t.sonos ? [] : [h('p', { class: 'muted small' }, 'Apagar a luz sem uso'), h('div', { class: 'row tight' }, opcoes(t.sonos.map((x) => x[1]), t.sonos.findIndex((x) => x[0] === d.opcoes.sono), (i) => mudar(`repouso ${t.sonos[i][1]}`, async () => { d.opcoes = await t.mudarOpcoes({ ...d.opcoes, sono: t.sonos[i][0] }); painel(); })))]),
            ...(d.opcoes.filtro == null ? [] : [h('p', { class: 'muted small' }, 'Filtro contra toques duplos'), h('div', { class: 'row tight' }, opcoes(t.filtros ?? ['Baixo', 'Médio', 'Alto'], d.opcoes.filtro, (i) => mudar(`filtro ${i}`, async () => { d.opcoes = await t.mudarOpcoes({ ...d.opcoes, filtro: i }); painel(); })))]),
            ...(d.opcoes.taxa == null ? [] : [h('p', { class: 'muted small' }, 'Taxa de envio (o teclado reconecta ao mudar)'), h('div', { class: 'row tight' }, opcoes(TAXAS.map((x) => x[1]), TAXAS.findIndex((x) => x[0] === d.opcoes.taxa), (i) => mudar(`taxa ${TAXAS[i][1]}`, async () => { d.opcoes = await t.mudarOpcoes({ ...d.opcoes, taxa: TAXAS[i][0] }); setTimeout(desconectar, 300); })))]),
            d.jogo != null && toggle({ label: 'Modo de jogo', value: !!d.jogo, onChange: (v) => mudar(`modo de jogo ${v}`, async () => { d.jogo = await t.mudarJogo(v ? 1 : 0); painel(); }) }),
            d.fundo != null && toggle({ label: 'Evitar toques falsos', value: !!d.fundo, onChange: (v) => mudar(`evitar toques falsos ${v}`, async () => { d.fundo = await t.mudarFundo(v ? 1 : 0); painel(); }) }))));
      }
      const liga = tem && d.rt[i].liga, r = regua(); let atual = null;
      const mexe = (rot, f) => { const alvo = [...sel]; return mudar(`${rot} em ${alvo.length} tecla(s)`, async () => { await f(alvo); marcar('curso'); kb.refresh(); painel(); }); };
      const mortaTecla = (n, c) => stepper({ label: n, min: 0, max: t.mortaMax ?? 0.5, step: 0.01, value: d.morta[i][c], unit: 'mm', vertical: true, onChange: (v) => mexe(`zona morta ${c} ${v}`, async (alvo) => { const l = alvo.map((x) => [x, { ...d.morta[x], [c]: v }]); await t.mudarMorta(l); for (const [x, m] of l) d.morta[x] = m; }) });
      const extras = () => [t.mortaPorTecla && cartao('Zona morta', ...pede(nota('Um pouco de zona morta evita toques sem querer e falhas ao soltar.'), h('div', { class: 'row-center' }, mortaTecla('No topo', 'topo'), mortaTecla('No fundo', 'fundo')))),
        !!d.listaTrocas?.length && !!d.trocas && cartao('Switch', ...pede(nota('O modelo do switch que está na tecla. Depois de mudar, faça a calibração.'), h('select', { onChange: (e) => { const v = +e.target.value; return mexe(`switch ${v}`, async (alvo) => { await t.mudarTrocas(alvo.map((x) => [x, v])); for (const x of alvo) d.trocas[x] = v; d.limites = await t.limites(); }); } }, d.listaTrocas.map(([n, x]) => h('option', { value: n, selected: n === d.trocas[i] }, x)))))];
      const cartoes = aba === 'curso' ? [cartao('Curso da tecla', ...pede(nota('Só para as teclas selecionadas.'), barraCurso('Curso de acionamento'))), ...extras()]
        : cartao('Rapid Trigger', ...pede(toggle({ label: 'Rapid Trigger nas teclas selecionadas', value: liga, onChange: (v) => rt({ liga: v }) }), liga && d.rt[i].continuo != null && toggle({ label: 'Contínuo (vale no curso todo)', value: d.rt[i].continuo, onChange: (v) => rt({ continuo: v }) }), h('div', { class: 'row-center' + (tem && !liga ? ' v3-espera' : ''), inert: !liga }, barraCurso('Primeiro acionamento'), barraRt('Sensibilidade ao pressionar', 'apertar'), barraRt('Sensibilidade ao soltar', 'soltar'))));
      const medir = () => { const v = vivo = { on: true }; v.fim = (async () => { try { while (v.on && conteudo.isConnected) { const c = await t.vivo(); if (!v.on) break; for (const x of ordem) { if (c[x] > 0.05 && !(agora.get(x) > 0.05)) atual = x; agora.set(x, c[x]); } r.mostrar(agora.get(atual) ?? 0, atual != null && c[atual] * t.passo >= d.curso[atual]); kb.refresh(); await new Promise((ok) => requestAnimationFrame(ok)); } } catch (e) { log(`✗ fgg leitura ao vivo: ${e?.message || e}`); } if (v.on) { vivo = null; } agora.clear(); })(); };
      conteudo.append(h('div', { class: 'v1-perf' }, h('div', { class: 'v3-cartoes' }, cartoes), h('div', { class: 'card v3-coluna v1-travel' }, toggle({ label: 'Travel Test', value: false, onChange: async (v) => { if (v) return medir(); await pararVivo(); kb.refresh(); r.mostrar(0, false); } }), r.el)));
    }

    // ---- calibração: a pessoa leva cada tecla até o fundo; verde = calibrada ----
    function painelCalibracao() {
      const faltam = h('p', { class: 'center' }), detalhe = h('p', { class: 'muted small center' });
      const contar = (e) => { const n = ordem.filter((i) => !e?.[i]?.ok).length; faltam.textContent = !e ? '' : n ? `Faltam ${n} teclas (cinza). As verdes já estão calibradas.` : 'Todas as teclas estão calibradas. Clique em Encerrar para guardar.'; };
      const medir = () => { const v = vivo = { on: true, calib: [] }; v.fim = (async () => { try { while (v.on && conteudo.isConnected) { const e = await t.estadoCalib(); if (!v.on) break; v.calib = e; const i = ordem.reduce((a, b) => ((e[b]?.mm ?? 0) > (e[a]?.mm ?? 0) ? b : a)); detalhe.textContent = e[i]?.mm > 0.1 ? `${rotulo(d.camadas[base()][i], i)}: ${e[i].mm.toFixed(2)} mm · sensor ${e[i].adc}` : ' '; contar(e); kb.refresh(); await new Promise((ok) => setTimeout(ok, 40)); } } catch (e) { log(`✗ fgg calibração: ${e?.message || e}`); } })(); };
      const comecar = () => { if (!confirm('Começar a calibração? Não toque nas teclas nos primeiros 3 segundos. Depois, leve cada tecla até o fundo e segure 1 segundo.')) return; return emFila(async () => { await pararVivo(); bt.disabled = true; try { log('fgg calibração: começou'); await t.calibrar(true); calibrando = true; for (let s = 3; s > 0; s--) { faltam.textContent = `Não toque no teclado: ${s}`; await new Promise((ok) => setTimeout(ok, 1000)); } medir(); } catch (e) { log(`✗ fgg calibração: ${e?.message || e}`); alert('O teclado não confirmou a mudança. Copie o log e envie para vermos.'); await t.calibrar(false).catch(() => {}); calibrando = false; } painelBt(); }); };
      const encerrar = async () => { const falta = ordem.some((i) => !vivo?.calib?.[i]?.ok); if (falta && !confirm('Ainda há teclas sem calibrar. Elas podem responder mal até uma calibração completa. Encerrar mesmo assim?')) return; bt.disabled = true; await pararVivo(); agora.clear(); kb.refresh(); painel(); };
      const bt = h('button', { onClick: () => (calibrando ? encerrar() : comecar()) }), painelBt = () => { bt.disabled = !t.liberado; bt.textContent = calibrando ? 'Encerrar e guardar' : 'Começar a calibração'; bt.classList.toggle('danger', calibrando); };
      painelBt();
      conteudo.append(h('div', { class: 'v3-cartoes' }, cartao('Calibração', nota('Ensina ao teclado onde cada tecla começa e termina. Faça depois de trocar switches ou se alguma tecla estiver falhando.'),
        h('ol', { class: 'muted small' }, ['Clique em Começar e não toque no teclado por 3 segundos.', 'Leve cada tecla até o fundo e segure 1 segundo, sem forçar. Repita 2 ou 3 vezes.', 'Quando todas estiverem verdes, clique em Encerrar.'].map((x) => h('li', {}, x))), h('div', { class: 'row tight fgg-centro' }, bt), faltam, detalhe)));
    }

    // ---- luz ----
    const mudaLateral = (o) => mudar(`luz lateral ${JSON.stringify(o)}`, async () => { d.lateral = await t.mudarLateral({ ...d.lateral, ...o }); painel(); });
    const lembrarCor = async (l) => { const m = guarda(chaveCores) ?? {}; for (const [k, v] of l) m[k] = v; guarda(chaveCores, m); };
    function painelLateral() {
      const l = d.lateral, comCor = l.modo > 0 && l.modo !== 2;
      conteudo.append(h('div', { class: 'v3-luz' }, cartao('Cor', comCor && !l.cheia ? rodaV3({ valor: rgbToHex(l.cor), ao: (x) => mudaLateral({ cor: hexToRgb(x) }) }) : nota(l.modo ? 'Este efeito usa as próprias cores.' : 'A luz está desligada.')),
        cartao('Modo de luz', h('div', { class: 'grid-btns fgg-efeitos fgg-lateral' }, LAT.map((n, i) => h('button', { class: 'mode' + (i === l.modo ? ' on' : ''), onClick: () => i !== l.modo && mudaLateral({ modo: i }) }, n)))),
        cartao('Ajustes', l.modo > 0 && slider({ label: 'Brilho', max: 100, value: l.brilho, onChange: (v) => mudaLateral({ brilho: v }) }), l.modo > 0 && l.modo !== 3 && slider({ label: 'Velocidade', max: 100, value: l.veloc, onChange: (v) => mudaLateral({ veloc: v }) }), comCor && toggle({ label: 'Todas as cores', value: !!l.cheia, onChange: (v) => mudaLateral({ cheia: v ? 1 : 0 }) }))));
    }
    function painelLuz() {
      if (naLateral && d.lateral) return painelLateral();
      if (!d.luz || !d.cores) return semDado();
      const E = EF.find(([n]) => n === d.luz.efeito) ?? [d.luz.efeito, '?', 1, 1], porTecla = E[0] === 1;
      const luz = (o) => mudar(`luz ${JSON.stringify(o)}`, async () => { if (o.efeito && EF.find(([n]) => n === o.efeito)?.[3] && !d.luz.veloc) o.veloc = 128; d.luz = await t.mudarLuz({ cor: d.luz.cor, ...o }); if (o.cor) lembrarCor([['luz', { cor: o.cor, lido: (await t.luz()).cor }]]); marcar('luz'); if (o.efeito != null && sel.length) kb.select(() => false); redesenhar(); });
      const pintar = () => { const alvo = [...sel], c = hexToRgb(pincel); return mudar(`pintar ${alvo.length} tecla(s) ${pincel}`, async () => { await t.pintar(alvo.map((x) => [x, c])); const lidas = await t.cores(); for (const x of alvo) d.cores[x] = c; lembrarCor(alvo.map((x) => [x, { cor: c, lido: lidas[x] }])); marcar('luz'); kb.refresh(); painel(); }); };
      conteudo.append(h('div', { class: 'v3-luz' },
        porTecla ? cartao('Cor da tecla', !sel.length && h('p', { class: 'v3-aviso' }, 'Selecione teclas no teclado acima e escolha a cor.'), h('div', { class: sel.length ? '' : 'v3-espera', inert: !sel.length }, rodaV3({ valor: sel.length ? rgbToHex(d.cores[sel.at(-1)]) : pincel, ao: (x) => { pincel = x; pintar(); } })))
          : cartao('Cor', E[2] ? rodaV3({ valor: rgbToHex(d.luz.cor), ao: (x) => luz({ cor: hexToRgb(x) }) }) : nota(E[0] ? 'Este efeito usa as próprias cores.' : 'A luz está desligada.')),
        cartao('Modo de luz', h('div', { class: 'grid-btns fgg-efeitos' }, EF.map(([n, x]) => h('button', { class: 'mode' + (n === E[0] ? ' on' : ''), 'data-efeito': n, onClick: () => n !== E[0] && luz({ efeito: n }) }, x)))),
        cartao('Ajustes', slider({ label: 'Brilho', max: 100, value: Math.round(d.luz.brilho / BRILHO_MAX * 100), onChange: (v) => luz({ brilho: Math.round(v / 100 * BRILHO_MAX) }) }), d.luz.cheia != null && E[0] > 1 && toggle({ label: 'Todas as cores', value: !!d.luz.cheia, onChange: (v) => luz({ cheia: v ? 1 : 0 }) }), E[3] && t.sentidos && d.luz.sentido != null && (t.sentidos.length === 2 ? toggle({ label: 'Inverter o sentido do efeito', value: !!d.luz.sentido, onChange: (v) => luz({ sentido: v ? 1 : 0 }) }) : h('div', { class: 'v3-coluna' }, h('p', { class: 'muted small' }, 'Sentido do efeito'), h('div', { class: 'row tight' }, opcoes(t.sentidos, d.luz.sentido, (i) => luz({ sentido: i }))))), E[3] && slider({ label: 'Velocidade', min: 1, max: 100, value: Math.max(1, Math.round(d.luz.veloc / 2.55)), onChange: (v) => luz({ veloc: Math.max(1, Math.round(v * 2.55)) }) }))));
    }

    // ---- teclas avançadas ----
    const livre = (tp) => { if (t.livre) return t.livre(tp); const usadas = new Set(d.camadas.flat()); return Array.from({ length: t.vagas }, (_, i) => i).find((i) => !usadas.has({ MT: t.cod.mt, TGL: t.cod.tgl, DKS: t.cod.dks }[tp] + i)); };
    async function tirar(i) { // devolve a tecla ao que ela mandava no toque; o par sai inteiro
      const c = base(), v = vagaDe(d.camadas[c][i]), p = parDe(i);
      if (v) { const x = dentro(v); d.camadas[c][i] = await t.gravarTecla(c, i, x || fab.get(i)); }
      if (p >= 0) { await t.mudarPar(p, { modo: 0 }); d.pares[p] = { modo: 0, ponto: 0, gap: 0, rt: 0, a: 0, b: 0, camada: 0 }; }
    }
    function painelAvancadas() {
      if (!d.pares) return semDado();
      const dupla = DUPLAS.includes(tipo), c = base(), usadas = ordem.filter((i) => tipoDaTecla(i) === tipo), box = h('div', { class: 'content-av' }, h('p', { class: 'muted center' }, TIPOS.find(([n]) => n === tipo)[1]));
      const itens2 = dupla ? d.pares.filter((p) => p.modo && (tipo === 'RS' ? p.modo === 1 : tipo === 'OKS' ? p.modo === 6 : p.modo > 1 && p.modo < 6) && (!porCamada || p.camada === c)).map((p) => [p.a, p.b]) : usadas.map((i) => [i]);
      if (dupla ? sel.length < 2 : !sel.length) box.append(h('div', { class: 'add-adv' }, dupla ? 'Clique em duas teclas no teclado acima para criar o par' : 'Clique em uma tecla no teclado acima para configurar'));
      else { form ??= novo(); box.append(editor()); }
      if (itens2.length) box.append(h('div', { class: 'adv-list' }, itens2.map((l) => h('div', { class: 'adv-item' }, h('b', {}, l.map((i) => rotulo(d.camadas[c][i], i)).join(' ↔ ')), h('button', { class: 'ghost small-btn', onClick: () => { sel = []; kb.select((k) => l.includes(idx(k))); } }, 'Editar'), h('button', { class: 'ghost small-btn', onClick: () => mudar(`excluir ${tipo} de ${l.join(' ')}`, async () => { await tirar(l[0]); form = null; redesenhar(); }) }, 'Excluir')))));
      conteudo.append(box);
      function novo() {
        const [a, b] = sel, v = vagaDe(d.camadas[c][a]), atual = v ? null : d.camadas[c][a], real = atual > 1 ? atual : rotuloCod(a);
        if (dupla) { const p = d.pares.find((x) => x.modo && [a, b].includes(x.a) && [a, b].includes(x.b) && (tipo === 'SOCD' ? x.modo > 1 && x.modo < 6 : x.modo === MODO[tipo]) && (!porCamada || x.camada === c)); return p ? copia(p) : { modo: MODO[tipo], ponto: Math.round(0.3 * t.passo), gap: 0, rt: 1, a, b, camada: c }; }
        if (tipo === 'DKS') return copia((v?.[0] === 'DKS' && d.dks[v[1]]) || [{ fases: 1, tecla: real }, ...[1, 2, 3].map(() => ({ fases: 0, tecla: 0 }))]);
        if (tipo === 'MPT') return copia((v?.[0] === 'MPT' && d.mpt[v[1]]) || [0.5, 1.5, 2.5].map((m, k) => ({ tecla: k ? 0 : real, ponto: Math.round(m * t.passo) })));
        if (v?.[0] === tipo) return copia(d.toques[v[1] + desvio(t, tipo)] ?? { tocar: real, segurar: 0, tempo: 200 });
        return { tocar: real, segurar: 0, tempo: 200 };
      }
      function editor() {
        const vaga = (r, le, poe, cats) => h('div', { class: 'slot' }, h('span', { class: 'muted small' }, r), h('button', { class: 'ghost', onClick: async () => { const x = await escolher(r, cats); if (x != null) { poe(x); painel(); } } }, le() ? nome(le()) : 'Nenhuma'));
        const f = h('div', { class: 'adv-form' }), outra = sel.map(tipoDaTecla).find((x) => x && x !== tipo);
        if (outra) f.append(h('p', { class: 'warn' }, `Esta tecla já usa ${outra}. Salvar substitui a função atual.`));
        if (dupla) f.append(h('p', { class: 'center' }, [form.a, form.b].map((i) => rotulo(d.camadas[c][i], i)).join(' ↔ ')));
        if (tipo === 'SOCD') f.append(h('div', { class: 'grid-btns' }, SOCD.map((n, i) => h('div', { class: 'mode-opt' + (form.modo === i + 2 ? ' on' : ''), onClick: () => { form.modo = i + 2; painel(); } }, n))));
        if (tipo === 'OKS' && !arb) f.append(stepper({ label: 'Curso de acionamento', min: d.limites.rtMin, max: 3, step: 0.01, value: form.ponto / t.passo, unit: 'mm', onChange: (x) => { form.ponto = Math.round(x * t.passo); } }), toggle({ label: 'Rapid Trigger', value: !!form.rt, onChange: (v) => { form.rt = v ? 1 : 0; } }));
        if (tipo === 'RS' && !arb) f.append(stepper({ label: 'Sensibilidade', min: d.limites.rtMin, max: 3, step: 0.01, value: form.ponto / t.passo, unit: 'mm', onChange: (x) => { form.ponto = Math.round(x * t.passo); } }));
        if (['MT', 'TGL', 'END'].includes(tipo)) f.append(h('div', { class: 'slots' }, vaga(tipo === 'MT' ? 'Ao tocar' : tipo === 'END' ? 'Ao soltar' : 'Tecla', () => form.tocar, (x) => { form.tocar = x; }, tipo === 'TGL' || t.soTeclas ? ['Básico'] : undefined), tipo === 'MT' && vaga('Ao segurar', () => form.segurar, (x) => { form.segurar = x; }, t.soTeclas ? ['Básico'] : undefined)), tipo !== 'END' && !(tipo === 'TGL' && t.semTempoTgl) && stepper({ label: tipo === 'MT' ? 'Tempo para contar como segurar' : 'Tempo', min: t.tempoMin ?? 10, max: 1000, step: 10, value: form.tempo, unit: 'ms', onChange: (x) => { form.tempo = x; } }));
        if (tipo === 'MPT') f.append(h('div', { class: 'slots' }, form.map((l, i) => h('div', { class: 'v3-coluna' }, vaga(`Tecla ${i + 1}`, () => l.tecla, (x) => { l.tecla = x; }, ['Básico', 'Atalhos']), stepper({ label: 'Profundidade', min: 0.1, max: d.limites.max, step: 0.01, value: l.ponto / t.passo, unit: 'mm', onChange: (x) => { l.ponto = Math.round(x * t.passo); } })))));
        if (tipo === 'DKS') f.append(h('div', { class: 'dks v3-dks' }, h('span'), FASES.map((x) => h('span', { class: 'muted small' }, x)), form.map((l, i) => [vaga(`Tecla ${i + 1}`, () => l.tecla, (x) => { l.tecla = x; if (x && !l.fases) l.fases = 1; }, t.listas ? ['Básico'] : ['Básico', 'Atalhos']), ...[0, 3, 6, 9].map((b) => h('button', { class: 'dks-cell' + (l.fases >> b & 1 ? ' on' : ''), onClick: () => { l.fases ^= 1 << b; painel(); } }))]).flat()));
        f.append(h('div', { class: 'row tight' }, h('button', { onClick: gravar }, 'Salvar'), h('button', { class: 'ghost', onClick: () => { form = null; kb.select(() => false); } }, 'Cancelar')));
        return f;
      }
      function gravar() {
        const x = copia(form), l = [...sel], tp = tipo;
        if (tp === 'MT' ? !x.tocar || !x.segurar : ['TGL', 'END'].includes(tp) ? !x.tocar : tp === 'MPT' ? !x.some((y) => y.tecla) : tp === 'DKS' && !x.some((y) => y.tecla && y.fases)) return alert('Escolha todas as teclas antes de salvar.');
        const atual = vagaDe(d.camadas[c][l[0]]), i = dupla ? d.pares.findIndex((p) => p.modo && [p.a, p.b].every((k) => l.includes(k))) : atual?.[0] === tp ? atual[1] : livre(tp), vagaPar = i >= 0 ? i : d.pares.findIndex((p) => !p.modo);
        if (dupla ? vagaPar < 0 : i == null) return alert('O teclado não tem mais espaço para esta função. Exclua uma antes.');
        if (!dupla && d.camadas[c][l[0]] === fnDe(c) && !quantasFn(c, l[0]) && !confirm('Esta é a única tecla Fn deste mapa. Sem ela, a camada Fn não abre pelo teclado; pelo app dá para voltar. Continuar?')) return;
        return mudar(`${tp} em ${l.join(' ')} ${JSON.stringify(x)}`, async () => {
          for (const k of l) if (dupla ? parDe(k) >= 0 && parDe(k) !== i || vagaDe(d.camadas[c][k]) : parDe(k) >= 0) await tirar(k);
          if (dupla) { await t.mudarPar(vagaPar, x); d.pares[vagaPar] = x; } else {
            if (tp === 'DKS') { await t.mudarDks(i, x); d.dks[i] = x; } else if (tp === 'MPT') { await t.mudarMpt(i, x); d.mpt[i] = x; } else { const n = i + desvio(t, tp); await t.mudarToque(n, x); d.toques[n] = x; }
            d.camadas[c][l[0]] = await t.gravarTecla(c, l[0], { MT: t.cod.mt, TGL: t.cod.tgl, DKS: t.cod.dks, END: t.cod.end, MPT: t.cod.mpt }[tp] + i); // a tecla só aponta para a função depois de ela estar gravada
          }
          form = null; kb.select(() => false); redesenhar();
        });
      }
    }
    const rotuloCod = (i) => { const v = vagaDe(d.camadas[base()][i]); const x = v && (dentro(v)); return x || fab.get(i) || 0; };

    // ---- macros: o teclado devolve o conteúdo ----
    function painelMacros() {
      if (!d.macros) return semDado();
      acoes ??= lerMacro(d.macros[mac]);
      let gravando = false, antes = 0; const caixa = h('div', { class: 'rec-list' }), num = (v, f) => h('input', { type: 'number', class: 'num', min: 0, max: 60000, value: v, onChange: (e) => { const x = Math.max(0, Math.min(60000, Math.round(+e.target.value) || 0)); e.target.value = x; f(x); } });
      const mostrar = () => caixa.replaceChildren(acoes.length ? h('div', { class: 'acts' }, acoes.map((a, i) => h('div', { class: 'act' }, a.t === 'espera' ? [num(a.ms, (x) => { a.ms = x; }), h('span', { class: 'muted' }, 'ms')] : a.t === 'cru' ? h('span', { class: 'muted' }, String.fromCharCode(...a.bytes).replace(/[^\x20-\x7e]/g, '·')) : [h('span', { class: a.t === 'solta' ? 'up' : 'down' }, { aperta: '↓', solta: '↑', toca: '↓↑' }[a.t]), h('b', {}, nome(a.tecla))], h('button', { class: 'icon-btn', onClick: () => { acoes.splice(i, 1); mostrar(); } }, '✕')))) : h('p', { class: 'muted center' }, 'Clique em "Iniciar gravação" e pressione as teclas no seu teclado.'));
      const parar = () => { gravando = false; bt.textContent = 'Iniciar gravação'; bt.classList.remove('danger'); for (const ev of ['keydown', 'keyup']) removeEventListener(ev, ouvir, true); };
      const ouvir = (e) => { if (!caixa.isConnected) return parar(); const c = codeToHid(e.code); if (!c || e.repeat) return; e.preventDefault(); const agora2 = performance.now(), ms = Math.min(60000, Math.round(agora2 - antes)); if (antes && ms) acoes.push({ t: 'espera', ms }); antes = agora2; acoes.push({ t: e.type === 'keydown' ? 'aperta' : 'solta', tecla: c }); mostrar(); };
      const bt = h('button', { onClick: () => { if (gravando) return parar(); bt.blur(); gravando = true; antes = 0; bt.textContent = 'Parar gravação'; bt.classList.add('danger'); for (const ev of ['keydown', 'keyup']) addEventListener(ev, ouvir, true); } }, 'Iniciar gravação');
      const grava = (l) => { parar(); const i = mac, novos = copia(d.macros); novos[i] = escreverMacro(l); return mudar(`macro M${i + 1}`, async () => { await t.mudarMacros(novos); d.macros = novos; acoes = null; redesenhar(); }); };
      mostrar();
      conteudo.append(h('div', { class: 'content-av' }, h('div', { class: 'row tight fgg-centro' }, bt, h('button', { class: 'ghost', onClick: () => { acoes = []; mostrar(); } }, 'Limpar'), h('button', { onClick: () => grava(acoes) }, 'Salvar')), caixa, nota('Para usar, vá em Teclas > Macros e escolha a tecla.')));
    }

    const nomePerfil = (i) => d.nomesPerfis?.[i] || `Perfil ${i + 1}`;
    function painelPerfis() {
      const importar = async () => { const j = await abrirFgg(t, d); if (j) mudar('importar', () => aplicarFgg(t, d, j, (s) => log('fgg importar:', s)), { reler: true }); };
      const varios = t.perfis > 1;
      const importarTudo = async () => {
        const nomes = Array.from({ length: t.perfis }, (_, i) => nomePerfil(i)), l = await abrirTodos({ nomes, conferir: (j) => conferirFgg(j, t, d) });
        if (!l) return;
        if (sujo.size) await salvar();
        const p = progress('Importando todos os perfis'), meu = d.perfil; let agora = meu;
        const usar = async (i) => { if (i !== agora) { agora = -1; await t.mudarPerfil(i); agora = i; } };
        await mudar('importar todos os perfis', () => importarTodos({ lista: l, nomes,
          cada: async (i, j) => {
            const passo = (s) => { log('fgg importar:', s); p.step(`${nomes[i]} (${l.findIndex((x) => x.i === i) + 1}/${l.length}): ${s.replace('…', '')}`); };
            passo('Ativando o perfil'); await usar(i); const x = await lerTudoFgg(t, passo);
            if (x.incompleto || x.perfil !== i) throw new Error('a leitura do perfil veio incompleta');
            await aplicarFgg(t, x, j, passo);
          },
          voltar: () => { p.step('Voltando ao seu perfil'); return usar(meu); } }), { reler: true }).finally(p.close);
      };
      const todos = async () => { // o teclado só entrega o perfil em uso: ativa um por vez e volta ao de antes
        if (sujo.size) await salvar(); // o que ainda não foi salvo é deste perfil
        const p = progress('Exportando todos os perfis'), meu = d.perfil, nomes = Array.from({ length: t.perfis }, (_, i) => nomePerfil(i)); let agora = meu;
        const usar = async (i) => { if (i !== agora) { agora = -1; await t.mudarPerfil(i); agora = i; } };
        await mudar('exportar todos os perfis', () => exportarTodos({ teclado: t.nome, nomes,
          cada: async (i) => {
            const passo = (s) => p.step(`${nomes[i]} (${i + 1}/${nomes.length}): ${s.replace('…', '')}`);
            passo('Ativando o perfil'); await usar(i); const x = await lerTudoFgg(t, passo);
            if (x.perfil !== i) throw new Error('a leitura do perfil veio incompleta');
            exportarFgg(t, x);
          },
          voltar: () => { p.step('Voltando ao seu perfil'); return usar(meu); } }), { reler: true, falha: FALHA_TODOS }).finally(p.close);
      };
      conteudo.append(h('div', { class: 'v3-perfis' }, varios ? h('div', { class: 'picker-head' }, h('span', { class: 'muted' }, 'Personalize ou escolha um perfil'), h('div', { class: 'row' }, h('button', { disabled: !t.liberado || d.perfil == null, title: NOTA_TODOS, onClick: importarTudo }, 'Importar todos'), h('button', { disabled: !t.liberado || d.perfil == null, title: NOTA_TODOS, onClick: todos }, 'Exportar todos'))) : null, h('div', { class: 'cards' }, h('div', { class: 'card cfg-item on' }, h('div', { class: 'cfg-name' }, icon('Keyboard', 16), t.perfis ? nomePerfil(d.perfil) : 'No teclado'), h('div', { class: 'row' }, h('button', { class: 'ghost', disabled: !t.liberado, onClick: importar }, 'Importar'), h('button', { onClick: () => exportarFgg(t, d) }, 'Exportar'))), ...(t.perfis ? Array.from({ length: t.perfis }, (_, i) => i).filter((i) => i !== d.perfil).map((i) => h('div', { class: 'card cfg-item' }, h('div', { class: 'cfg-name' }, icon('Keyboard', 16), nomePerfil(i)), h('div', { class: 'row' }, h('button', { class: 'ghost', disabled: !t.liberado, onClick: () => mudar(`perfil ${i + 1}`, () => t.mudarPerfil(i), { reler: true }) }, 'Usar este')))) : [])),
        nota(t.perfis ? 'Importar e exportar valem para o perfil em uso.' : 'Estes teclados guardam uma configuração só. Exporte cada uma em um arquivo e importe a que quiser usar.'), varios ? nota(NOTA_TODOS) : null));
    }
    function painelConfig() {
      const linha = (n, v) => h('p', { class: 'v3-dado' }, h('span', { class: 'muted' }, n), h('b', {}, v ?? '—'));
      conteudo.append(h('div', { class: 'v3-cartoes' }, cartao('Sobre o teclado', linha('Nome', t.nome), linha('Firmware', t.versao), linha('Protocolo', t.protocolo)),
        cartao('Configurações', toggle({ label: 'Ajustar o tamanho do app à janela', value: ajustaJanela(), onChange: (v) => { mudarAjuste(v); dispatchEvent(new Event('resize')); } })),
        cartao('Ajuda', nota('Suporte em teste neste app. Exporte a configuração antes de mudar; se algo sair errado, copie o log e envie.'), h('div', { class: 'row tight' }, h('button', { class: 'ghost', onClick: copiarLog }, 'Copiar log'), (daFabrica || t.restaura) && h('button', { class: 'ghost', disabled: !t.liberado, onClick: restaurarTeclas }, 'Restaurar teclas de fábrica'))),
        t.familia === 'fgg' && t.tipo !== 'mix' && painelFirmwareFgg(t.dev, { antes: async () => { await pararVivo(); if (sujo.size) await salvar(); await t.fechar(); }, sair })));
    }
    function painel() { conteudo.replaceChildren(); ({ luz: painelLuz, performance: painelPerformance, teclas: painelTeclas, avancadas: painelAvancadas, macros: painelMacros, perfis: painelPerfis, config: painelConfig })[pagina](); if (!t.liberado && !['perfis', 'config'].includes(pagina)) conteudo.querySelectorAll('input, button:not([data-lista])').forEach((e) => { if (!e.closest('.v1-travel')) e.disabled = true; });  marcarPincel(); }

    topoKb.append(h('div', { class: 'left' }), h('div', { class: 'v1-meio' }, kb.el, camadas, estado), direita);
    casca.montar(h('div', { class: 'v1 v3 v3-casca v1-casca fgg-casca' }, casca.cabecalho({ nome: t.nome, serie: null, testado: TESTADOS.includes(t.dev.productId), sair: desconectar }),
      h('div', { class: 'body' }, casca.lateral(h('div', { class: 'config-wrap' }, h('button', { class: 'config-btn', onClick: () => ir('perfis') }, icon('Keyboard', 20), h('span', {}, 'Perfis', h('small', {}, t.perfis ? nomePerfil(d.perfil) : 'No teclado')), icon('ChevronRight'))), h('nav', { class: 'menu' }, itens)),
        h('main', { class: 'page' }, !t.liberado && h('p', { class: 'warn small' }, `Só leitura: ${t.motivo}. O app não muda nada neste teclado. Copie o log e envie para vermos.`), t.recado && h('p', { class: 'muted small' }, t.recado), d.incompleto && t.liberado && h('p', { class: 'warn small' }, 'O teclado não respondeu a uma parte das perguntas, então alguns valores podem faltar, também no arquivo exportado. Copie o log e envie para vermos.'), topoKb, h('div', { class: 'v3-embaixo' }, abas, embaixo)))));
    menu(); painel();
  }
  await carregar();
}
