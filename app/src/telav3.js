// Tela dos teclados do qmk.top (terceira família). Distribuição das telas como a do site, no nosso visual: menu à esquerda, teclado no centro com os atalhos ao lado, abas embaixo com a lista na vertical. Comandos em v3.js; teclas avançadas e macros em v3avancadas.js; arquivo em v3arquivo.js.
// Firmware e imagens da telinha ficam de fora.
import { corCurso } from './tema.js';
import { icon } from './icons.js';
import { completarRelato } from './relato.js';
import { h, dicaSerie, log, stepper, slider, toggle, rgbToHex, hexToRgb } from './ui.js';
import { store, ROWS, physicalKeys } from './store.js';
import { escala, ajustaJanela, mudarAjuste } from './escala.js';
import { createKeyboard } from './keyboard.js';
import { arrastavel } from './arrastar.js';
import { pincelLigado, usarPincel, soltarPincel, marcarPincel, notaPincel } from './pincel.js';
import { graficoCurso } from './graficocurso.js';
import { regua } from './regua.js';
import { montarKnobs } from './knob.js';
import { COL, COR_SERVICO, OPCIONAIS, RT, RT_NORMAL, LUGARES, POR_TECLA, POLLING, hexa } from './v3.js';
import { seloV3, lerFns, modoNaTecla, ehVoltaV3, quadroModoFnV3, luzesSistemaV3, botaoRestaurarV3 } from './v3paws.js';
import { painelMouse } from './mouse.js';
import { painelPresetsV3 } from './v3presets.js';
import { usarPatch, usarLateral, MODOS_FN, fnDe, nomeV3 as nomeDaV3, explicaV3, cuidado, ehFn, listaFuncoes, listaPatch, abasPatch, CAMADAS, doItem, PASSOU, NADA, EM_BRANCO } from './v3funcoes.js';
import { caractereDa, semEspaco, sequenciaDe } from './altcode.js';
import { quadroCaracteres } from './telacaracteres.js';
import { painelAvancadasV3, painelMacroV3, macroAberto, abrirMacroV3, tipoV3, TIPOS } from './v3avancadas.js';
import { painelStickyV3, ehStickyV3, temSocd, temSticky, temTapHold, lerTH } from './v3opcoes.js';
import { desenhar as formato, desenharModelo, emFileiras, vazio, ESSENCIAIS } from './v3desenho.js';
import { rodaV3 } from './v3cor.js';
import { painelCapsV3, corCaps, LUGAR_CAPS, cartaoLuzV3, chaveCores, separarLuzes, corVista, imagemDe, olharLuz, painelAvisoV3, temAviso, temLuzPropria, temVivo, corAviso, temTecla, poeTecla } from './v3luz.js';
import { painelSwitchesPatch, ehVaga, nomeVaga } from './v3switches.js';
import { mostraFirmwareV3, painelFirmwareV3 } from './v3firmware.js';
import { exportarV3, abrirV3, aplicarV3, MACROS_VELHOS, prepararV3 } from './v3arquivo.js';
import { progress } from './configfile.js';
import { abrirTodos, exportarTodos, importarTodos, FALHA_TODOS, NOTA_TODOS } from './saida.js';

const LUZES = { 0: 'Apagada', 1: 'Cor fixa', 2: 'Respiração', 3: 'Espectro', 4: 'Onda', 5: 'Ondulação', 6: 'Gotas', 7: 'Cobra', 8: 'Ao apertar', 9: 'Convergir', 10: 'Senoide', 11: 'Caleidoscópio', 12: 'Linha', 13: 'Cor por tecla', 14: 'Laser', 15: 'Onda circular', 16: 'Colorido', 17: 'Chuva', 18: 'Meteoro', 19: 'Apaga ao apertar', 23: 'Trem', 24: 'Fogos' };
const LADOS = ['Apagada', 'Cor fixa', 'Respiração', 'Espectro', 'Onda', 'Cobra'];
const SENTIDOS = { 4: ['→', '←', '↓', '↑'], 7: ['Em Z', 'Em círculo'], 11: ['Para fora', 'Para dentro'], 12: ['→', '←'], 15: ['Anti-horário', 'Horário'], 24: ['→', '←'] };
// O que cada modelo mostra, como no hub oficial da MonsGeek e da Akko (fichas com hub: 1, geradas por tools/monsgeek-hub.py; 02/01/2027).
// Efeitos, na ordem do hub: número, :sentidos que ele oferece, n = sem cor, s = sem velocidade
const EFEITOS = {
  O: '4:0123 5 6 7:01 8 9 10 11:01 19 12:01 14 15:01 16 17 18 1s 2 3n 13', rx: '4:0123 5 6 7:01 8 9 10 11:01 19 12:01 14 15:01 16 17 18 0 1s 2 3n 13',
  Le: '1s 2 18 5 23 17 9 7:01 3n 4:23 6 8 10 11:01 12 14 15:01 16 19 24:01 13', ML: '1s 2 18 5 23 17 9 7:01 3n 4:23 6 8 10 11:01 12n 14 15:01 16 19 24:01 13', Qs: '1s 2 18 5 23 17 9 7:01 3n 4:0123 6 8 10 11:01 12n 14 15:01 16 19 24:01 13',
  tu: '1s 18 2 5 8 7:01 6 3n 4:23 24:01 11:01 15:01 12 23 10 17 16 19 9 14 13',
};
// luz lateral: /velocidade máxima (sem ela, não há velocidade), r = só arco-íris
const LATERAIS = { cr: '1 2/3 3n/3 4/4 0', ve: '4/3 5/3 0 1 2/3 3n/3', eu: '4/4 3n/4 1 0', Cg: '4/3 0 1 2/3 3n/3', NL: '4/3 5/3 1 2/4 3n/4 0', BL: '4r/3 1 2/3 3n/3 0', Sm: '4/4 3n/4 1 2/4 0', OL: '4r/3 1 2/3 3n/3' };
const lerEfeitos = (txt) => txt?.split(' ').map((x) => { const [, m, op, s, v] = /^(\d+)([nrs]*)(?::(\d+))?(?:\/(\d))?$/.exec(x); return { m: +m, semCor: op.includes('n') || +m === 0, arco: op.includes('r'), semVel: op.includes('s'), sentidos: s ? [...s].map(Number) : null, vel: v ? +v : 0 }; });
// FUN60 Pro e Ultra: não há luz lateral. O firmware atende 08 e 88 com a própria luz principal (Victor notou; medido no simulador, 27/12/2026)
const SEM_LATERAL = [2304, 2307], temLateral = (t) => !(t.semLateral ?? SEM_LATERAL.includes(t.info?.id));
const MAPEAR = ['combo', 'caracteres', 'macros', 'funcoes', 'desativar', 'especial', 'midia', 'f-luz', 'controle', 'conexao', 'mouse', 'combine', 'presets'], CURSOS = ['curso', 'morta', 'switches'], AVANCADAS = TIPOS.map(([n]) => n);
const TESTADOS = [2959]; // provados num teclado de verdade: Epomaker G84 HE. Os outros mostram "não testado"
const SO_ULTIMA = [2307, 2304]; // FUN60 Ultra e Pro: no firmware, oficial ou com o patch v1, o SOCD só tem "a última vence" (simulador, 26/12/2026); o v2 acrescenta o resto
let switches = {};
const lembrar = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, JSON.stringify(v)); return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

// parou() -> true = a leitura não serve mais (o perfil mudou de novo): o resto vem vazio, sem perguntar nada ao teclado
export async function lerTudoV3(t, passo = () => {}, parou = () => false) {
  const muda = /teclas|coluna|DKS/;
  const le = async (rotulo, f) => { if (parou()) return null; try { const v = await f(); if (!muda.test(rotulo)) log(`v3 ${rotulo}:`, v); return v; } catch (e) { log(`✗ v3 ${rotulo}: ${e?.message || e}`); return null; } };
  const d = {}, perto = (n) => n != null && n < 8;
  if (t.sub) {
    d.opcoes = await le('opções', () => t.opcoes()); // antes das teclas: na gen2 diz qual Fn está em uso
    d.perfil = await le('perfil', () => t.perfil());
    d.luz = await le('luz', () => t.luz()); d.lado = temLateral(t) ? await le('luz lateral', () => t.lateral()) : null;
    d.debounce = await le('debounce', () => t.debounce()); d.repouso = await le('repouso', () => t.repouso()); d.auto = await le('sistema automático', () => t.autoSistema());
    if (t.sub === 'gen2') { d.polling = await le('polling', () => t.polling()); d.recursos = await le('recursos', () => t.recursos()); }
    if (perto(d.perfil)) {
      passo('Lendo as teclas…');
      d.base = await le('teclas', () => t.mapa(d.perfil)); 
      if (t.paws) { await le('patch', () => t.lerPatch()); d.fns = await le('teclas da Fn', () => lerFns(t, d.perfil)); d.fn = d.fns?.[t.fnTela] ?? null; d.ops = await le('opções', () => t.lerOpcoes(d.perfil)); d.caps = await le('cor do Caps Lock', () => t.lerCaps(d.perfil)); } // as três camadas; d.fn = a aberta na tela
      else d.fn = await le('teclas da Fn', () => t.mapa(d.perfil, { fn: true }));
      if (t.magnetico && d.base) {
        passo('Lendo o acionamento…');
        const col = {}; let ok = true;
        for (const [n, c] of Object.entries(COL)) if (![COL.acoes, COL.calibracao, ...OPCIONAIS].includes(c)) { col[c] = await le(`coluna ${n}`, () => t.coluna(c)); ok &&= !!col[c]; }
        d.sub = [null]; for (let s = 1; s < 4; s++) { d.sub.push(await le(`teclas do mapa ${s}`, () => t.mapa(d.perfil, { sub: s }))); ok &&= !!d.sub[s]; }
        col[COL.acoes] = Array.from({ length: 128 }, () => [0, 0, 0, 0]);
        if (ok) for (let k = 0; k < LUGARES; k++) if (tipoV3({ col }, k) === 'DKS') col[COL.acoes][k] = (await le(`DKS ${k}`, () => t.acoesDks(k))) ?? [0, 0, 0, 0];
        if (ok && t.sub === 'gen2') { // existem só nas versões mais novas; fora delas a resposta não faz sentido
          if (t.revisao >= 0x400 || t.temTopo) { const v = await le('coluna topo', () => t.coluna(COL.topo)); if (v?.slice(0, LUGARES).every((x) => (t.temMeio ? x & 31 : x) <= 25)) { col[COL.topo] = v; t.juntarMeio(col); } }
          if (t.temVagas) d.vagas = await le('switches da lista', () => t.lerVagas());
          if (t.revisao >= 0x300) { const v = await le('coluna switches', () => t.coluna(COL.switches)); if (v?.slice(0, LUGARES).every((x) => switches[x] || (d.vagas && ehVaga(x)))) col[COL.switches] = v; }
        }
        if (ok) d.col = col;
      }
    }
  }
  log('v3 pacotes:', t.trafego.filter(([p]) => p[0] !== 0x8f).map(([p, r]) => `${hexa(p)}>${r ? hexa(r) : '-'}`).join(' '));
  t.trafego = [];
  return d;
}

// a tela de baixo ocupa só o que sobra da janela: se não couber, diminui até caber; no limite de leitura, rola por dentro
const MENOR = 0.7;
export function encaixar(el) {
  let quadro = 0;
  const cabe = () => el.scrollHeight <= el.clientHeight + 1;
  const ajustar = () => { quadro = 0; if (!el.isConnected) return; for (let z = 1; z >= MENOR - 0.001; z -= 0.03) { el.style.zoom = z; if (cabe()) return; } el.style.zoom = MENOR; };
  const pedir = () => { quadro ||= requestAnimationFrame(ajustar); };
  new MutationObserver((l) => { if (l.some((m) => m.target === el)) ajustar(); else if (!cabe()) pedir(); }).observe(el, { childList: true, subtree: true }); // leitura ao vivo muda textos sem parar: só refaz se passar do tamanho
  let antes = ''; new ResizeObserver(() => { const p = el.parentElement, agora = p && `${p.clientWidth}x${p.clientHeight}`; if (agora !== antes) { antes = agora; pedir(); } }).observe(el);
}

export async function mostrarV3(app, t, { nomeUsb, topo, rodape, sair, hid, casca }) {
  let modelo = null;
  try { modelo = (await import('./v3nomes.json')).default[t.info.id]; } catch (e) { log(`✗ v3 lista de modelos: ${e?.message || e}`); }
  let hw = null, ficha = null, hz8 = []; // hw = o que o modelo tem de fato. ficha = limites e switches do programa oficial (n = nomes que ele dá neste modelo). Com o firmware MadCatPAWS, valem os dele
  try { const f = (await import('./v3fichas.json')).default, x = f.fichas[t.info.id] ?? null; switches = { ...f.switches, ...x?.n }; hw = x; ficha = t.paws ? null : x; hz8 = f.hz8; if (x?.hub) t.semLateral = !x.l; } catch (e) { log(`✗ v3 fichas: ${e?.message || e}`); }
  let desenho = null, semTecla = new Set(); // o desenho certo deste modelo e os lugares de fábrica que não são tecla nele
  try { const f = (await import('./v3layouts.json')).default, n = f.m[t.info.id]; if (n != null) { desenho = f.d[n]; semTecla = new Set(f.s[t.info.id]); } } catch (e) { log(`✗ v3 desenhos: ${e?.message || e}`); }
  log('v3 desenho:', desenho ? `do modelo, ${desenho.length / 5} teclas` : 'aproximado');
  const [nome, marca] = (modelo ?? '').split('|'), titulo = nome || nomeUsb || 'Teclado';
  log('v3 modelo:', t.info.id, modelo ?? 'fora da lista');
  usarPatch(t.paws, t.semMac); usarLateral(temLateral(t));
  if (t.paws) log(`${titulo} MadCat reconhecido: firmware MadCatPAWS v${t.paws.versao}, funções habilitadas.`);
  if (t.pawsVelho) log(`Firmware MadCatPAWS v${t.pawsVelho} no teclado: antigo, sem suporte. Grave a versão atual.`);
  completarRelato({ modelo: `${[marca, titulo].filter(Boolean).join(' ')} (modelo ${t.info.id})` });
  let pagina = 'teclas', camada = 'base', aba = 'combo', aberto = false, sel = [], ocupado = false, d, todos = false, conhecidas = new Set(), pincel = null, aoSair = null, lendo = false, olhando = false;
  const estadoKnob = { qual: 0, recolhido: false };
  // os números da cor fixa e do arco-íris mudam com o modelo (hub: d); fora da lista, vale a regra por marca. O teclado não diz
  const [nArco, nFixa] = hw?.d ?? (/akko|monsgeek/i.test(modelo ?? '') ? [7, 8] : [8, 7]), FIXA = () => nFixa, ARCO = () => nArco, efeitos = hw?.hub ? lerEfeitos(EFEITOS[hw.e]) ?? [] : Object.keys(LUZES).filter((m) => +m).map((m) => ({ m: +m, sentidos: SENTIDOS[m]?.map((_, i) => i) })), laterais = lerEfeitos(LATERAIS[hw?.l]) ?? LADOS.map((_, m) => ({ m, vel: 4 }));
  t.corFixa = nFixa;
  const aviso = h('p', { class: 'muted' }, 'Lendo o teclado…');

  // em Cor por tecla, o teclado guarda uma cor de serviço no lugar da cor dos efeitos (COR_SERVICO): a verdadeira fica lembrada aqui, por perfil, e volta nos outros efeitos
  function acertarCor(luz, perfil = d.perfil) {
    const chave = `v3-cor-efeitos-${t.info.id}-${perfil}`, geral = `v3-cor-efeitos-${t.info.id}`, { R, G, B } = luz?.rgb ?? {};
    if (luz && luz.modo !== POR_TECLA) { lembrar(chave, luz.rgb); lembrar(geral, luz.rgb); }
    else if (luz && R === COR_SERVICO.R && G === COR_SERVICO.G && B === COR_SERVICO.B) luz.rgb = lembrar(chave) ?? lembrar(geral) ?? { R: 255, G: 255, B: 255 };
    return luz;
  }
  const coresDe = (perfil) => lembrar(chaveCores(t, perfil)) ?? {};
  let corViva = null, vivoLigado = lembrar(`v3-luz-viva-${t.info.id}`) ?? true, olhada = 0, avisoAberto = null; // luz do teclado no desenho; aviso de troca aberto na tela
  async function parar() { const f = aoSair; aoSair = null; try { await f?.(); } catch (e) { log(`✗ v3 leitura ao vivo: ${e?.message || e}`); } }
  async function carregar() {
    lendo = true; guardados.clear();
    try { await lerEDesenhar(); } finally { lendo = false; }
  }
  async function lerEDesenhar() {
    await parar(); sel = [];
    app.replaceChildren(h('div', { class: 'connect' }, topo(), aviso, rodape()));
    d = await lerTudoV3(t, (s) => { aviso.textContent = s; });
    acertarCor(d.luz); await separarLuzes(t, d, lembrar);
    d.ficha = ficha; d.soUltima = SO_ULTIMA.includes(t.info.id) && !temSocd(t, d); d.cores = coresDe(d.perfil); // o teclado não devolve as cores por tecla: a cópia fica neste navegador
    if (d.base) guardados.set(d.perfil, d);
    desenhar();
  }
  // outro perfil, sem apagar a tela (pedido do Victor). O que já foi aberto aparece na hora, e a leitura por trás só confere; o novo entra quando a leitura termina.
  // Durante a leitura não dá para mudar nada: a gravação poderia partir de dados velhos. Se o perfil mudar de novo no meio, larga e vai para o último
  const guardados = new Map(); // perfil -> dados. carregar() esvazia (importação, padrão de fábrica, falha)
  let alvo = null, outro = null;
  async function trazer(n) {
    if (lendo) return;
    lendo = true;
    try {
      await parar();
      for (;;) {
        alvo = n; outro = null;
        const g = guardados.get(n);
        if (g) { d = g; if (d.fns) d.fn = d.fns[t.fnTela]; d.cores = coresDe(n); sel = []; desenhar(); }
        const raiz = app.firstChild, nome = raiz.querySelector('.config-btn small');
        raiz.inert = true; raiz.classList.toggle('v3-trocando', !g); if (nome) nome.textContent = `${nomePerfil(n)} · lendo…`;
        const x = await lerTudoV3(t, undefined, () => outro != null), agora = outro ?? await t.perfilQuieto();
        if (app.firstChild !== raiz) return;
        if (!t.dev?.opened) { log('✗ v3: o teclado desconectou durante a leitura'); return sair(); }
        if (agora != null && agora < 8 && agora !== n) { n = agora; continue; }
        if (x.perfil !== n || Object.keys(d).some((c) => d[c] != null && x[c] == null && !['ficha', 'cores', 'lugares'].includes(c))) { guardados.clear(); return await lerEDesenhar(); } // leitura incompleta
        acertarCor(x.luz, n); await separarLuzes(t, x, lembrar); x.ficha = ficha; x.soUltima = d.soUltima; x.cores = coresDe(n);
        if (g && Object.keys(x).every((c) => JSON.stringify(x[c]) === JSON.stringify(g[c]))) { if (nome) nome.textContent = nomePerfil(n); return; }
        d = x; guardados.set(n, d); sel = []; return desenhar();
      }
    } finally { alvo = null; lendo = false; if (app.firstChild) app.firstChild.inert = false; }
  }
  // o perfil trocado pelas teclas do teclado: mostra o novo (trazer). Pergunta quando o teclado avisa e, por garantia, a cada 2 s com a página à vista.
  // Nunca no meio de uma leitura, gravação, calibração, leitura ao vivo, janela aberta ou arrasto; a próxima volta pega
  const livre = () => !lendo && !ocupado && !t.calibrando && !aoSair && !document.hidden && t.dev?.opened && !document.querySelector('dialog[open]') && !document.body.classList.contains('arrastando');
  async function verPerfil() {
    if (alvo != null && !olhando) { // trocou de novo enquanto o app lia o anterior
      olhando = true;
      try { const n = await t.perfilQuieto(); if (n != null && n < 8 && alvo != null && n !== alvo && await t.perfilQuieto() === n && alvo != null) outro = n; } finally { olhando = false; }
      return;
    }
    if (olhando || !livre() || !d || d.perfil == null) return;
    olhando = true;
    try {
      const n = await t.perfilQuieto();
      if (n === d.perfil && t.paws && d.opcoes && livre()) return await verChave();
      if (n == null || n > 7 || n === d.perfil || !livre() || await t.perfilQuieto() !== n || !livre()) return; // duas respostas iguais, para uma leitura ruim não refazer a tela
      log(`⇠ teclado: perfil ${n + 1}`);
      olhando = false; await trazer(n);
    } finally { olhando = false; }
  }
  // a chave Windows/Mac do teclado mudou: mostra as camadas Fn do outro sistema
  async function verChave() {
    const s = await t.sistemaQuieto();
    if (!(s === 0 || s === 1) || s === d.opcoes.sistema || await t.sistemaQuieto() !== s || !livre()) return;
    olhando = false; await trazerSistema(s, true);
  }
  async function trazerSistema(s, veio = false) {
    await mudar(`sistema: ${s ? 'Mac' : 'Windows'}`, async () => { if (!veio) await t.mudarSistema(s); d.opcoes.sistema = s; guardados.clear(); d.fns = await lerFns(t, d.perfil); d.fn = d.fns[t.fnTela]; guardados.set(d.perfil, d); });
    desenhar();
  }
  async function acompanharPerfil() {
    let espera = 0, ditos = 0, ultimo = '';
    await t.ouvirAvisos((b, id) => {
      const x = `${id}:${hexa(b.slice(0, 8))}`;
      if (x !== ultimo && ditos++ < 60) log('⇠ teclado (v3):', ultimo = x); // no Log, para um dia sabermos o formato
      clearTimeout(espera); espera = setTimeout(verPerfil, 150);
    });
    const volta = setInterval(() => { if (!t.avisos) return clearInterval(volta); verPerfil(); }, 2000); // desconectou: fechar() tira os avisos
  }

  // uma gravação por vez; falhou, relê tudo para a tela mostrar o que ficou no teclado
  async function mudar(rotulo, f, { reler = false, falha = 'O teclado não confirmou a mudança. Copie o log e envie para vermos.' } = {}) {
    if (ocupado || lendo) return;
    await parar(); ocupado = true; app.firstChild.inert = true;
    let falhou = false;
    try { log(`v3 → ${rotulo}`); await f(); log(`v3 ← ${rotulo}: ok`); } catch (e) { falhou = true; log(`✗ v3 ${rotulo}: ${e?.message || e}`); log('v3 pacotes:', t.trafego.slice(-30).map(([p, r]) => `${hexa(p)}>${r ? hexa(r) : '-'}`).join(' ')); }
    ocupado = false; if (app.firstChild) app.firstChild.inert = false; t.trafego = [];
    if (falhou) alert(falha);
    if (falhou || reler) await carregar();
    return !falhou;
  }

  // o nome de cada perfil fica neste navegador: não conhecemos comando que o guarde no teclado
  const nomes = lembrar(`v3-nomes-${t.info.id}`) ?? {}, nomePerfil = (i) => nomes[i] || `Perfil ${i + 1}`;
  const trocarPara = async (i) => { if (t.calibrando) return alert('Termine a calibração antes de sair desta aba.'); if (i !== d.perfil && await mudar(`perfil ${i + 1}`, () => t.trocarPerfil(i))) await trazer(i); };
  async function lerAtivo(i, passo) {
    const x = await lerTudoV3(t, (s) => passo(s.replace('…', ''))); acertarCor(x.luz, i); x.cores = coresDe(i);
    if (x.perfil !== i || ['base', 'fn', 'luz', 'col'].some((c) => d[c] && !x[c])) throw new Error('a leitura do perfil veio incompleta');
    return x;
  }
  // o teclado só entrega o perfil ativo inteiro: para exportar ou importar outro, ativa, faz e volta ao que estava, mesmo se falhar
  async function noPerfil(i, passo, f) {
    const meu = d.perfil;
    try {
      let x = d;
      if (i !== meu) {
        passo('Ativando o perfil'); await t.trocarPerfil(i); x = await lerAtivo(i, passo);
      }
      await f(x);
    } finally { if (i !== meu) { passo('Voltando ao seu perfil'); await t.trocarPerfil(meu); } }
  }
  function exportarPerfil(i) {
    const p = progress('Exportando o perfil');
    return mudar(`exportar perfil ${i + 1}`, () => noPerfil(i, p.step, (x) => exportarV3(t, x, titulo, nomePerfil(i), p.step)), { falha: 'Não foi possível exportar o perfil. Copie o log e envie para vermos.' }).finally(p.close);
  }
  function exportarTodosV3(quantos) {
    const p = progress('Exportando todos os perfis'), meu = d.perfil, nomesT = Array.from({ length: quantos }, (_, i) => nomePerfil(i)); let agora = meu;
    const usar = async (i) => { if (i !== agora) { await t.trocarPerfil(i); agora = i; } };
    return mudar('exportar todos os perfis', () => exportarTodos({ teclado: titulo, nomes: nomesT,
      cada: async (i) => {
        const passo = (s) => p.step(`${nomesT[i]} (${i + 1}/${quantos}): ${s}`);
        let x = d; if (i !== meu) { passo('Ativando o perfil'); agora = -1; await t.trocarPerfil(i); agora = i; x = await lerAtivo(i, passo); } else await usar(i);
        await exportarV3(t, x, titulo, nomesT[i], passo);
      },
      voltar: () => { p.step('Voltando ao seu perfil'); return usar(meu); } }), { falha: FALHA_TODOS }).finally(p.close);
  }
  async function gravarArquivo(i, x, j, passo) {
    await aplicarV3(t, x, j, (s) => { passo(s); log('v3 importar:', s); });
    lembrar(chaveCores(t, i), j.cores ?? {});
    const c = j.luz?.rgb; if (c && !['R', 'G', 'B'].every((k) => c[k] === COR_SERVICO[k])) lembrar(`v3-cor-efeitos-${t.info.id}-${i}`, c);
    log('Configuração importada.');
  }
  async function importarTodosV3(quantos) {
    let velhos = false;
    const nomesT = Array.from({ length: quantos }, (_, i) => nomePerfil(i)), l = await abrirTodos({ nomes: nomesT, conferir: (j) => { const { erro, extras } = prepararV3(j, t); velhos ||= extras; return erro; } });
    if (!l || ocupado) return;
    if (velhos) alert(MACROS_VELHOS);
    const p = progress('Importando todos os perfis'), meu = d.perfil; let agora = meu;
    return mudar('importar todos os perfis', () => importarTodos({ lista: l, nomes: nomesT,
      cada: async (i, j) => {
        const passo = (s) => p.step(`${nomesT[i]} (${l.findIndex((x) => x.i === i) + 1}/${l.length}): ${s}`);
        passo('Ativando o perfil'); if (i !== agora) { agora = -1; await t.trocarPerfil(i); agora = i; }
        await gravarArquivo(i, await lerAtivo(i, passo), j, passo);
      },
      voltar: async () => { p.step('Voltando ao seu perfil'); if (agora !== meu) await t.trocarPerfil(meu); } }), { reler: true }).finally(p.close);
  }
  async function importarPerfil(i) {
    const j = await abrirV3(t, nomePerfil(i));
    if (!j || ocupado) return;
    const p = progress('Importando a configuração');
    await mudar(`importar perfil ${i + 1}`, () => noPerfil(i, p.step, (x) => gravarArquivo(i, x, j, p.step)), { reler: true, falha: 'A importação parou no meio e o perfil pode estar incompleto. Veja o log (clique na versão, embaixo do menu) e importe de novo.' }).finally(p.close);
  }

  // a janela mudou de tamanho: refaz só se o teclado tiver de mudar, e nunca no meio da calibração ou de uma gravação
  let unidade = null, tamanho = 0, espera = 0;
  addEventListener('resize', function aoMudar() {
    if (!t.dev?.opened && t.dev) return removeEventListener('resize', aoMudar);
    clearTimeout(espera); espera = setTimeout(async () => { if (!app.querySelector('.v3-casca:not(.v1-casca)') || ocupado || t.calibrando || !unidade || Math.abs(unidade() - tamanho) < 1) return; await parar(); sel = []; desenhar(); }, 300);
  });

  function desenhar() {
    if (t.paws && !aberto) { aberto = true; pagina = d.col ? 'performance' : 'teclas'; aba = d.col ? 'curso' : 'combo'; } // abre onde o MK60 abre
    const lugar = (k) => k.col * ROWS + k.row, conteudo = h('div', { class: 'content' }), dado = (n, v) => h('div', {}, h('span', { class: 'muted small' }, n), h('b', {}, v ?? '—'));
    const opcoes = (itens, atual, f) => itens.map((n, i) => h('button', { class: 'ghost' + (i === atual ? ' on' : ''), onClick: () => i !== atual && f(i) }, n));
    // nenhuma tecla é bloqueada (Victor, 24/12/2026: "remove as travas"); só pergunta antes do que pode apagar ou travar. true = pode seguir
    const seguro = (k, v) => {
      if (camada === 'fn' && t.fnEstraga) { alert('Este teclado está no modo Mac, e nele o firmware do FUN60 grava a camada Fn em cima dos macros 5 e 6, sem salvar a tecla. Passe o teclado para Windows e tente de novo.'); return false; }
      const p = camada === 'fn' && !t.paws && ehFn(d.base[k]) && !vazio(v) ? 'Esta é a própria tecla Fn. Com uma função aqui, a camada Fn pode ficar presa ao soltar a tecla; isso ainda não foi testado. Se acontecer, limpe esta tecla pelo app. Continuar?'
        : camada === 'base' && ehFn(d.base[k]) && !ehFn(v) && d.base.filter(ehFn).length === 1 ? 'Esta é a única tecla Fn deste perfil. Sem ela, a camada Fn não abre; para voltar, coloque a Fn em outra tecla pelo app. Continuar?' : null;
      return [p, cuidado(v)].every((x) => !x || confirm(x));
    };
    // macro que escreve um caractere aparece como ele, depois que a tela Caracteres leu os macros
    const carDoMacro = (m) => caractereDa(m?.acoes.map((a) => [a.aperta, a.tecla])), nomeV3 = (v) => (v?.[0] === 9 && carDoMacro(t.lidos?.[v[2]])) || nomeDaV3(v);
    const daBase = (i) => nomeV3(tipoV3(d, i) === 'MT' ? d.sub[1][i] : d.base[i]), naFn = (i) => !vazio(d.fn?.[i]), volta = (i) => !!t.paws && camada === 'fn' && ehVoltaV3(d, i, t.fnTela + 1);
    // a tecla vazia numa camada Fn: de onde vem a função dela. A v5 desce uma camada por vez, como o MK60; antes, ia direto para a principal
    const herda = (i) => { for (let n = t.paws && t.temMouse && d.fns ? t.fnTela - 1 : -1; n >= 0; n--) if (!vazio(d.fns[n][i])) return [`△ Vale o mesmo que na Fn${n + 1}:`, explicaV3(d.fns[n][i])]; return ['', t.paws ? '△ Vale o mesmo que na camada principal.' : 'Sem função na Fn: vale o mesmo que na camada principal.']; };
    const nomeNaTela = (i) => (camada === 'fn' && naFn(i) ? nomeV3(d.fn[i]) : daBase(i));
    const vivo = new Map(), fundo = new Map(); let kb = null, fileiras = true;
    if (d.base) {
      fileiras = emFileiras(d.base);
      // o mapa tem 126 lugares, mais do que o teclado tem de teclas. Só entra o que tem função; só na Fn, vale para quem não tem desenho próprio, e se forem poucos (há firmware que preenche a Fn inteira)
      const soFn = desenho ? [] : Array.from({ length: LUGARES }, (_, k) => k).filter((k) => vazio(d.base[k]) && !vazio(d.fn?.[k]));
      for (let k = 0; k < LUGARES; k++) if (!vazio(d.base[k])) conhecidas.add(k);
      if (soFn.length <= 12) soFn.forEach((k) => conhecidas.add(k));
      if (fileiras && !desenho) ESSENCIAIS.forEach((k) => conhecidas.add(k));
      const usados = todos && !desenho ? new Set(Array.from({ length: LUGARES }, (_, k) => k)) : conhecidas;
      if (desenho) {
        const tem = new Set(desenho.filter((_, i) => i % 5 === 0)), r = desenharModelo(desenho, [...usados].filter((k) => !tem.has(k) && !semTecla.has(k)).sort((a, b) => a - b));
        d.lugares = r.lugares; store.styles = r.estilos;
      } else { d.lugares = [...usados]; store.styles = formato(usados, fileiras); }
      // até 51 px por tecla; menos nos modelos mais altos ou largos, para sobrar o mesmo lugar embaixo
      unidade = () => { const ks = physicalKeys(), max = (f) => Math.max(...ks.map(f)); return Math.max(34, Math.min(51, 0.3 * innerHeight / escala / max((k) => k.y + k.h), (innerWidth / escala - 740) / max((k) => k.x + k.w))); };
      const mm = (c, k) => `${t.emMm(c, d.col[c][k])}`, rt = (k) => !!(d.col?.[COL.modo][k] & RT);
      kb = createKeyboard({
        selectable: true, arrasta: () => MAPEAR.includes(aba), unit: (tamanho = unidade()),
        // na Fn: o nome da tecla no canto e a função no meio; sem função, só o nome da tecla, apagado
        label: (k) => nomeNaTela(lugar(k)).replace(/([+/])(?=.)/g, '$1\u200b'),
        badge: (k) => { const i = lugar(k); return camada === 'fn' ? (volta(i) ? 'Toggle' : naFn(i) ? (d.fns && MODOS_FN[fnDe(d.fn[i])?.modo]) || daBase(i) : '') : t.calibrando || (t.paws && CURSOS.includes(aba)) ? '' : tipoV3(d, i) ?? MODOS_FN[modoNaTecla(d, i)?.modo] ?? (ehStickyV3(t, d, i) ? 'Sticky' : ''); },
        classe: (k) => { const i = lugar(k), l = []; if (camada === 'fn') l.push(naFn(i) ? 'na-fn' : 'herdada'); if (k.w < 1.4 && nomeNaTela(i).length > (camada === 'fn' ? 5 : 7)) l.push('longa'); return l.join(' '); },
        dica: (k) => {
          const i = lugar(k); if (camada !== 'fn') { if (tipoV3(d, i) !== 'MT' || !temTapHold(t, d)) return null; const x = lerTH(d, i); return { titulo: daBase(i), linhas: [['Ao tocar', daBase(i)], ['Ao segurar', nomeV3(d.base[i]) || 'Nenhuma'], ...(vazio(x.duplo) ? [] : [['Toque duplo', nomeV3(x.duplo)]])] }; }
          return { titulo: daBase(i), linhas: volta(i) ? [['', `Esta tecla liga a Fn${t.fnTela + 1}, e aqui ela é a volta para a camada principal.`]] : naFn(i) ? [[t.paws ? `Fn${t.fnTela + 1}` : 'Fn', explicaV3(d.fn[i])]] : ehFn(d.base[i]) ? [['', 'É a própria tecla Fn.']] : [herda(i)] };
        },
        cantos: (k) => { const i = lugar(k); if (t.paws && MAPEAR.includes(aba)) return ['', '', camada === 'fn' ? (volta(i) ? 'off' : '') : modoNaTecla(d, i)?.modo === 2 ? 'on' : '']; if (aba === 'morta' && d.col) return [...(d.col[COL.topo] ? [mm(COL.topo, i)] : []), mm(COL.morta, i)]; return aba !== 'curso' || !d.col ? null : rt(i) ? [mm(COL.curso, i), mm(COL.pressionar, i), mm(COL.soltar, i)] : [mm(COL.curso, i)]; },
        color: (k) => {
          const i = lugar(k), a = vivo.get(i);
          if (aba === 'travel') return a > 0.05 ? corCurso(a >= t.emMm(COL.curso, d.col[COL.curso][i])) : null;
          if (aba === 'caps') return i === LUGAR_CAPS ? corCaps(d) : null;
          if (aba === 'aviso') return avisoAberto?.r[0] && temTecla(avisoAberto.r, i) ? corAviso(avisoAberto.r) : null;
          if (aba === 'luz' && corViva && d.luz?.modo !== POR_TECLA) return corVista(corViva[i] ?? [0, 0, 0]);
          return aba === 'luz' && d.luz?.modo === POR_TECLA && d.cores[i] ? rgbToHex(d.cores[i]) : null;
        },
        info: (k) => { const i = lugar(k); return aba === 'calibracao' && t.calibrando && !vazio(d.base[i]) ? { topo: fundo.get(i) >= 1 ? 'Pronta' : 'Falta', pe: `${Math.min(100, Math.round((fundo.get(i) ?? 0) * 100))}%`, classe: fundo.get(i) >= 1 ? 'cal-sim' : 'cal-nao' } : null; },
        onSelect: (l) => {
          if (aba === 'aviso') { if (!l.length || !avisoAberto?.r[0]) return l.length && kb.select(() => false); for (const k of l) poeTecla(avisoAberto.r, lugar(k), !temTecla(avisoAberto.r, lugar(k))); kb.select(() => false); return redesenhar(); }
          if (['travel', 'ajustes', 'calibracao', 'lado', 'caps', 'perfil', 'mais'].includes(aba) || (aba === 'luz' && d.luz?.modo !== POR_TECLA)) return l.length && kb.select(() => false);
          const nova = l.find((k) => !sel.includes(lugar(k))); // em Teclas, uma por vez: a troca não pode ir para duas sem querer
          if (MAPEAR.includes(aba) && l.length > 1) { sel = []; return kb.select((k) => k === (nova ?? l[0])); }
          if (AVANCADAS.includes(aba) && l.length > 2) { const velhas = l.filter((k) => k !== nova); return kb.select((k) => k === nova || k === velhas.at(-1)); }
          const antes = sel.filter((x) => l.some((k) => lugar(k) === x)); // na ordem em que foram escolhidas
          sel = [...antes, ...l.map(lugar).filter((x) => !antes.includes(x))]; if (aba === 'macros' && t.paws && sel.length) abrirMacroV3(d[camada][sel[0]]); painel();
        },
      });
    }
    if (kb) for (const k of kb.keys) if (k.h < 0.5) kb.el.querySelector(`[data-rc="${k.row}-${k.col}"]`).classList.add('fatia'); // botão giratório com uma parte só: continua como tecla
    const topoKb = h('div', { class: 'panel top-panel v3-topo' }), preparar = Object.assign(() => ir('combo'), { vale: () => pagina === 'teclas' && !t.calibrando });
    const knob = kb && montarKnobs({ kb, unidade: tamanho, topo: topoKb, estado: estadoKnob, pode: () => MAPEAR.includes(aba), preparar,
      funcao: (k) => { const i = lugar(k), herdada = camada === 'fn' && !naFn(i); return { texto: herdada ? daBase(i) : nomeNaTela(i) || 'Sem função', herdada }; },
      escolhida: (k) => sel.includes(lugar(k)), escolher: (k) => kb.select((x) => x === k) });
    const noKnob = new Set(knob?.lugares.map(lugar)); // não são teclas magnéticas: ficam fora do curso e da calibração
    // cada item só aparece se o teclado tiver a função. Página do menu -> grupos (abas de cima) -> telas (lista na vertical)
    const quantos = Math.max(ficha?.p ?? 4, d.perfil + 1);
    const g2 = t.sub === 'gen2', semFio = t.info.id !== 2304, MAPA = (limpar) => (t.paws ? abasPatch(semFio) : [...(limpar ? [] : [['presets', 'Predefinições']]), ['combo', 'Combinações'], ['caracteres', 'Caracteres'], ['macros', 'Macros'], ['funcoes', 'Funções'], ['desativar', limpar ? 'Limpar tecla' : 'Desativar tecla']]); // com o patch: as categorias do MK60, e a tecla vazia em Especial
    const DA_LUZ = ['Iluminação', [...(efeitos.length ? [['luz', 'Luz principal']] : []), ...(d.lado && (!ficha || ficha.l) ? [['lado', 'Luz lateral']] : []), ...(d.caps ? [['caps', 'Caps Lock']] : []), ...(temAviso(t) ? [['aviso', 'Aviso de troca']] : [])]];
    const DE_TECLAS = [
        ['Personalizar teclas', MAPA()],
        ['Switches magnéticos', d.col ? [['curso', 'Curso'], ...(d.col[COL.switches] && !hw?.x ? [['switches', 'Modelo do switch']] : []), ...(g2 ? [['calibracao', 'Calibração'], ...(t.temAoVivo ? [['travel', 'Teste de curso']] : [])] : [])] : []],
        ['Teclas avançadas', d.col ? AVANCADAS.map((n) => [n, n === 'SOCD' && !t.paws ? 'Snap (SOCD)' : n]).concat(temSticky(t, d) ? [['sticky', 'Sticky keys']] : []) : []],
        ['Outros ajustes', [['ajustes', 'Outros ajustes']]],
      ];
    // com o nosso firmware: o menu e a arrumação do MK60 (Victor, 27/12/2026)
    const MACRO = ['Macro', [['macros', 'Macro']]], MAPA_PAWS = ['Teclas', MAPA()];
    const PAGINAS = (t.paws ? [
      { id: 'performance', nome: 'Performance', icone: 'Gauge', grupos: [['Performance', d.col ? [['curso', 'Trigger'], ['morta', 'Dead Zone'], ...(d.col[COL.switches] ? [['switches', 'Axis']] : []), ['calibracao', 'Calibration'], ...(t.temAoVivo ? [['travel', 'Travel Test']] : [])] : []]] },
      { id: 'luz', nome: 'Iluminação RGB', icone: 'Sparkles', grupos: [DA_LUZ] },
      { id: 'teclas', nome: 'Teclas', icone: 'Keyboard', grupos: [MAPA_PAWS] },
      { id: 'fn', foraDoMenu: true, grupos: d.fn ? [MAPA_PAWS, MACRO] : [] },
      { id: 'avancadas', nome: 'Teclas avançadas', icone: 'LayoutGrid', grupos: [DE_TECLAS[2]] },
      { id: 'macro', nome: 'Macro', icone: 'SquareCode', grupos: [MACRO] },
      { id: 'mais', nome: 'Configurações', icone: 'Settings', grupos: [['Configurações', [['mais', 'Configurações']]]] },
      { id: 'perfil', nome: 'Perfis', foraDoMenu: true, grupos: [['Perfis', [['perfil', 'Perfis']]]] },
    ] : [
      { id: 'teclas', nome: 'Teclas', icone: 'Keyboard', grupos: DE_TECLAS },
      { id: 'fn', nome: 'Camada Fn', icone: 'Layers', grupos: d.fn ? [['Camada Fn', MAPA(true)]] : [] },
      { id: 'luz', nome: 'Iluminação RGB', icone: 'Sparkles', grupos: [DA_LUZ] },
      { id: 'perfil', nome: 'Perfis', foraDoMenu: true, grupos: [['Perfis', [['perfil', 'Perfis']]]] }, // abre pelo botão Perfis, em cima do menu
      { id: 'mais', nome: 'Mais', icone: 'Settings', grupos: [['Mais', [['mais', 'Mais'], ...(mostraFirmwareV3(t) ? [['firmware', 'Firmware']] : [])]]] },
    ]).map((p) => ({ ...p, grupos: p.grupos.filter(([, l]) => l.length) })).filter((p) => p.grupos.length);
    const paginaAtual = () => PAGINAS.find((p) => p.id === pagina), grupoAtual = () => paginaAtual().grupos.find(([, l]) => l.some(([id]) => id === aba));
    if (!paginaAtual()) pagina = 'teclas';
    const primeira = (l) => (l[0][0] === 'presets' ? 'combo' : l[0][0]); // Predefinições vem no alto da lista, mas a tela abre em Básico
    if (!grupoAtual()) aba = primeira(paginaAtual().grupos[0][1]);
    camada = pagina === 'fn' ? 'fn' : 'base';
    const ir = async (id, pag = pagina) => {
      if (t.paws && pag === 'fn' && !MAPEAR.includes(id)) pag = PAGINAS.find((p) => p.grupos.some(([, l]) => l.some(([x]) => x === id))).id; // o resto não é de uma camada
      if (id === aba && pag === pagina) return;
      if (t.calibrando) return alert('Termine a calibração antes de sair desta aba.');
      const seguem = MAPEAR.includes(id) && MAPEAR.includes(aba); // a tecla escolhida continua entre as telas de mapear
      await parar(); vivo.clear(); aba = id; pagina = pag; camada = pagina === 'fn' ? 'fn' : 'base'; if (!seguem) kb?.select(() => false); menu(); avisoAberto = null; kb?.refresh(); painel(); if (aba === 'luz') verLuz();
    };
    const abrir = (p) => ir(primeira(p.grupos[0][1]), p.id);
    // as camadas ao lado do teclado, como no MK60
    const abrirCamada = (n) => {
      if (!n) return ir(MAPEAR.includes(aba) ? aba : 'combo', aba === 'macros' ? 'macro' : 'teclas');
      if (t.fnTela === n - 1 && pagina === 'fn') return;
      t.qualFn = n - 1; d.fn = d.fns[n - 1];
      if (pagina !== 'fn') return ir(aba, 'fn');
      redesenhar();
    };
    const itens = PAGINAS.filter((p) => !p.foraDoMenu).map((p) => h('button', { class: 'menu-item', 'data-pagina': p.id, onClick: () => p.id !== pagina && abrir(p) }, icon(p.icone, 20), h('span', {}, p.nome)));
    const linhaG = h('div', { class: 'v3-abas' }), lista = h('div', { class: 'subtabs' }), embaixo = h('div', { class: 'panel bottom-panel' }, lista, conteudo);
    encaixar(conteudo);
    // arrastar, como nos Sparklink v2: da lista até uma tecla atribui; tecla sobre tecla troca as duas, na camada aberta.
    const lugarDe = (el) => { const [l, c] = el.dataset.rc.split('-').map(Number); return c * ROWS + l; }, escolher = (i) => kb.select((k) => lugar(k) === i);
    const solta = { alvo: '.v3-topo [data-rc]' };
    if (kb) {
      arrastavel(conteudo, { ...solta, seletor: '[data-v], [data-code]',
        dado: (el) => { if (!MAPEAR.includes(aba) || ocupado) return null; const v = doItem(el); return { v, texto: aba === 'macros' ? nomeV3(v) : (v && nomeV3(v)) || el.textContent }; },
        soltar: (x, el) => { const i = lugarDe(el); escolher(i); if (!x.v) return alert(PASSOU); if (!presa(i)) return atribuir(x.v); } }); // presa: a tela já mostra o aviso
      arrastavel(conteudo, { ...solta, seletor: '[data-car]', dado: (el) => (ocupado ? null : { car: el.dataset.car, texto: el.dataset.car }), soltar: (x, el) => { const i = lugarDe(el); escolher(i); if (!presa(i)) return usarCaractere(x.car, i); } });
      for (const origem of [kb.el, knob.painel]) arrastavel(origem, { ...solta, seletor: '[data-rc]',
        pincel: () => { const p = MAPEAR.includes(aba) && !ocupado && pincelLigado(); return p ? { dado: p.v, soltar: (v, els) => pintarTeclas(els.map(lugarDe), v) } : null; },
        dado: (el) => { const i = lugarDe(el); return !MAPEAR.includes(aba) || ocupado || vazio(d[camada][i]) ? null : { i, texto: nomeNaTela(i) }; }, // sem função não se arrasta
        soltar: (x, el) => trocar(x.i, lugarDe(el)) });
    }
    function trocar(a, b) {
      const fn = camada === 'fn', m = d[camada], va = m[a], vb = m[b], p = [a, b].find((i) => presa(i));
      if (p != null) return escolher(p);
      if (hexa(va) === hexa(vb)) return;
      if (fn && [[a, vb], [b, va]].some(([i, v]) => (t.fnEstraga || ehFn(d.base[i])) && !seguro(i, v))) return;
      const passos = ehFn(vb) ? [[a, vb], [b, va]] : [[b, va], [a, vb]]; // se parar no meio, a função fica repetida, nunca perdida; a Fn vai sempre primeiro
      return mudar(`${fn ? 'Fn' : 'tecla'} ${a} ↔ ${b}`, async () => { for (const [i, v] of passos) m[i] = await t.gravarTecla(d.perfil, i, v, { fn }); kb.refresh(); if (t.paws) menu(); escolher(b); });
    }
    const atalho = (id, n) => h('button', { class: 'ghost side-btn' + (id === aba ? ' on' : ''), 'data-atalho': id, onClick: () => ir(id, 'teclas') }, n);
    // os botões de seleção do MK60. O mesmo de novo, com só aquele grupo escolhido, tira a seleção
    const codigoDe = (k) => { const i = lugar(k), v = tipoV3(d, i) === 'MT' ? d.sub[1][i] : d.base[i]; return v[0] === 0 && !v[1] && !v[3] ? v[2] : -1; }, valida = (k) => !vazio(d.base[lugar(k)]) && !noKnob.has(lugar(k));
    const grupoDe = (quais) => () => { const l = kb.keys.filter((k) => valida(k) && quais(codigoDe(k))).map(lugar); kb.select(l.length && l.length === sel.length && l.every((i) => sel.includes(i)) ? () => false : (k) => l.includes(lugar(k))); };
    const GRUPOS = [['WASD', 'Keyboard', grupoDe((c) => [26, 4, 22, 7].includes(c))], ['Números', 'Hash', grupoDe((c) => c >= 30 && c <= 39)], ['Letras', 'Type', grupoDe((c) => c >= 4 && c <= 29)], ['Selecionar tudo', 'Check', grupoDe(() => true)],
      ['Inverter', 'RotateCcw', () => { const s = [...sel]; kb.select((k) => valida(k) && !s.includes(lugar(k))); }], ['Cancelar', 'RotateCcw', () => kb.select(() => false)]];
    const menu = () => {
      const p = paginaAtual(), g = grupoAtual();
      itens.forEach((b) => b.classList.toggle('on', b.dataset.pagina === (t.paws && pagina === 'fn' ? (aba === 'macros' ? 'macro' : 'teclas') : pagina)));
      linhaG.hidden = !!t.paws || p.grupos.length < 2;
      linhaG.replaceChildren(...p.grupos.map((x) => h('button', { class: x === g ? 'on' : '', 'data-grupo': x[0], onClick: () => x !== g && ir(primeira(x[1])) }, x[0])));
      lista.hidden = g[1].length < 2; embaixo.classList.toggle('so-conteudo', lista.hidden);
      lista.replaceChildren(...g[1].flatMap(([id, n]) => [h('button', { class: 'ghost' + (id === aba ? ' on' : ''), 'data-id': id, onClick: () => ir(id) }, n), ...(id === 'combo' ? knob?.itens ?? [] : [])]));
      topoKb.hidden = ['perfil', 'mais', 'firmware'].includes(aba); // telas sem nada para fazer no teclado
      const mapeando0 = MAPEAR.includes(aba), nFns = !t.paws && g2 && d.opcoes && hw?.hub ? +hw.f[d.opcoes.sistema === 1 ? 1 : 0] : 1, mapeando = d.fns && mapeando0, o = { t, d, mudar, redesenhar };
      topoKb.classList.toggle('modos-fn', !!mapeando);
      if (t.paws) topoKb.querySelector('.left')?.replaceChildren(...(mapeando ? [...['Camada principal', ...CAMADAS.map((n) => `Camada Fn${n}`)].map((n, i) => h('button', { class: 'ghost side-btn' + (i === (camada === 'fn' ? t.fnTela + 1 : 0) ? ' on' : ''), 'data-camada': i, onClick: () => abrirCamada(i) }, n)), luzesSistemaV3(t, trazerSistema, { t, d, mudar, redesenhar: () => { kb.refresh(); menu(); painel(); } })] : []));
      if (t.paws && CURSOS.includes(aba)) return topoKb.querySelector('.right').replaceChildren(...GRUPOS.map(([n, ic, f]) => h('button', { class: 'ghost side-btn', onClick: f }, icon(ic), n)));
      const usaTudo = ['curso', 'switches'].includes(aba);
      topoKb.querySelector('.right')?.replaceChildren(...(usaTudo ? [h('button', { class: 'ghost side-btn', onClick: () => kb.select((k) => !vazio(d.base[lugar(k)]) && !noKnob.has(lugar(k))) }, 'Selecionar todas')] : []), ...(d.col && g2 && !t.paws && pagina === 'teclas' ? [atalho('calibracao', 'Calibração'), ...(t.temAoVivo ? [atalho('travel', 'Teste de curso')] : [])] : []), ...(nFns > 1 && camada === 'fn' && mapeando0 ? Array.from({ length: nFns }, (_, i) => h('button', { class: 'ghost side-btn' + (i === d.opcoes.fn ? ' on' : ''), 'data-fn': i, title: 'O teclado usa uma camada Fn por vez: a acesa.', onClick: () => i !== d.opcoes.fn && mudar(`camada Fn ${i + 1}`, async () => { d.opcoes = await t.mudarOpcoes({ fn: i }); d.fn = await t.mapa(d.perfil, { fn: true }); guardados.clear(); guardados.set(d.perfil, d); sel = []; desenhar(); }) }, `Fn ${i + 1}`)) : []), ...(mapeando && aba === 'macros' ? [h('button', { class: 'side-btn', 'data-atribuir': '', onClick: () => atribuir(macroAberto(d)) }, 'Atribuir macro à tecla')] : mapeando ? [camada === 'fn' && quadroModoFnV3({ ...o, n: t.fnTela + 1, nome: daBase, principal: camada === 'fn' ? () => abrirCamada(0) : null }), botaoRestaurarV3(o)].filter(Boolean) : []));
    };
    const redesenhar = () => { kb.refresh(); if (t.paws && MAPEAR.includes(aba)) menu(); painel(); };

    // sem tecla escolhida, as opções aparecem apagadas, com o aviso em cima (como no site)
    const esperar = (aviso, ...els) => conteudo.append(h('p', { class: 'v3-aviso center' }, aviso), h('div', { class: 'v3-espera', inert: true }, els));
    // nas listas de funções, os itens continuam valendo para arrastar; o clique, sem tecla escolhida, só chama a atenção para o aviso
    const esperarArrastando = (...els) => { esperar('Selecione uma tecla no teclado acima, ou arraste uma função até ela.', ...els); conteudo.lastChild.inert = false; };
    const chamarAviso = () => conteudo.querySelector('.v3-aviso')?.animate([{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }], { duration: 250, iterations: 2 });
    function painel() { montarPainel(); if (t.paws && aba === 'especial') { for (const b of conteudo.querySelectorAll('[data-v]')) { const v = doItem(b); if (v && ehPincel(v)) b.dataset.pincel = hexa(v); } conteudo.append(notaPincel()); } marcarPincel(); }
    function montarPainel() {
      conteudo.replaceChildren(); knob?.atualizar();
      if (aba === 'luz') return painelLuz();
      if (aba === 'travel') return painelTravel();
      if (aba === 'calibracao') return painelCalibracao();
      if (aba === 'ajustes') return painelAjustes();
      if (aba === 'lado') return painelLado();
      if (aba === 'switches') return painelSwitches();
      if (aba === 'perfil') return painelPerfil();
      if (aba === 'mais') { if (t.paws) painelAjustes(); painelMais(); if (t.paws && mostraFirmwareV3(t)) conteudo.append(painelFirmwareV3({ t, antes: parar })); return; }
      if (aba === 'firmware') return conteudo.append(painelFirmwareV3({ t, antes: parar }));
      if (aba === 'aviso') return painelAviso();
      if (aba === 'caps') return conteudo.append(painelCapsV3({ t, d, mudar, redesenhar }));
      if (aba === 'caracteres') return painelCaracteres();
      if (aba === 'macros') return conteudo.append(painelMacroV3({ t, d, letra: carDoMacro, mudar, redesenhar: painel, usar: usarMacro }));
      if (aba === 'sticky') return conteudo.append(painelStickyV3({ t, d, mudar, redesenhar, nome: daBase }));
      if (AVANCADAS.includes(aba)) return conteudo.append(painelAvancadasV3({ t, d, qual: aba, sel, mudar, limpar: () => kb.select(() => false), escolher: (l) => kb.select((k) => l.includes(lugar(k))), redesenhar }));
      if (aba === 'presets') return conteudo.append(painelPresetsV3({ t, d, mudar, redesenhar }));
      if (MAPEAR.includes(aba)) {
        const preso = sel.length ? presa(sel[0]) : null, fn = camada === 'fn', por = (...els) => (sel.length ? conteudo.append(...els) : aba === 'desativar' ? esperar('Selecione uma tecla no teclado acima.', ...els) : esperarArrastando(...els));
        if (preso) return conteudo.append(preso);
        if (t.paws) return conteudo.append(listaPatch(atribuir, aba, { semFio, fn, escolhida: !!sel.length, abaixo: aba === 'mouse' && t.temMouse ? () => painelMouse({ ler: () => t.lerMouse(), gravar: (v) => t.gravarMouse(v) }) : null }));
        if (aba === 'desativar') return por(h('div', { class: 'live-box' }, h('p', {}, fn ? 'Limpar tira a função desta tecla na camada Fn: ela passa a valer o mesmo que na camada principal.' : 'Desativada, a tecla não faz nada ao ser apertada. Serve para evitar toques sem querer.'),
          h('button', { class: 'cal-btn', onClick: () => atribuir(NADA) }, fn ? 'Limpar na camada Fn' : 'Desativar esta tecla')));
        if (aba === 'combo') return por(listaFuncoes(atribuir, { quais: [0], juntas: true }));
        const comRadio = [...d.base, ...(d.fn ?? [])].some((v) => v[0] === 14); // conexão só para quem já tem alguma
        return por(listaFuncoes(atribuir, { quais: [1, 2, 5, 3, 6, ...(comRadio ? [7] : []), 8], juntas: true }), h('p', { class: 'muted small center' }, 'Algumas destas funções não existem em todos os modelos. Se a tecla não fizer nada, o seu teclado não tem essa função.'));
      }
      painelCurso();
    }
    const presa = (k) => { const n = tipoV3(d, k); if (volta(k)) return h('p', { class: 'warn' }, `Esta tecla liga a Fn${t.fnTela + 1}, e aqui ela é a volta para a camada principal. Para usar esta posição, mude o modo para Momentary ou One-shot.`); return camada === 'base' && n && n !== 'SOCD' ? h('p', { class: 'warn' }, `Esta tecla usa ${n}. Mude na aba ${n}, ou exclua a função lá antes de trocar a tecla aqui.`) : null; };
    // vazia ou △ em várias teclas (só com o patch): a tecla que abre a camada, as Fn da principal e as avançadas ficam como estão
    const pintarTeclas = (l, v) => {
      const qual = camada, fn = qual === 'fn', vai = [...new Set(l)].filter((k) => hexa(d[qual][k]) !== hexa(v) && !presa(k) && fnDe(d.base[k])?.n !== (fn ? t.fnTela + 1 : fnDe(d.base[k])?.n ?? 0));
      if (vai.length) return mudar(`${fn ? 'Fn' : 'teclas'} ${vai.join(' ')} = ${hexa(v)}`, async () => { for (const k of vai) d[qual][k] = await t.gravarTecla(d.perfil, k, v, { fn }); redesenhar(); });
    };
    const ehPincel = (v) => t.paws && [NADA, EM_BRANCO].some((x) => hexa(x) === hexa(v));
    const atribuir = (v) => { if (sel.length && aba === 'macros') { const x = presa(sel[0]); if (x) return alert(x.textContent); } if (!sel.length) return ehPincel(v) ? usarPincel(hexa(v), { v }) : (soltarPincel(), chamarAviso()); const k = sel[0], qual = camada, fn = qual === 'fn'; if (!seguro(k, v)) return; return mudar(`${fn ? 'Fn' : 'tecla'} ${k} = ${hexa(v)}`, async () => { d[qual][k] = await t.gravarTecla(d.perfil, k, v, { fn }); redesenhar(); }); };
    async function painelCaracteres() {
      const preso = sel.length ? presa(sel[0]) : null; if (preso) return conteudo.append(preso);
      if (!sel.length) conteudo.append(h('p', { class: 'v3-aviso center' }, 'Selecione uma tecla no teclado acima, ou arraste uma função até ela.'));
      if (!t.lidos) {
        const espera = h('p', { class: 'muted center' }, 'Lendo os macros…'); conteudo.append(espera);
        try { await t.lerMacros(); } catch (e) { log(`✗ v3 macros: ${e?.message || e}`); espera.textContent = 'Não foi possível ler os macros. Abra a tela de novo.'; return; }
        if (!espera.isConnected || aba !== 'caracteres') return;
        kb.refresh(); return painel();
      }
      conteudo.append(quadroCaracteres({ onde: new Map(t.lidos.flatMap((m, i) => (carDoMacro(m) ? [[carDoMacro(m), `M${i + 1}`]] : []))), usar: (ch) => usarCaractere(ch) }));
    }
    // usa o macro que já escreve o caractere, ou o primeiro vazio
    function usarCaractere(ch, i = sel[0]) {
      if (i == null) return chamarAviso();
      const qual = camada, fn = qual === 'fn'; let n = t.lidos.findIndex((m) => carDoMacro(m) === ch && m.vezes <= 1), acoes = null;
      if (n < 0) try { acoes = sequenciaDe(ch).map(([ap, tecla]) => ({ tecla, aperta: !!ap, espera: 5 })); n = t.lidos.findIndex((m) => !m.acoes.length); if (n < 0) throw semEspaco(t.lidos.length); } catch (e) { return alert(e.aviso ?? String(e)); }
      const v = [9, 0, n, 0]; if (!seguro(i, v)) return;
      return mudar(`caractere ${ch} no macro ${n + 1}, ${fn ? 'Fn' : 'tecla'} ${i}`, async () => { if (acoes) await t.gravarMacro(n, { vezes: 1, acoes }); d[qual][i] = await t.gravarTecla(d.perfil, i, v, { fn }); kb.refresh(); painel(); });
    }
    function usarMacro(n) {
      const semTecla = !sel.length;
      return (semTecla ? null : presa(sel[0])) ?? h('div', { class: 'row v1-listas' }, h('span', semTecla ? { class: 'v3-aviso' } : {}, semTecla ? 'Para usar o macro, selecione uma tecla no teclado acima, ou arraste até ela:' : 'Usar este macro na tecla selecionada:'), ['Um toque: executa', 'Um toque: repete sem parar; outro toque para', 'Segurar: repete; soltar para'].map((r, i) => h('button', { class: 'ghost small-btn', 'data-v': hexa([9, i, n, 0]), onClick: () => atribuir([9, i, n, 0]) }, r)));
    }
    function painelSwitches() {
      if (d.vagas) return (sel.length ? (...els) => conteudo.append(...els) : (...els) => esperar('Trocou os switches? Selecione as teclas no teclado acima e escolha o modelo novo.', ...els))(painelSwitchesPatch({ t, d, sel, mudar, redesenhar }));
      const usados = [...new Set(d.lugares.map((k) => d.col[COL.switches][k]))];
      conteudo.append(h('p', { class: 'center' }, 'No teclado agora: ', usados.map((n) => switches[n]).join(', ')));
      const lista = ficha?.sw?.length ? ficha.sw : Object.keys(switches).map(Number), atual = sel.length ? d.col[COL.switches][sel.at(-1)] : null;
      (sel.length ? (...els) => conteudo.append(...els) : (...els) => esperar('Trocou os switches? Selecione as teclas no teclado acima e escolha o modelo novo.', ...els))(ficha?.sw ? '' : h('p', { class: 'muted small center' }, 'Não sabemos quais destes o seu teclado aceita. Escolha só o modelo que você tem; depois, refaça a calibração.'),
        h('div', { class: 'keygrid v3-switches' }, lista.map((n) => h('button', { class: 'keybtn' + (n === atual ? ' on' : ''), 'data-sw': n, onClick: () => mudar(`switch ${n} em ${sel.join(' ')}`, async () => { const l = sel.map((k) => [COL.switches, k, n]); await t.gravarColunas(l); for (const [c, k, v] of l) d.col[c][k] = v; redesenhar(); }) }, switches[n]))));
    }
    // como a tela Perfis dos Sparklink v2, com Importar e Exportar em cada perfil
    function painelPerfil() {
      const renomear = (i) => { const n = prompt('Novo nome do perfil:', nomePerfil(i)); if (n === null) return; nomes[i] = n.trim().slice(0, 20); lembrar(`v3-nomes-${t.info.id}`, nomes); desenhar(); };
      conteudo.append(h('div', { class: 'v3-perfis' },
        h('div', { class: 'picker-head' }, h('span', { class: 'muted' }, 'Personalize ou escolha um perfil'), quantos > 1 ? h('div', { class: 'row' }, h('button', { title: NOTA_TODOS, onClick: () => importarTodosV3(quantos) }, 'Importar todos'), h('button', { title: NOTA_TODOS, onClick: () => exportarTodosV3(quantos) }, 'Exportar todos')) : null),
        h('div', { class: 'cards' }, Array.from({ length: quantos }, (_, i) => h('div', { class: 'card cfg-item' + (i === d.perfil ? ' on' : ''), 'data-perfil': i, onClick: (e) => { if (!e.target.closest('button')) trocarPara(i); } },
          h('div', {}, h('div', { class: 'cfg-name' }, icon('Keyboard', 16), nomePerfil(i)), h('button', { class: 'small-btn', title: 'O nome fica guardado neste navegador', onClick: () => renomear(i) }, 'Renomear')),
          h('div', { class: 'row' }, i === d.perfil ? h('span', { class: 'pill' }, 'Atual') : null, h('button', { class: 'ghost', onClick: () => importarPerfil(i) }, 'Importar'), h('button', { onClick: () => exportarPerfil(i) }, 'Exportar'))))),
        h('p', { class: 'muted small' }, 'O arquivo leva o perfil inteiro: teclas, Fn, funções avançadas, curso, luz, cores e macros. Os macros valem para o teclado todo.'),
        h('p', { class: 'muted small' }, 'Para exportar ou importar um perfil que não é o atual, o app ativa esse perfil por alguns segundos e depois volta ao seu.'), quantos > 1 ? h('p', { class: 'muted small' }, NOTA_TODOS) : null));
    }
    function painelCurso() {
      const c = sel.at(-1) ?? d.lugares.find((k) => d.base[k][0] === 0 && d.base[k][2]) ?? 0, rt = !!(d.col[COL.modo][c] & RT), hub = g2 && ficha?.hub, velho = t.revisao && t.revisao < 0x300, maior = (v) => Math.max(v ?? t.unidade, t.unidade), passo = hub ? maior(ficha.c?.[2]) : t.unidade >= 0.1 ? 0.1 : ficha?.c?.[2] >= 0.005 ? ficha.c[2] : 0.01, teto = hub ? (velho ? 4 : /cherry/i.test(marca) ? 3.5 : 3.3) : ficha?.c?.[1] ?? 3.5, tetoRt = ficha?.a?.[1] ?? (hub && !velho ? 2 : 2.5), minRt = t.temRtNormal && !t.temMeio ? 0.03 : hub ? maior(ficha.a?.[0]) : passo, passoRt = hub ? maior(ficha.a?.[2]) : passo, tetoZona = hub ? ficha.z?.[1] ?? (velho ? 4 : 1) : 1, curtoRt = t.temMeio && rt && Math.min(d.col[COL.pressionar][c], d.col[COL.soltar][c]) < (t.paws.versao >= 9 ? 2 : 3); // na v6, abaixo de 0,03 mm o filtro do firmware não deixava passar
      const por = (rotulo, l) => mudar(rotulo, async () => { await t.gravarColunas(l); for (const [x, k, v] of l) d.col[x][k] = v; redesenhar(); });
      const barra = (label, col, max, min = passo) => stepper({ label, min, max, step: col === COL.topo ? 0.1 : [COL.pressionar, COL.soltar].includes(col) ? passoRt : passo, value: t.emMm(col, d.col[col][c]), unit: 'mm', vertical: true, onChange: (v) => por(`${label} ${v} em ${sel.join(' ')}`, sel.map((k) => [col, k, t.deMm(col, v)])) });
      const mostra = sel.length ? (...els) => conteudo.append(...els) : (...els) => esperar('Selecione teclas no teclado acima (clique ou arraste).', ...els);
      const mudaRT = (i) => por(`RT ${+i} em ${sel.join(' ')}`, sel.map((k) => [COL.modo, k, i ? d.col[COL.modo][k] | RT : d.col[COL.modo][k] & ~(RT | (t.temRtNormal ? RT_NORMAL : 0))]));
      const zonas = [...(d.col[COL.topo] ? [barra('Zona morta no topo', COL.topo, 1, 0)] : []), barra('Zona morta no fundo', COL.morta, tetoZona, 0)];
      if (aba === 'morta') return mostra(h('div', { class: 'row-center' }, zonas));
      if (t.paws) return mostra(h('div', { class: 'rt-head' }, toggle({ label: 'Rapid Trigger (RT)', value: rt, onChange: mudaRT }), rt && t.temRtNormal ? toggle({ label: 'Rapid Trigger contínuo', value: !(d.col[COL.modo][c] & RT_NORMAL), onChange: (v) => por(`RT ${v ? 'contínuo' : 'normal'} em ${sel.join(' ')}`, sel.map((k) => [COL.modo, k, v ? d.col[COL.modo][k] & ~RT_NORMAL : d.col[COL.modo][k] | RT_NORMAL])) }) : null), h('div', { class: 'row-center' }, barra(rt ? 'Primeiro acionamento' : 'Curso de acionamento', COL.curso, teto, 0.1), ...(rt ? [barra('Sensibilidade ao pressionar', COL.pressionar, tetoRt, minRt), barra('Sensibilidade ao soltar', COL.soltar, tetoRt, minRt)] : [barra('Curso para soltar', COL.soltura, teto, 0.1)])), curtoRt ? h('p', { class: 'muted small center' }, `Abaixo de ${t.paws.versao >= 9 ? '0,02' : '0,03'} mm, qualquer tremor do dedo ou do sensor pode soltar e apertar a tecla sozinha, mais no começo do curso. Se acontecer, aumente um pouco.`) : null);
      (sel.length ? (...els) => conteudo.append(...els) : (...els) => esperar('Selecione teclas no teclado acima (clique ou arraste).', ...els))(h('div', { class: 'row v1-listas' }, opcoes(['Curso', 'Rapid Trigger (RT)'], +rt, (i) => por(`RT ${i} em ${sel.join(' ')}`, sel.map((k) => [COL.modo, k, i ? d.col[COL.modo][k] | RT : d.col[COL.modo][k] & ~RT])))),
        h('div', { class: 'row-center' }, barra(rt ? 'Primeiro acionamento' : 'Curso de acionamento', COL.curso, teto, 0.1), ...(rt ? [barra('Sensibilidade ao pressionar', COL.pressionar, tetoRt, minRt), barra('Sensibilidade ao soltar', COL.soltar, tetoRt, minRt)] : [barra('Curso para soltar', COL.soltura, teto, 0.1)]), ...(d.col[COL.topo] ? [barra('Zona morta no topo', COL.topo, 1, 0)] : []), barra('Zona morta no fundo', COL.morta, tetoZona, 0)));
    }
    function painelTravel() {
      const r = regua(); let atual = null, quadro = 0;
      conteudo.append(h('div', { class: 'live-box' }, h('p', { class: 'muted small' }, 'Aperte uma tecla para ver o curso dela. Só funciona pelo cabo.'), r.el)); r.mostrar(0, false);
      const pinta = () => { quadro = 0; const mm = vivo.get(atual) ?? 0; r.mostrar(mm, atual != null && mm >= t.emMm(COL.curso, d.col[COL.curso][atual])); kb.refresh(); };
      aoSair = async () => { cancelAnimationFrame(quadro); await t.pararAoVivo(); };
      t.aoVivo((k, mm) => { if (k >= LUGARES) return; if (mm > 0.05 && !(vivo.get(k) > 0.05)) atual = k; vivo.set(k, mm); quadro ||= requestAnimationFrame(pinta); }).catch((e) => log(`✗ v3 Travel Test: ${e?.message || e}`));
    }
    function painelCalibracao() {
      const alvo = d.lugares.filter((k) => !vazio(d.base[k]) && !noKnob.has(k)), g = graficoCurso(), conta = h('b', {}, '0'), feitas = () => alvo.filter((k) => fundo.get(k) >= 1).length, estado = h('p', { class: 'small' }, 'Inicie sem nenhuma tecla apertada.');
      const bt = h('button', { class: 'cal-btn', onClick: async () => {
        if (t.calibrando) {
          const falta = alvo.length - feitas();
          if (falta && !confirm(`Faltam ${falta} teclas. As que você não apertou até o fundo podem ficar descalibradas. Encerrar mesmo assim?`)) return;
          bt.disabled = true; await parar();
          try { await t.encerrarCalibracao(); log(`v3 calibração encerrada: ${feitas()} de ${alvo.length}`); } catch (e) { bt.disabled = false; log(`✗ v3 calibração: ${e?.message || e}`); return alert('O teclado não respondeu. Não tire o cabo: clique de novo em Parar calibração.'); }
          fundo.clear(); return redesenhar();
        }
        if (!confirm('A calibração é refeita no teclado inteiro. Depois de começar, aperte TODAS as teclas até o fundo, uma por uma, antes de parar, e não tire o cabo. Começar?')) return;
        bt.disabled = true; estado.textContent = 'Não aperte nada por 2 segundos…';
        try { await t.calibrar(); log('v3 calibração iniciada'); } catch (e) { bt.disabled = false; log(`✗ v3 calibração: ${e?.message || e}`); return alert('O teclado não respondeu. Copie o log e envie para vermos.'); }
        bt.disabled = false; bt.textContent = 'Parar calibração'; bt.classList.add('danger'); estado.textContent = 'Agora aperte cada tecla até o fundo e segure até ela ficar verde. Pode repetir.';
        let on = true, fim; aoSair = async () => { on = false; await fim; };
        fim = (async () => { while (on && app.querySelector('.v3')) { try { const p = await t.progresso(); for (const k of alvo) if (p[k] > (fundo.get(k) ?? 0)) fundo.set(k, p[k]); g.ponto(Math.min(4, Math.max(...alvo.map((k) => p[k])) * 3)); conta.textContent = feitas(); kb.refresh(); } catch (e) { log(`✗ v3 progresso: ${e?.message || e}`); await new Promise((ok) => setTimeout(ok, 500)); } } })();
      } }, 'Iniciar calibração');
      conteudo.append(h('div', { class: 'live-box' }, h('h3', {}, 'Calibração do teclado'), bt, estado, h('p', { class: 'muted small' }, 'Teclas prontas: ', conta, ` / ${alvo.length}`), g.el));
    }
    // as cores que o teclado está acendendo, no desenho, enquanto a aba da luz estiver aberta
    function verLuz() {
      if (!temVivo(t) || !kb || !vivoLigado) return;
      const eu = ++olhada, segue = () => eu === olhada && vivoLigado && aba === 'luz' && kb.el.isConnected && t.dev?.opened;
      olharLuz({ t, segue, pausa: () => ocupado || lendo || d.luz?.modo === POR_TECLA, mostra: (c) => { if (eu !== olhada && c) return; if (eu === olhada) { corViva = c; if (kb.el.isConnected) kb.recolor(); } } });
    }
    async function abrirAviso(i) { let r; try { r = await t.lerAviso(i); } catch (e) { log(`✗ v3 aviso: ${e?.message || e}`); } if (aba !== 'aviso') return; avisoAberto = r ? { qual: i, r, salvo: [...r] } : null; kb.refresh(); painel(); }
    function painelAviso() {
      if (!avisoAberto) { conteudo.append(h('p', { class: 'muted center' }, 'Lendo o teclado…')); return void abrirAviso(d.perfil); }
      conteudo.append(painelAvisoV3({ t, d, e: avisoAberto, mudar, redesenhar, abrir: abrirAviso, nomePerfil, marcar: (on) => { for (let k = 0; k < LUGARES; k++) poeTecla(avisoAberto.r, k, on && d.lugares.includes(k)); redesenhar(); } }));
    }
    function painelLuz() {
      if (!d.luz) return conteudo.append(h('p', { class: 'muted center' }, 'O teclado não informou a luz.'));
      const luz = (o) => { const n = { ...d.luz, ...o }; if (![FIXA(), ARCO()].includes(n.cor)) n.cor = FIXA(); return mudar(`luz ${JSON.stringify(o)}`, async () => { d.luz = acertarCor(await t.mudarLuz(n)); if (sel.length) kb.select(() => false); redesenhar(); }); };
      const arco = d.luz.cor === ARCO(), porTecla = d.luz.modo === POR_TECLA, este = efeitos.find((x) => x.m === d.luz.modo) ?? {};
      const pintar = (l, c = hexToRgb(pincel ?? rgbToHex(d.luz.rgb))) => { for (const k of l) if (c) d.cores[k] = c; else delete d.cores[k]; lembrar(chaveCores(t, d.perfil), d.cores); kb.refresh(); };
      const extras = temLuzPropria(t) || temVivo(t) ? h('div', { class: 'card v3-coluna luz-propria' }, cartaoLuzV3({ t, vivo: vivoLigado, aoVivo: (v) => { vivoLigado = v; lembrar(`v3-luz-viva-${t.info.id}`, v); if (v) verLuz(); else { olhada++; corViva = null; kb.recolor(); } } })) : null;
      const enviar = () => mudar('cores por tecla', async () => { aviso.textContent = 'Enviando as cores…'; await t.mandarCores(d.cores, imagemDe(t, d.perfil)); d.luz = acertarCor(await t.mudarLuz({ ...d.luz, modo: POR_TECLA, cor: FIXA(), opcao: 0 })); redesenhar(); });
      conteudo.append(h('div', { class: 'v3-luz' },
        este.semCor ? h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Cor personalizada'), h('p', { class: 'muted small' }, 'Este efeito tem cores próprias: não há o que escolher.')) : h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Cor personalizada'), porTecla ? rodaV3({ valor: pincel ?? rgbToHex(d.luz.rgb), aoMover: (v) => { pincel = v; } }) : rodaV3({ valor: rgbToHex(d.luz.rgb), ao: (v) => luz({ cor: FIXA(), rgb: hexToRgb(v) }) }),
          !porTecla && arco ? h('p', { class: 'muted small' }, 'A luz está em Arco-íris. Escolher uma cor aqui muda para Uma cor.') : null),
        h('div', { class: 'v3-coluna' }, extras, h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Efeito'), h('div', { class: 'keygrid' }, efeitos.map(({ m, sentidos }) => h('button', { class: 'keybtn' + (d.luz.modo === m ? ' on' : ''), 'data-modo': m, onClick: () => luz({ modo: m, opcao: sentidos?.[0] ?? 0 }) }, LUZES[m]))))),
        h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Ajustes'),
          slider({ label: 'Brilho', max: Math.max(4, d.luz.brilho), value: d.luz.brilho, onChange: (v) => luz({ brilho: v }) }), h('p', { class: 'muted small' }, 'Brilho 0 apaga a luz.'),
          !este.semVel && slider({ label: 'Velocidade', max: 4, value: d.luz.velocidade, onChange: (v) => luz({ velocidade: v }) }),
          este.sentidos && h('div', { class: 'row tight' }, h('span', {}, 'Sentido'), opcoes(este.sentidos.map((i) => SENTIDOS[d.luz.modo][i]), este.sentidos.indexOf(d.luz.opcao), (i) => luz({ opcao: este.sentidos[i] }))),
          ...(d.luz.modo === POR_TECLA ? [h('div', { class: 'row tight' }, h('span', {}, 'Selecione teclas no teclado acima e escolha a cor.')),
            h('div', { class: 'row tight' }, h('button', { class: 'ghost', onClick: () => (sel.length ? pintar(sel) : log('Selecione uma ou mais teclas.')) }, 'Pintar as teclas selecionadas'), h('button', { class: 'ghost', onClick: () => pintar(d.lugares) }, 'Pintar todas'), h('button', { class: 'ghost', onClick: () => pintar(sel.length ? sel : d.lugares, null) }, 'Limpar'), h('button', { onClick: enviar }, 'Enviar ao teclado')),
            h('p', { class: 'muted small' }, 'Pinte tudo e envie uma vez só: cada envio leva alguns segundos, e envios seguidos travam estes teclados. Eles também não devolvem as cores, então a cópia fica neste navegador.')]
            : este.semCor ? [] : [h('div', { class: 'row tight' }, opcoes(['Uma cor', 'Arco-íris'], +arco, (i) => luz({ cor: i ? ARCO() : FIXA() })))]))));
    }
    function painelLado() {
      const lado = (o) => { const n = { ...d.lado, ...o }, x = laterais.find((l) => l.m === n.modo); if (![FIXA(), ARCO()].includes(n.cor)) n.cor = FIXA(); if (x?.arco) n.cor = ARCO(); if (x?.vel) n.velocidade = Math.min(x.vel, n.velocidade); return mudar(`luz lateral ${JSON.stringify(o)}`, async () => { d.lado = await t.mudarLuz(n, true); redesenhar(); }); }, arco = d.lado.cor === ARCO(), este = laterais.find((x) => x.m === d.lado.modo) ?? {}, comCor = !este.semCor && !este.arco;
      conteudo.append(h('div', { class: 'v3-luz v3-lado' },
        h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Cor personalizada'), comCor ? rodaV3({ valor: rgbToHex(d.lado.rgb), ao: (v) => lado({ cor: FIXA(), rgb: hexToRgb(v) }) }) : h('p', { class: 'muted small' }, 'Este efeito tem cores próprias: não há o que escolher.'), comCor && arco ? h('p', { class: 'muted small' }, 'A luz está em Arco-íris. Escolher uma cor aqui muda para Uma cor.') : null),
        h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Ajustes'), hw?.hub ? null : h('p', { class: 'muted small' }, 'Só faz diferença se o seu teclado tiver LEDs nas laterais.'), h('div', { class: 'row tight' }, opcoes(laterais.map((x) => LADOS[x.m]), laterais.indexOf(este), (i) => lado({ modo: laterais[i].m }))),
        slider({ label: 'Brilho', max: Math.max(4, d.lado.brilho), value: d.lado.brilho, onChange: (v) => lado({ brilho: v }) }), este.vel ? slider({ label: 'Velocidade', max: Math.max(este.vel, d.lado.velocidade), value: d.lado.velocidade, onChange: (v) => lado({ velocidade: v }) }) : null,
        comCor ? h('div', { class: 'row' }, opcoes(['Uma cor', 'Arco-íris'], +arco, (i) => lado({ cor: i ? ARCO() : FIXA() }))) : null)));
    }
    function painelAjustes() {
      const o = d.opcoes, nota = (x) => h('p', { class: 'muted small' }, x), box = h('div', { class: 'v3-cartoes' });
      const tem = (campo) => !o?.nao?.includes(campo), chave = (rotulo, campo) => tem(campo) && toggle({ label: rotulo, value: o[campo], onChange: (v) => mudar(`${campo} ${v}`, async () => { d.opcoes = await t.mudarOpcoes({ [campo]: v }); painel(); }) });
      const faixa = (i) => (hw?.hub ? hw.r?.[i] : [0, 300]), min = (rotulo, i) => faixa(i) && stepper({ label: rotulo, min: Math.min(faixa(i)[0], Math.round(d.repouso[i] / 60)), max: Math.max(faixa(i)[1], Math.round(d.repouso[i] / 60)), step: 1, value: Math.round(d.repouso[i] / 60), unit: 'min', onChange: (v) => { const l = d.repouso.slice(); l[i] = v * 60; mudar(`repouso ${l}`, async () => { d.repouso = await t.mudarRepouso(l); painel(); }); } });
      const cartao = (nome, l) => { l = l.flat(2).filter(Boolean); if (l.length) box.append(h('div', { class: 'card v3-coluna' }, h('h3', {}, nome), l)); return box.lastChild; };
      const par = [t.dev.vendorId, t.dev.productId].map((n) => n.toString(16).padStart(4, '0')).join(':'), temPolling = t.paws || !hw?.hub || hw.h || (hz8.includes(par) && t.revisao >= 0x400);
      cartao('Resposta', [
        g2 && POLLING[d.polling] && temPolling && [h('label', {}, 'Taxa de polling ', h('select', { onChange: (e) => { const n = +e.target.value; mudar(`polling ${POLLING[n]}`, async () => { d.polling = await t.mudarPolling(n); painel(); }); } }, POLLING.map((x, i) => (ficha?.hz && !ficha.hz.includes(x) && i !== d.polling ? null : h('option', { value: i, selected: i === d.polling }, x >= 1000 ? `${x / 1000} kHz` : `${x} Hz`))))),
          nota('O teclado só alcança as taxas que o modelo dele suporta.')],
        (!hw?.hub || hw.db) && d.debounce >= 1 && d.debounce <= 10 && stepper({ label: 'Debounce', min: 1, max: 10, step: 1, value: d.debounce, unit: 'ms', onChange: (v) => mudar(`debounce ${v}`, async () => { d.debounce = await t.mudarDebounce(v); painel(); }) }),
        g2 && o && d.col && [tem('estavel') && [stepper({ label: 'Estabilidade do RT', min: 0, max: 125, step: 25, value: o.estavel, onChange: (v) => mudar(`estabilidade ${v}`, async () => { d.opcoes = await t.mudarOpcoes({ estavel: v }); painel(); }) }),
          nota('Firma a leitura no fim do curso. Quanto maior, mais estável e com um pouco mais de atraso.')], tem('semQuerer') && [chave('Evitar toque sem querer', 'semQuerer'), nota(t.semMac ? 'Não deixa o acionamento valer menos que 0,20 mm nem o Rapid Trigger menos que 0,10 mm. Ligue se alguma tecla disparar ou soltar sozinha com outras apertadas.' : 'Compensa a folga no fundo e a vibração da mesa quando o ajuste está muito sensível.')]],
      ]);
      cartao('Teclado', [
        o && [(!g2 || d.recursos?.winLock) && chave('Travar a tecla Windows', 'winLock'), d.recursos?.altTab && chave('Bloquear Alt+Tab', 'altTab'), d.recursos?.altF4 && chave('Bloquear Alt+F4', 'altF4'), (!hw?.hub || hw.w) && chave('Trocar WASD com as setas', 'wasd')],
        o && !g2 && toggle({ label: 'Economia de energia (apaga as luzes)', value: !!o.energia, onChange: (v) => mudar(`economia ${v}`, async () => { d.opcoes = await t.mudarEconomia(v); painel(); }) }),
        d.auto != null && toggle({ label: 'Reconhecer Windows ou Mac sozinho', value: d.auto, onChange: (v) => mudar(`sistema automático ${v}`, async () => { d.auto = await t.mudarAutoSistema(v); painel(); }) }),
      ]);
      const tempos = d.repouso ? [['Bluetooth: apagar a luz', 0], ['2.4G: apagar a luz', 1], ['Bluetooth: sono profundo', 2], ['2.4G: sono profundo', 3]].map((x) => min(...x)).filter(Boolean) : [];
      if (tempos.length) cartao('Repouso sem fio', [nota(hw?.hub ? 'Minutos parado até apagar a luz ou dormir, quando o teclado está sem fio.' : 'Só vale para teclados sem fio. Zero desliga o repouso.'), h('div', { class: 'v3-pares' }, tempos)]);
      if (!box.children.length) box.append(h('p', { class: 'muted center' }, 'Este modelo não tem outros ajustes.'));
      conteudo.append(box);
    }
    function painelMais() {
      const baixar = (arq) => h('a', { href: `./${arq}`, download: arq }).click();
      const linha = (n, v) => h('p', { class: 'v3-dado' }, h('span', { class: 'muted' }, n), h('b', {}, v ?? '—'));
      conteudo.append(h('div', { class: 'v3-cartoes' },
        h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Sobre o teclado'), linha('Nome', titulo), marca ? linha('Marca', marca) : null, linha('Modelo nº', String(t.info.id)), linha('Tipo', t.sub), linha('Firmware', t.info.versao), t.paws ? [linha('MadCatPAWS', `v${t.paws.versao}`), h('p', { class: 'muted small' }, 'Este firmware só foi testado em simulador, nunca num teclado de verdade. Se algo sair errado, copie o log e envie.')] : null,
          modelo ? null : h('p', { class: 'muted small' }, 'Este número não está na nossa lista de teclados.')),
        desenho ? null : h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Desenho do teclado'), toggle({ label: 'Mostrar lugares vazios no desenho', value: todos, onChange: (v) => { todos = v; sel = []; desenhar(); } }),
          h('p', { class: 'muted small' }, 'Ligue se faltar alguma tecla do seu teclado no desenho.')),
        h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Configurações'), toggle({ label: 'Ajustar o tamanho do app à janela', value: ajustaJanela(), onChange: (v) => { mudarAjuste(v); dispatchEvent(new Event('resize')); } })), // o aviso faz o desenho das teclas acompanhar
        h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Ajuda'), h('p', { class: 'muted small' }, 'Se algo sair errado, copie o log e envie para vermos.'), h('div', { class: 'row tight' }, h('button', { class: 'ghost', onClick: copiarLog }, 'Copiar log')),
          h('h3', {}, 'Restaurar'), h('p', { class: 'muted small' }, 'Apaga todas as suas mudanças no teclado: teclas, luz, curso e macros, em todos os perfis.'), h('div', { class: 'row tight' }, restaurar))));
    }

    const copiarLog = () => navigator.clipboard?.writeText(document.getElementById('log').textContent);
    const desconectar = async () => { if (t.calibrando) return alert('Termine a calibração antes de sair desta aba.'); await parar(); sair(); };
    const restaurar = t.sub && h('button', { class: 'ghost', onClick: () => !t.calibrando && confirm('Restaurar TUDO para o padrão de fábrica (layout, luz, performance, macros)?') && mudar('padrão de fábrica', async () => { await t.padraoFabrica(); await t.voltar(hid); conhecidas = new Set(); }, { reler: true }) }, 'Restaurar padrão de fábrica');
    const semSensor = t.info.sensorSemLeitura ? h('p', { class: 'muted small center' }, 'Este modelo tem sensores magnéticos, mas o firmware dele não deixa ler o acionamento; por isso, as telas de curso não aparecem.') : null;
    if (!kb) return app.replaceChildren(h('div', { class: 'connect v1 v3' }, topo(), h('h2', { class: 'v1-nome' }, h('span', { title: dicaSerie() }, titulo), marca ? h('span', { class: 'muted' }, ` · ${marca}`) : null),
      h('div', { class: 'v1-dados' }, dado('Modelo nº', String(t.info.id)), dado('Tipo', t.sub ?? 'Não reconhecido'), dado('Firmware', t.info.versao)),
      h('p', { class: 'warn' }, t.sub ? 'O teclado não informou as teclas. Copie o log e envie para vermos.' : 'O modelo respondeu, mas não reconhecemos o tipo dele, então paramos por aqui. Copie o log e envie para vermos.'),
      modelo ? null : h('p', { class: 'muted small' }, 'Este número não está na nossa lista de teclados.'),
      h('div', { class: 'row' }, h('button', { onClick: async () => { try { await t.abrir(); } catch {} await carregar(); } }, 'Ler de novo'), h('button', { class: 'ghost', onClick: copiarLog }, 'Copiar log'), restaurar, h('button', { class: 'ghost', onClick: desconectar }, 'Desconectar')), rodape()));

    // perfis: o mesmo botão dos outros teclados, com a lista ao lado
    let fechar;
    const perfis = h('div', { class: 'popover', hidden: true }, Array.from({ length: quantos }, (_, i) => h('div', { class: 'pop-item' + (i === d.perfil ? ' on' : ''), 'data-perfil': i, onClick: () => { perfis.hidden = true; trocarPara(i); } }, h('span', {}, nomePerfil(i)), h('span', { class: 'radio' }, i === d.perfil ? icon('Check', 14) : null))));
    const btPerfil = h('button', { class: 'config-btn', onMouseenter: () => { perfis.hidden = false; }, onClick: () => ir('perfil', 'perfil') }, icon('Keyboard', 20), h('span', {}, 'Perfis', h('small', { title: nomePerfil(d.perfil) }, nomePerfil(d.perfil))), icon('ChevronRight'));
    topoKb.append(h('div', { class: 'left' }), kb.el, h('div', { class: 'right' }));
    casca.montar(h('div', { class: 'v1 v3 v3-casca' },
      casca.cabecalho({ nome: titulo, testado: TESTADOS.includes(t.info.id), detalhe: marca || null, sair: desconectar, chave: seloV3(t) }),
      h('div', { class: 'body' }, casca.lateral(h('div', { class: 'config-wrap', onMouseenter: () => clearTimeout(fechar), onMouseleave: () => { fechar = setTimeout(() => { perfis.hidden = true; }, 700); } }, btPerfil, perfis), h('nav', { class: 'menu' }, itens)),
        h('main', { class: 'page' }, semSensor, topoKb,
          desenho ? null : h('p', { class: 'muted small center' }, fileiras ? 'O desenho é aproximado: este teclado não informa a posição nem a largura das teclas.' : 'Ainda não temos o desenho deste modelo: as teclas aparecem na ordem em que o teclado as guarda.'),
          h('div', { class: 'v3-embaixo' }, linhaG, embaixo)))));
    menu(); painel(); if (aba === 'luz') verLuz();
  }
  await carregar();
  if (t.sub) await acompanharPerfil();
}
