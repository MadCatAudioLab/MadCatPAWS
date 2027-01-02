import { gravacao } from './gravador.js'; // antes do SDK: o ouvinte de conexão dele precisa vir depois
import XDKeyboardV2 from '@sparklinkplayjoy/sdk-keyboard-v2';
import { deviceFilters } from './devices.js';
import { h, dicaSerie, log, run, linhasLog } from './ui.js';
import { icon } from './icons.js';
import { idiomaApp, mudarIdiomaApp } from './i18n.js';
import { botoesTema } from './tema.js';
import { marca } from './marca.js';
import './escala.js';
import './balao.js';
import { store, loadLayout, loadConfigs, mesmasTeclas } from './store.js';
import { telaPedida } from './avisoperfil.js';
import { ver, esquecer, mudouPorFora } from './visto.js';
import config from './pages/config.js';
import performance from './pages/performance.js';
import lighting from './pages/lighting.js';
import customKey from './pages/customKey.js';
import advancedKey from './pages/advancedKey.js';
import macro from './pages/macro.js';
import settings from './pages/settings.js';
import { createMock } from './mock.js';
import { garantirAmbos, firmwareConferido } from './pawsluz.js';
import { verPatch, botaoChave, aoMudarChave, reconhecido } from './chave.js';
import { painelFirmware } from './firmware.js';
import { progress } from './configfile.js';
import { padraoLivre } from './padraoluz.js';
import { conferirRespostas } from './respostas.js';
import { criarHidSimulado } from './mockgravacao.js';
import { criarHidV1 } from './mockv1.js';
import { acharTeclado, escolher, identificar, interfaces } from './familia.js';
import { mostrarV1 } from './telav1.js';
import { criarHidV3 } from './mockv3.js';
import { mostrarV3 } from './telav3.js';
import { painelFirmwareV3 } from './v3firmware.js';
import { criarHidFgg } from './mockfgg.js';
import { criarHidAula } from './mockaula.js';
import { mostrarFgg } from './telafgg.js';
import { painelFirmwareFgg } from './fggfirmware.js';
import { botaoRelato, definirVersao, tecladoDoRelato, completarRelato, vidpid } from './relato.js';

const VERSION = '0.9.64';
const NAV = [
  { page: performance, icon: 'Gauge' },
  { page: lighting, icon: 'Sparkles' },
  { page: customKey, icon: 'Keyboard' },
  { page: advancedKey, icon: 'LayoutGrid' },
  { page: macro, icon: 'SquareCode' },
  { page: settings, icon: 'Settings' },
];
const ALL = [config, ...NAV.map((n) => n.page)];

// mesma configuração do webdriver oficial: usagePage 0xFFB0, usage 0x01
const DEMO = new URLSearchParams(location.search).has('demo');
definirVersao(DEMO ? `${VERSION} demo` : VERSION);
store.hid = !DEMO ? navigator.hid : new URLSearchParams(location.search).has('v1') ? criarHidV1() : new URLSearchParams(location.search).has('v3') ? criarHidV3() : new URLSearchParams(location.search).has('fgg') ? criarHidFgg() : new URLSearchParams(location.search).has('aula') ? criarHidAula() : criarHidSimulado();
store.reconectar = connect; // depois de gravar o firmware
store.restaurar = restaurarFabrica; // Configurações
store.kb = DEMO ? createMock(store.hid) : new XDKeyboardV2({ configs: deviceFilters, usage: 1, usagePage: [0xffb0] });
// registra no Log cada comando enviado ao teclado e a resposta
const QUIET = /^(getPerformance|getKeyLayout|getKeyLayoutStyle|getMacroData|getMacroMode|getConfigName|getHigherKey|getRoute|getKeyStatus|getCalibrationStatus|getDecorate1Custom|getADCSample|getDefaultKeyLayout|getLightingCustom|on|off|getDevices)$/;
const short = (v) => { try { const t = JSON.stringify(v); return t && t.length > 160 ? t.slice(0, 160) + '…' : t; } catch { return String(v); } };
const rawKb = store.kb;
let mandou = -1e9; // hora do último comando que muda algo no teclado
const SO_LE = /^(get|on$|off$|init|closeDevice|setConfig$)/;
let pedindoPerfil = 0, fimPerfil = -1e9; // getConfig e setConfig nossos: a resposta deles também chega como aviso de perfil
if (!DEMO) conferirRespostas(rawKb);
store.kb = new Proxy(rawKb, {
  get(t, prop) {
    const v = t[prop];
    if (typeof v !== 'function' || typeof prop !== 'string') return v;
    return (...args) => {
      if (DEMO) { const c = (window.__cont ||= {}); c[prop] = (c[prop] || 0) + 1; }
      if (!SO_LE.test(prop)) mandou = window.performance.now();
      const r = v.apply(t, args);
      ver(prop, args, r);
      if ((prop === 'getConfig' || prop === 'setConfig') && r instanceof Promise) { const fim = () => { pedindoPerfil--; fimPerfil = window.performance.now(); }; pedindoPerfil++; r.then(fim, fim); }
      if (QUIET.test(prop) || !(r instanceof Promise)) return r;
      log(`→ ${prop} ${args.map(short).join(' ')}`);
      return r.then((res) => { log(`← ${prop} ${short(res)}`); return res; }, (e) => { log(`✗ ${prop} ${e?.message || e}`); throw e; });
    };
  },
});
if (DEMO) window.__hid = store.hid;
window.keyboard = store.kb; // acesso pelo console (F12) para testes

// avisos que o teclado manda sozinho (ex.: Fn + tecla de luz, troca de perfil no teclado)
for (const ev of ['lightingBase', 'lightingPalette', 'lightingCustom', 'switchConfig']) {
  try {
    rawKb.on?.(ev, (data) => {
      if (ev !== 'lightingCustom') log(`⇠ teclado: ${ev} ${short(data)}`); // chega a cada quadro lido na tela de luz
      if (ev === 'switchConfig') onDeviceConfigSwitch(data);
      store.emit({ type: ev, data });
    });
  } catch {}
}
let relendo = null, avisou = 0;
// Aviso do perfil em que já estamos, sem termos perguntado: o reset pela tecla (F200) OU a tecla do perfil atual apertada de novo; o aviso é igual (`02 03 01 00`).
// Depois do reset o que está na memória do app não vale mais, e a próxima mudança de cor regravaria as antigas. Por isso confere em silêncio e só refaz a tela se algo mudou.
function perfilDeNovo() {
  clearTimeout(relendo); avisou = window.performance.now();
  relendo = setTimeout(async () => {
    if (!store.dev || gravacao.ativa) return;
    try {
      const perfil = store.currentConfig, quando = avisou, mudou = (await mudouPorFora(rawKb, quando)) || !(await mesmasTeclas());
      if (!mudou || store.currentConfig !== perfil) return;
      log('O teclado voltou ao padrão de fábrica pela tecla: lendo tudo de novo.');
      await loadConfigs(); await perfilNaTela();
    } catch (e) { log('Erro ao reler o teclado:', String(e?.message || e)); }
  }, 1000);
}
async function onDeviceConfigSwitch(data) {
  if (gravacao.ativa || !store.dev || !data?.key) return;
  if (data.key === store.currentConfig) { if (!pedindoPerfil && window.performance.now() - fimPerfil > 500) perfilDeNovo(); return; }
  // durante a conexão a resposta do getConfig também chega como aviso: só registra, sem recarregar
  if (store.currentConfig == null) { store.currentConfig = data.key; return; }
  store.currentConfig = data.key;
  store.entrou = window.performance.now(); // a indicação de perfil começa agora no teclado
  log('Perfil trocado no teclado:', data.key);
  await perfilNaTela();
}

const app = document.getElementById('app');
let currentPage = null;
let unmount = null;

// ---------------- tela de conexão ----------------
function renderConnect(msg) {
  const hasHid = DEMO || 'hid' in navigator;
  app.replaceChildren(
    h('div', { class: 'connect' },
      marca('big'), h('div', { class: 'conecta-ops' }, botoesTema(), botaoIdioma()),
      h('p', { class: 'muted' }, 'Funciona no Chrome e no Edge · Windows, Mac e Linux'),
      h('p', { class: 'muted small' }, 'Feche outras abas com webdriver (inclusive o site oficial) antes de conectar.'),
      !hasHid ? h('p', { class: 'warn' }, 'Este navegador não suporta WebHID.') : null,
      msg ? h('p', { class: 'warn' }, msg) : null,
      h('button', { class: 'big-btn', disabled: !hasHid, onClick: () => connect() }, icon('Usb', 22), 'Conectar'),
      h('button', { class: 'ghost small-btn outro-teclado', disabled: !hasHid, onClick: escolherTeclado }, 'Escolher outro teclado'),
      botaoRelato(msg === NAO_RECONHECIDO ? 'nao_reconhecido' : undefined, msg ? '' : undefined),
      logBox(),
    ),
  );
}

// igual ao MadCatEQ: o botão mostra o outro idioma
function botaoIdioma() {
  const nome = () => (idiomaApp() === 'en' ? 'Português' : 'English'), t = h('span', {}, nome());
  return h('button', { class: 'ghost small-btn idioma', onClick: () => { mudarIdiomaApp(idiomaApp() === 'en' ? 'pt' : 'en'); t.textContent = nome(); } }, icon('Globe', 15), t);
}

function renderRecuperacao() {
  app.replaceChildren(h('div', { class: 'connect' },
    marca('big'),
    h('p', { class: 'warn' }, 'O teclado está no modo de gravação: para voltar a digitar, precisa receber um firmware inteiro. Escolha o arquivo e grave.'),
    painelFirmware(), botaoRelato(), logBox()));
}

function logBox() {
  return h('details', { class: 'logbox' }, h('summary', {}, 'Log'),
    h('div', { class: 'row', style: { margin: '8px 0' } },
      h('button', { class: 'ghost', onClick: diagnose }, 'Diagnóstico'),
      h('button', { class: 'ghost', onClick: () => navigator.clipboard?.writeText(document.getElementById('log').textContent) }, 'Copiar log')),
    h('pre', { id: 'log' }, linhasLog()));
}

// teste: lê o brilho, muda, lê de novo e devolve o valor original
async function diagnose() {
  const kb = store.kb;
  if (!store.dev) return log('Conecte o teclado primeiro.');
  log('==== Diagnóstico ====');
  log('Dispositivo:', store.dev.productName, 'VID', store.dev.vendorId, 'PID', store.dev.productId, 'coleções', short(store.dev.data?.collections?.map((c) => [c.usagePage, c.usage])));
  try { log('Protocolo:', short(await kb.getProtocolVersion())); } catch {}
  try {
    const lamp = (await kb.getDoubleLighting())?.doubleLighting ? 'DoubleLighting' : 'SingleLighting';
    const p = { area: 'Keyboard', config: 'Base', lamp };
    const before = await kb.getLightingBase(p, lamp);
    const target = before.luminance > 50 ? 10 : 90;
    await kb.setLightingBase({ ...p, data: { open: before.open, mode: before.mode, luminance: target, speed: before.speed, direction: before.direction, selectStaticColor: before.selectStaticColor } });
    const after = await kb.getLightingBase(p, lamp);
    log(after?.luminance === target ? `OK: brilho mudou de ${before.luminance} para ${target} (a luz deve ter mudado agora)` : `FALHOU: pedi brilho ${target}, o teclado ficou em ${after?.luminance}`);
    await new Promise((r) => setTimeout(r, 1500));
    await kb.setLightingBase({ ...p, data: { open: before.open, mode: before.mode, luminance: before.luminance, speed: before.speed, direction: before.direction, selectStaticColor: before.selectStaticColor } });
    log('Brilho devolvido para', before.luminance);
  } catch (e) { log('Diagnóstico com erro:', String(e?.message || e)); }
  log('==== fim ====');
}

// "Conectar" vai direto para o primeiro teclado já autorizado; com dois plugados, este abre a lista do navegador
async function escolherTeclado() {
  try {
    const d = await escolher(store.hid);
    if (d) await connect(d);
  } catch (e) { log('Erro ao escolher o teclado:', String(e?.message || e)); }
}

const marcaApp = () => marca('big');
// a família do teclado conectado, acima da versão do app (pedido do Victor)
const etiqueta = (familia) => h('span', { class: 'familia' }, familia);
const rodape = (familia) => h('div', { class: 'rodape' }, etiqueta(familia), h('span', { class: 'muted small' }, `Versão: ${VERSION}`), botaoRelato(), logBox());
let tecladoV1 = null; // conexão com um teclado da família antiga ou do qmk.top (v3) 
const NAO_RECONHECIDO = 'O app não reconheceu este teclado, então não mudou nada nele. Clique em Enviar relato para vermos.';
// Uma conexão por vez: o botão continua na tela enquanto o app identifica o teclado, e um segundo clique abria outra leitura no mesmo aparelho.
// As respostas se misturavam e a tela dizia "O teclado não informou as teclas" (FUN60 Pro, Victor, 02/01/2027)
let conexao = null;
async function connect(escolhido) {
  if (conexao) return log('Já estou conectando: espere a leitura terminar.');
  const eu = conexao = {}, botoes = [...app.querySelectorAll('.big-btn, .outro-teclado')].filter((b) => !b.disabled);
  botoes.forEach((b) => { b.disabled = true; });
  try { await conectar(escolhido); } finally { if (conexao === eu) conexao = null; botoes.forEach((b) => { b.disabled = false; }); }
}
async function conectar(escolhido) {
  const { kb } = store;
  try {
    await tecladoV1?.fechar(); tecladoV1 = null;
    const partes = await acharTeclado(store.hid, escolhido);
    if (!partes.length) return log('Nenhum dispositivo selecionado.');
    log('Interfaces do teclado:', partes[0].productName, interfaces(partes));
    tecladoDoRelato({ modelo: partes[0].productName, vidpid: vidpid(partes[0]) });
    // qual família é: ver familia.js. Na dúvida, para aqui, sem mandar mais nada
    const { familia, dev, teclado, motivo, motivo3, motivoFgg, motivoAula } = await identificar(partes);
    if (motivo) log('Não é da família antiga:', motivo);
    if (familia === 'v1') {
      tecladoV1 = teclado;
      log('Família antiga (v1):', teclado.info);
      completarRelato({ familia: 'Sparklink v1', firmware: teclado.info.versao, series: [teclado.info.serie] });
      return await mostrarV1(app, teclado, { nomeUsb: partes[0].productName, topo: marcaApp, rodape: () => rodape('Sparklink v1'), sair: disconnect, hid: store.hid, casca: cascaDe('Sparklink v1') });
    }
    if (motivoAula) log('Não é um AULA que o app conheça:', motivoAula);
    if (familia === 'aula') {
      tecladoV1 = teclado;
      log('Família AULA:', teclado.info);
      completarRelato({ familia: teclado.protocolo?.startsWith?.('AULA') ? teclado.protocolo : 'AULA', modelo: teclado.nome, firmware: teclado.info.versao });
      return await mostrarFgg(app, teclado, { topo: marcaApp, rodape: () => rodape('AULA'), sair: disconnect, casca: cascaDe('AULA') });
    }
    if (motivoFgg) log('Não é da família MADLIONS:', motivoFgg);
    // gravação interrompida antes: o teclado só volta a digitar com um firmware inteiro
    if (familia === 'fggboot') return app.replaceChildren(h('div', { class: 'connect' }, marcaApp(), h('p', { class: 'warn' }, 'O teclado está no modo de gravação. Tire e ponha o cabo: se nada foi gravado, ele volta ao normal. Se não voltar, escolha o firmware dele e grave.'), painelFirmwareFgg(dev, { sair: disconnect, recuperar: true }), rodape('MADLIONS')));
    if (familia === 'v3boot') return app.replaceChildren(h('div', { class: 'connect' }, marcaApp(), h('p', { class: 'warn' }, 'O teclado está no modo de gravação e só volta a digitar com um firmware inteiro. Pelo app, só o MonsGeek FUN60 Pro pode ser gravado: escolha o firmware dele. Em outro modelo, use o programa do fabricante.'), painelFirmwareV3({ dev, sair: disconnect }), rodape('qmk.top')));
    if (familia === 'fgg') {
      tecladoV1 = teclado;
      const marca = teclado.marca ?? 'MADLIONS'; // os VGN FLASH68 falam a língua do NANO68
      log(`Família MADLIONS (FGG)${teclado.marca ? `, ${marca}` : ''}:`, teclado.info);
      completarRelato({ familia: marca, modelo: teclado.nome, firmware: teclado.info.versao });
      return await mostrarFgg(app, teclado, { topo: marcaApp, rodape: () => rodape(marca), sair: disconnect, casca: cascaDe(marca) });
    }
    if (motivo3) log('Não é da família do qmk.top:', motivo3);
    if (familia === 'v3') {
      tecladoV1 = teclado;
      log('Família do qmk.top (v3):', teclado.info);
      completarRelato({ familia: `qmk.top (${teclado.info.sub ?? '?'})`, firmware: teclado.info.versao });
      return await mostrarV3(app, teclado, { nomeUsb: partes[0].productName, topo: marcaApp, rodape: () => rodape('qmk.top'), sair: disconnect, hid: store.hid, casca: cascaDe('qmk.top') });
    }
    if (!familia) return renderConnect(NAO_RECONHECIDO);
    const devices = await kb.getDevices();
    store.dev = devices.find((d) => d.data === dev) || devices[0];
    if (!store.dev) return renderConnect(NAO_RECONHECIDO);
    await kb.init(store.dev.id);
    log('Conectado:', store.dev.productName);
    await lerTeclado();
  } catch (e) {
    log('Erro ao conectar:', String(e?.message || e));
    store.dev = null;
    renderConnect('Não foi possível conectar. Veja o log.');
  }
}

// lê tudo do teclado já aberto e mostra a tela: ao conectar e depois do padrão de fábrica
async function lerTeclado() {
  const { kb } = store;
  store.passo = store.entrou = 0;
  try { store.info = await run('getDevicesInfo', () => kb.getDevicesInfo()); } catch { store.info = {}; }
  completarRelato({ familia: 'Sparklink v2', firmware: store.info?.appVersion, series: [store.info?.sn] });
  if (!store.info?.appVersion) { try { await kb.closeDevice(); } catch {} store.dev = null; return renderConnect(NAO_RECONHECIDO); }
  // gravação interrompida antes: o teclado não digita até receber um firmware inteiro
  if (store.info.runModeVersion === 255) return renderRecuperacao();
  // igual ao site oficial: pergunta logo se o teclado tem LED duplo (em cima/embaixo da tecla).
  // Sem isso o SDK lê os avisos de luz do teclado (Fn) como liga/desliga simples.
  try { await run('getDoubleLighting', () => kb.getDoubleLighting()); } catch {}
  const patch = await verPatch(); // decide se a chave MadCat pode ligar
  completarRelato({ patch, origem: patch ? 'modificado' : firmwareConferido() ? 'oficial' : null });
  await loadConfigs();
  await loadLayout();
  await garantirAmbos();
  renderShell();
  if (new URLSearchParams(location.search).has('resposta')) return document.getElementById('page').replaceChildren((await import('./resposta.js')).telaResposta(patch)); // comparar a resposta de dois firmwares
  route();
}

// Padrão de fábrica, como no hub oficial (v2-dev.xsyd.top, 29/12/2026): manda o comando, espera 3 s, lê tudo de novo e pede para recalibrar.
// Se o teclado cair no meio, reconecta no mesmo modelo.
async function restaurarFabrica() {
  const { kb } = store, dev = store.dev?.data, antes = store.currentConfig, espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const p = progress('Restaurar padrão de fábrica');
  try {
    p.step('Restaurando');
    store.currentConfig = null; // o aviso de troca de perfil que o reset causar não recarrega a tela no meio
    let r = null;
    try { r = await run('GFSRestore', () => kb.GFSRestore('All')); } catch {} // sem resposta: pode ter restaurado e caído; a leitura abaixo diz
    if (r && r.key !== 'All') { store.currentConfig = antes; return alert('O teclado recusou o padrão de fábrica. Nada mudou.'); }
    await espera(3000);
    p.step('Lendo o teclado');
    let info = null;
    try { info = await run('getDevicesInfo', () => kb.getDevicesInfo()); } catch {}
    if (info?.appVersion) await lerTeclado();
    else {
      store.dev = null;
      for (let vez = 0; vez < 4 && !store.dev; vez++) { if (vez) await espera(1500); await connect(dev); }
      if (!store.dev) return renderConnect('O teclado não voltou depois do padrão de fábrica. Tire e ponha o cabo e conecte de novo.');
    }
    log(r ? 'Restaurado para o padrão de fábrica.' : 'O teclado não confirmou o padrão de fábrica. Confira as teclas.');
    if (store.dev && store.info.runModeVersion !== 255) avisarCalibracao(!!r);
  } catch (e) {
    log('Erro ao ler o teclado depois do padrão de fábrica:', String(e?.message || e));
    store.dev = null;
    renderConnect('Não foi possível ler o teclado depois do padrão de fábrica. Conecte de novo.');
  } finally { p.close(); }
}

function avisarCalibracao(confirmou) {
  const dlg = h('dialog', { class: 'dlg', 'aria-labelledby': 'cal-titulo' },
    h('h3', { id: 'cal-titulo' }, confirmou ? 'Padrão de fábrica restaurado' : 'O teclado não confirmou o padrão de fábrica'),
    h('p', { class: 'muted' }, confirmou ? 'Recalibre as teclas para o teclado ler bem o curso.' : 'Confira se as teclas voltaram ao de fábrica. Se voltaram, recalibre.'),
    h('div', { class: 'row' },
      h('button', { onClick: () => { dlg.remove(); store.abrirAba = 'calibration'; if (location.hash === '#performance') route(); else location.hash = '#performance'; } }, 'Calibrar agora'),
      h('button', { class: 'ghost', onClick: () => dlg.remove() }, 'Depois')));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

// ---------------- shell (cabeçalho + barra lateral) ----------------
// clicar na versão mostra ou esconde o Log; escondido, ele continua registrando. O navegador lembra a escolha
let logSim = false;
try { logSim = localStorage.getItem('log-visivel') === '1'; } catch {}
const logVisivel = () => logSim;
function mostrarLog() {
  const box = app.querySelector(':scope > .logbox');
  if (!box) return;
  box.hidden = !logSim; box.open = logSim;
  app.classList.toggle('sem-log', !logSim);
  app.querySelector('.ver')?.setAttribute('aria-expanded', String(logSim));
}
function alternarLog() {
  logSim = !logSim;
  try { localStorage.setItem('log-visivel', logSim ? '1' : '0'); } catch {}
  mostrarLog();
  if (logSim) app.querySelector(':scope > .logbox').scrollIntoView({ block: 'end' });
}

function renderShell() {
  const { dev, info } = store;
  app.replaceChildren(
    h('header', { class: 'top' },
      marca(),
      h('div', { class: 'devinfo' },
        h('span', { title: dicaSerie(info.sn) }, reconhecido() ? `${dev.productName} MadCat` : dev.productName),
      ),
      h('div', { class: 'top-actions' }, botaoChave(), botoesTema(), botaoIdioma(),
        h('button', { class: 'icon-btn', title: 'Tela cheia', onClick: () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen() }, icon('Maximize')),
        h('button', { class: 'icon-btn', title: 'Desconectar', onClick: disconnect }, icon('Usb')),
      ),
    ),
    h('div', { class: 'body' },
      h('aside', { class: 'side' },
        configButton(),
        h('nav', { class: 'menu' },
          NAV.map(({ page, icon: ic }) =>
            h('a', { href: `#${page.id}`, class: 'menu-item', 'data-id': page.id }, icon(ic, 20), h('span', {}, page.title)),
          ),
        ),
        botaoRelato(), etiqueta('Sparklink v2'),
        h('button', { class: 'ver', title: 'Mostrar ou esconder o Log', 'aria-expanded': String(logVisivel()), onClick: alternarLog }, `Versão: ${VERSION}`),
      ),
      h('main', { id: 'page' }),
    ),
    logBox(),
  );
  mostrarLog();
}

// a mesma moldura (cabeçalho, menu e Log) para os teclados do qmk.top e da família antiga; o que vai dentro é da telav3.js e da telav1.js
const cascaDe = (familia) => ({
  cabecalho: ({ nome, serie, detalhe, sair, testado, chave }) => h('header', { class: 'top' }, marca(),
    h('div', { class: 'devinfo' }, h('span', { title: dicaSerie(serie) }, nome), testado ? null : h('span', { class: 'familia nao-testado', title: 'Ainda não confirmado em todos os modelos desta família. Exporte o perfil antes de mudar; se algo sair errado, copie o log e envie.' }, 'não testado'), detalhe ? h('span', { class: 'muted' }, detalhe) : null),
    h('div', { class: 'top-actions' }, chave, botoesTema(), botaoIdioma(),
      h('button', { class: 'icon-btn', title: 'Tela cheia', onClick: () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen() }, icon('Maximize')),
      h('button', { class: 'icon-btn', title: 'Desconectar', onClick: sair }, icon('Usb')))),
  lateral: (...conteudo) => h('aside', { class: 'side' }, conteudo, botaoRelato(), etiqueta(familia), h('button', { class: 'ver', title: 'Mostrar ou esconder o Log', 'aria-expanded': String(logVisivel()), onClick: alternarLog }, `Versão: ${VERSION}`)),
  montar: (el) => { app.replaceChildren(el, logBox()); mostrarLog(); },
});

function configButton() {
  const cur = store.configs.find((c) => c.key === store.currentConfig);
  const pop = h('div', { class: 'popover', hidden: true },
    store.configs.map((c) =>
      h('div', { class: 'pop-item' + (c.key === store.currentConfig ? ' on' : ''), onClick: () => switchConfig(c.key) },
        h('span', {}, c.name), h('span', { class: 'radio' }, c.key === store.currentConfig ? icon('Check', 14) : null)),
    ),
  );
  const btn = h('button', { class: 'config-btn', onClick: () => { location.hash = '#config'; } },
    icon('Keyboard', 20), h('span', {}, 'Perfis', cur ? h('small', { title: cur.name }, cur.name) : null), icon('ChevronRight'));
  // espera um pouco antes de fechar: o mouse pode cortar caminho por fora até a lista
  let fechar;
  btn.addEventListener('mouseenter', () => (pop.hidden = false));
  const wrap = h('div', { class: 'config-wrap' }, btn, pop);
  wrap.addEventListener('mouseenter', () => clearTimeout(fechar));
  wrap.addEventListener('mouseleave', () => { fechar = setTimeout(() => (pop.hidden = true), 700); });
  return wrap;
}

export async function switchConfig(key) {
  if (key === store.currentConfig) return;
  // O teclado guarda as teclas meio segundo depois da última mudança, e no perfil em que estiver. Trocar antes perde a mudança ou a leva para o outro perfil (simulador, 29/12/2026)
  await padraoLivre();
  const falta = 700 - (window.performance.now() - Math.max(mandou, store.gravouPadrao));
  if (falta > 0) await new Promise((r) => setTimeout(r, falta));
  if (key === store.currentConfig) return;
  const antes = store.currentConfig;
  store.entrou = 0;
  store.currentConfig = key; // antes de mandar: a resposta também chega como aviso e recarregaria tudo em dobro
  try { await run('setConfig', () => store.kb.setConfig(key)); } catch (e) { store.currentConfig = antes; throw e; }
  log('Perfil:', key);
  await perfilNaTela();
}
window.__switchConfig = switchConfig;

async function disconnect() {
  conexao = null;
  await tecladoV1?.fechar(); tecladoV1 = null;
  if (store.dev) try { await store.kb.closeDevice(); } catch {}
  store.dev = null;
  renderConnect();
}

// ---------------- rotas ----------------
// Troca de perfil: só o botão de perfis e a tela mudam. A tela nova é montada escondida e entra pronta, na mesma aba; antes a página toda sumia por um instante (Victor, 29/12/2026)
async function perfilNaTela() {
  esquecer();
  await loadLayout();
  await garantirAmbos();
  const bt = app.querySelector('.side .config-wrap');
  if (!bt) { renderShell(); return route(); }
  bt.replaceWith(configButton());
  await route(true);
}
let vezRota = 0;
async function route(suave) {
  suave = suave === true; // o hashchange manda o evento
  if (!store.dev || gravacao.ativa) return;
  const vez = ++vezRota;
  document.querySelector('main.entrando')?.remove(); // outra troca chegou antes de esta terminar
  const id = location.hash.slice(1) || 'performance';
  const page = ALL.find((p) => p.id === id) || performance;
  document.querySelectorAll('.menu-item').forEach((a) => a.classList.toggle('on', a.dataset.id === page.id));
  unmount?.();
  unmount = null;
  currentPage = page;
  // elemento novo a cada rota: uma tela que ainda estava carregando não aparece junto com a outra
  const root = h('main', { id: 'page', class: `page page-${page.id}` }), velha = document.querySelector('main.saindo') || document.getElementById('page');
  suave &&= velha.classList.contains(`page-${page.id}`);
  const abas = suave ? [...velha.querySelectorAll('.subtabs > button')].findIndex((b) => b.classList.contains('on')) : -1;
  if (suave) {
    const vista = velha.querySelector('[data-v].on')?.dataset.v;
    if (page === lighting && vista && vista !== 'basico') telaPedida.tela ??= vista;
    velha.removeAttribute('id'); velha.classList.add('saindo'); velha.inert = true;
    root.classList.add('entrando');
    Object.assign(root.style, { position: 'absolute', visibility: 'hidden', left: `${velha.offsetLeft}px`, top: `${velha.offsetTop}px`, width: `${velha.offsetWidth}px` });
    velha.after(root);
  } else velha.replaceWith(root);
  let sair = null;
  try {
    sair = (await page.mount(root, { store, rerender: () => { renderShell(); route(); } })) || null;
  } catch (e) {
    log(`Erro na tela ${page.title}:`, String(e?.message || e));
  }
  if (vez !== vezRota) return sair?.();
  unmount = sair;
  if (!suave) return;
  const bt = root.querySelectorAll('.subtabs > button')[abas];
  if (bt && !bt.classList.contains('on')) bt.click();
  root.classList.remove('entrando'); root.removeAttribute('style');
  velha.remove();
}
window.addEventListener('hashchange', route);
aoMudarChave(() => { if (store.dev) { renderShell(); route(); } });

renderConnect();
