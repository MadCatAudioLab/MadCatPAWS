// Tela dos teclados da família antiga (v1). Distribuição estudada no hub.sparklinkplayjoy.com, com a nossa moldura (cascaDe, em main.js) e os estilos v3-*: menu à esquerda, teclado em cima, ajustes embaixo. As teclas avançadas ficam em v1avancadas.js; os macros, em v1macros.js; exportar e importar, em v1arquivo.js. Firmware fica de fora: o arquivo desta família não diz de que placa é.
import { corCurso } from './tema.js';
import { completarRelato } from './relato.js';
import { h, dicaSerie, log, stepper, slider, toggle, rgbToHex, hexToRgb } from './ui.js';
import { icon } from './icons.js';
import { arrastavel } from './arrastar.js';
import { pincelLigado, usarPincel, soltarPincel, marcarPincel, notaPincel } from './pincel.js';
import { rodaV3 } from './v3cor.js';
import { encaixar } from './telav3.js';
import { painelAvancadas, tiposDe, tipoAtual, mudarTipo, relerModos, lerMts } from './v1avancadas.js';
import { painelMacro, adotar, etiquetaMacro, abrirMacroDa, arrastaMacro, usarMacro, caracteresV1, caractereDaTecla, usarCaractereV1 } from './v1macros.js';
import { quadroCaracteres } from './telacaracteres.js';
import { aplicarV1, conferirV1, exportarV1, importarV1 } from './v1arquivo.js';
import { abrirTodos, exportarTodos, importarTodos, FALHA_TODOS, NOTA_TODOS } from './saida.js';
import { progress } from './configfile.js';
import { graficoCurso } from './graficocurso.js';
import { regua } from './regua.js';
import { escala, ajustaJanela, mudarAjuste } from './escala.js';
import { fullKeyboard } from './keypicker.js';
import { store, physicalKeys } from './store.js';
import { formato } from './v1desenho.js';
import { modeloV1 } from './v1modelos.js';
import { createKeyboard, keyName, MODS } from './keyboard.js';
import { lerSwitches, painelSwitches } from './v1switches.js';
import { TEM, ajustesDe, botaoChaveV1, corDaLuz, fnDaTecla, ligadaV1, naLuz, notaChaveV1, painelLuzV1, painelMouseV1, pintarLuz, rotuloDe, tem } from './v1paws.js';
import { botoesSistema, painelPresetsV1, quadroModoFnV1, restaurarTeclasV1, temFabrica } from './v1sistema.js';
import { mostraFirmwareV1, painelFirmwareV1 } from './v1firmware.js';
import { CAMPO, MODO, AV, POR_TECLA, combineV1, ehCombineV1 } from './v1.js';
import { medidorDeLuz } from './v1medeluz.js';

const NOMES = { 1: '△', 0xf344: 'Cor do efeito', 0xf343: '1000/8000 Hz', 61441: 'Fn1', 61442: 'Fn2', 61443: 'Fn3', 61457: 'Fn1 one-shot', 61458: 'Fn2 one-shot', 61459: 'Fn3 one-shot', 61473: 'Fn1 toggle', 61474: 'Fn2 toggle', 61475: 'Fn3 toggle', 4644: 'Voltar', 4645: 'Avançar', 61697: 'Win', 61698: 'Mac', 61704: 'Perfil 1', 61705: 'Perfil 2', 61706: 'Perfil 3', 61707: 'WASD ↔ setas', 61708: 'Perfil 4', 62217: 'Trava Win', 62224: 'Luz modo+', 62225: 'Luz sentido', 62255: 'Luz modo-', 62226: 'Luz +', 62227: 'Luz -', 61696: 'Restaurar', 61699: 'Calibrar', 4483: 'Player', 4490: 'E-mail', 4498: 'Calculadora', 4500: 'Arquivos', 4641: 'Buscar', 4643: 'Navegador', 29441: 'Clique esq.', 29442: 'Clique dir.', 29443: 'Clique do meio', 29444: 'Mouse ←', 29445: 'Mouse →', 29446: 'Mouse ↑', 29447: 'Mouse ↓', 29448: 'Roda +', 29449: 'Roda -', 29450: 'Avançar', 29451: 'Voltar', 4207: 'Tela +', 4208: 'Tela -', 62228: 'Luz veloc.+', 62229: 'Luz veloc.-', 62231: 'Luz', 4277: 'Próxima', 4278: 'Anterior', 4279: 'Stop', 4301: 'Play', 4322: 'Mudo', 4329: 'Vol+', 4330: 'Vol-' };
// só códigos da documentação da v1; os de mídia, luz e sistema também estão no mapa de fábrica do WIN 60 HE MAX. "Restaurar" fica de fora de propósito
export const LISTAS = [['Básico'], ['Caracteres'], ['Fn e perfis', [0, 1, 61441, 61442, 61443, 61704, 61705, 61706, 61708, 61697, 61698, 62217, 61707]], ['Mídia', [4301, 4277, 4278, 4279, 4322, 4329, 4330, 4483, 4490, 4498, 4500, 4641, 4643, 4207, 4208]], ['Iluminação', [62231, 62224, 62255, 62225, 62226, 62227, 62228, 62229]], ['Mouse', [29441, 29442, 29443, 29444, 29445, 29446, 29447, 29448, 29449, 29450, 29451]], ['F13 a F24', Array.from({ length: 12 }, (_, i) => 104 + i)], ['Combine']];
const AVANCADAS = Object.fromEntries(Object.entries(AV).map(([n, v]) => [v, n === 'MACRO' ? 'Macro' : n]));
const POLLING = ['8 kHz', '4 kHz', '2 kHz', '1 kHz', '500 Hz', '250 Hz', '125 Hz'];
export const nome = (c) => (c == null ? '?' : ehCombineV1(c) ? [...MODS.filter(([b]) => (c >> 8) & b).map(([, n]) => n), c & 255 ? keyName(c & 255) : ''].filter(Boolean).join('+') : NOMES[c] ?? (c === 0 ? '' : c < 256 ? keyName(c) : `0x${c.toString(16)}`));

export async function lerTudo(t, passo = () => {}) {
  const le = async (rotulo, f) => { try { const v = await f(); log(`v1 ${rotulo}:`, v?.cru ? { ...v, cru: undefined } : v); return v; } catch (e) { d.incompleto = true; log(`✗ v1 ${rotulo}: ${e?.message || e}`); return null; } };
  const d = { info: t.info, incompleto: false }; // incompleto: alguma leitura ficou sem resposta
  t.semLinhas = false;
  for (const q of ['nome', 'protocolo', 'perfil', 'sistema', 'polling', 'precisao', 'cursoGeral', 'luz']) d[q] = await le(q, () => t[q]());
  if (t.versao >= 10009) { d.quantoDeCor = await le('quanto de cada cor', () => t.quantoDeCor()); d.nomes = await le('nomes dos perfis', async () => { const l = []; for (let i = 0; i < 4; i++) l.push(await t.nomePerfil(i)); return l; }); } // novidades da 1.1.4
  passo('Lendo as teclas…');
  d.posicoes = (await le('posicoes', () => t.posicoes())) ?? [];
  const teclas = [...new Set(d.posicoes.map((p) => p.tecla))];
  t.lugares = d.posicoes; if (t.semLinhas) { d.incompleto = true; log('✗ v1 posicoes: faltou uma parte das fileiras'); }
  const campo = (rotulo, n) => le(rotulo, async () => { const m = await t.campo(teclas, n); if (m.size < teclas.length) { d.incompleto = true; log(`✗ v1 ${rotulo}: ${teclas.length - m.size} de ${teclas.length} teclas sem resposta`); } return Object.fromEntries(m); });
  d.camadas = [];
  for (let c = 0; c < 4; c++) d.camadas.push((await campo(`camada ${c}`, c)) ?? {});
  passo('Lendo o acionamento…');
  for (const [k, n] of Object.entries(CAMPO)) d[k] = (await campo(k, n)) ?? {};
  d.cores = (await le('cores', async () => Object.fromEntries(await t.cores(teclas)))) ?? {};
  // de que firmware é: uma leitura só, que também serve ao relato (pedido do Victor). No de fábrica, nenhum outro comando nosso vai ao teclado
  t.paws = null;
  const patch = await t.versaoPatch();
  if (patch) log(`${modeloV1(t).nome} MadCat reconhecido: firmware MadCatPAWS v${patch}, funções habilitadas.`);
  if (patch && await le('firmware modificado', () => t.verPaws())) { d.paws = {}; await lerMts(t, d, teclas); for (const i of ajustesDe(t)) d.paws[i] = (await le(`ajuste ${i}`, () => t.ajuste(i))) ?? [0, 0, 0, 0]; }
  completarRelato({ patch, origem: patch ? 'modificado' : patch === 0 ? 'oficial' : null });
  d.switches = await le('switches', () => lerSwitches(t, teclas));
  log('v1 pacotes:', t.trafego.map((par) => par.map((b) => [...b.slice(0, 4 + b[1])].map((n) => n.toString(16).padStart(2, '0')).join('')).join('>')).join(' '));
  return d;
}

const mm = (v) => (v == null || v === 65535 ? '?' : `${v / 1000}`);
const lembrar = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, JSON.stringify(v)); return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
// atalhos de seleção da Performance, pelo código de fábrica da tecla
const LETRAS = Array.from({ length: 26 }, (_, i) => i + 4), NUMEROS = Array.from({ length: 10 }, (_, i) => i + 30), WASD = [26, 4, 22, 7];
const REPOUSOS = [1, 2, 3, 5, 10, 15, 20, 25, 30, 45, 60, 120, 0]; // minutos; 0 = nunca
const PAGINAS = [
  { id: 'luz', nome: 'Iluminação', icone: 'Sparkles', abas: [] },
  { id: 'performance', nome: 'Performance', icone: 'Gauge', abas: [['curso', 'Curso'], ['rt', 'Rapid Trigger'], ['avancado', 'Zona morta e polling'], ['switch', 'Switches'], ['calibracao', 'Calibração']] },
  { id: 'teclas', nome: 'Teclas', icone: 'Keyboard', abas: [] },
  { id: 'avancadas', nome: 'Teclas avançadas', icone: 'LayoutGrid', abas: [] },
  { id: 'macros', nome: 'Macros', icone: 'SquareCode', abas: [] },
  { id: 'config', nome: 'Configurações', icone: 'Settings', abas: [] },
  { id: 'perfis', nome: 'Perfis', foraDoMenu: true, abas: [] }, // abre pelo botão Perfis, em cima do menu
];

export async function mostrarV1(app, t, { nomeUsb, topo, rodape, sair, hid, casca }) {
  let camada = 0, pagina = 'luz', aba = 'curso', lista = 0, sel = [], ocupado = false, d;
  let mods = 1, combo = 0, pincel = '#ff0000', vivo = null, medindo = false, luzTecla = false, corSel = null, dinamico = 1; // medindo: Travel Test ligado; corSel: qual das 7 cores a roda muda
  let unidade = null, tamanho = 0, espera = 0;
  let quadro = null; // cores dos LEDs; continua valendo enquanto a tela é refeita, para a luz da troca de perfil não sumir no meio
  const aviso = h('p', { class: 'muted' }, 'Lendo o teclado…');
  const nomes = lembrar(`v1-nomes-${t.info.placa}`) ?? {}, nomePerfil = (i) => d.nomes?.[i] || nomes[i] || `Perfil ${i + 1}`; // na 1.1.4 o nome mora no teclado; nas outras, neste navegador

  async function carregar() {
    sel = []; await pararVivo();
    const velha = app.querySelector('.v1-casca'); // já aberta: a tela fica no lugar, apagada, até a leitura terminar
    if (velha) { velha.inert = true; velha.classList.add('v3-trocando'); const n = velha.querySelector('.config-btn small'); if (n) n.textContent = 'lendo…'; }
    else app.replaceChildren(h('div', { class: 'connect' }, topo(), aviso, rodape()));
    d = await lerTudo(t, (s) => { aviso.textContent = s; });
    try { await semRepouso(); } catch (e) { log(`✗ v1 repouso da luz: ${e?.message || e}`); }
    desenhar();
  }
  // com o nosso firmware a luz não apaga sozinha, como no MK60 (regra do Victor): de fábrica são 2 min, por perfil. Quem escolher um tempo em Iluminação fica com ele
  const chaveRepouso = (p) => `v1-repouso-${t.info.serie}-${p}`, escolhido = (p) => Number.isInteger(lembrar(chaveRepouso(p)));
  async function semRepouso() {
    if (!ligadaV1(t) || !d.paws || !d.luz || d.perfil == null) return;
    const casa = d.perfil, tirar = async (l, p) => { if (l.repouso > 0 && !escolhido(p)) { l = await t.mudarLuz({ repouso: 0 }); log(`v1: a luz do perfil ${p + 1} não apaga mais sozinha.`); } if (!escolhido(p)) lembrar(chaveRepouso(p), 'nunca'); return l; };
    d.luz = await tirar(d.luz, casa);
    const faltam = [0, 1, 2, 3].filter((p) => p !== casa && lembrar(chaveRepouso(p)) == null);
    if (!faltam.length) return;
    aviso.textContent = 'Ajustando a luz dos perfis…';
    try { for (const p of faltam) { await t.trocarPerfil(p); await tirar(await t.luz(), p); } } finally { await t.trocarPerfil(casa); }
  }
  // uma gravação por vez; falhou, relê tudo para a tela mostrar o que ficou no teclado
  async function mudar(rotulo, f, { reler = false, texto = 'O teclado não confirmou a mudança. Copie o log e envie para vermos.' } = {}) {
    if (ocupado) return;
    await pararVivo();
    ocupado = true; app.firstChild.inert = true;
    let falhou = false;
    try { log(`v1 → ${rotulo}`); await f(); log(`v1 ← ${rotulo}: ok`); } catch (e) { falhou = true; log(`✗ v1 ${rotulo}: ${e?.message || e}`); }
    ocupado = false; if (app.firstChild) app.firstChild.inert = false;
    if (falhou) alert(texto);
    if (falhou || reler) await carregar();
  }

  async function pararVivo() { const v = vivo; if (!v) return; v.on = false; await v.fim; }
  // lê o curso de todas as teclas sem pausa, até sair da aba; `ao` recebe [[tecla, mm, apertada]]
  function comecarVivo(ao, aoFim, calibrando = false) {
    const v = vivo = { on: true, calibrando };
    v.fim = (async () => {
      try {
        while (v.on && app.querySelector('.v1')) {
          const c = await t.cursos(), e = await t.estados();
          if (v.on) ao(d.posicoes.map((p) => [p, c[p.linha][p.coluna] / 1000, !!e[p.linha][p.coluna]]));
          await new Promise((ok) => requestAnimationFrame(ok));
        }
      } catch (x) { log(`✗ v1 leitura ao vivo: ${x?.message || x}`); }
      try { await aoFim?.(); } catch (x) { log(`✗ v1 leitura ao vivo: ${x?.message || x}`); }
      if (vivo === v) vivo = null;
    })();
  }

  // a janela mudou de tamanho: refaz só se o teclado tiver de mudar, e nunca no meio de uma gravação ou leitura ao vivo
  addEventListener('resize', function aoMudar() {
    if (!t.dev?.opened && !ocupado) return removeEventListener('resize', aoMudar);
    clearTimeout(espera); espera = setTimeout(() => { const c = app.querySelector('.v1-casca'); if (!c || c.inert || ocupado || vivo || !unidade || Math.abs(unidade() - tamanho) < 1) return; desenhar(); }, 300);
  });

  function desenhar() {
    sel = [];
    if (d.perfil != null) adotar(t, d); // antes do teclado, para as etiquetas já saírem certas
    const modoDe = (c) => (d.modo[c] ?? 0) >> 4 & 15, avancada = (c) => AVANCADAS[(d.modo[c] ?? 0) & 15];
    const de = new Map(d.posicoes.map((p) => [`${p.linha}-${p.coluna}`, p.tecla])), tecla = (k) => de.get(`${k.row}-${k.col}`), daTela = (el) => de.get(el.dataset.rc);
    const rtNormal = tem(t, TEM.rtNormal), ehRt = (m) => m === MODO.rt || (rtNormal && m === MODO.rtNormal); // sem o patch v8, o modo 3 é uma tecla comum
    const curso = (c) => (modoDe(c) === MODO.geral && d.cursoGeral ? d.cursoGeral.curso * 1000 : d.curso[c]);
    const paws = ligadaV1(t) && !!d.paws, naLuzTecla = () => pagina === 'luz' && paws && luzTecla, calibrando = () => !!vivo?.calibrando;
    const naCamada = () => pagina === 'teclas' && camada > 0, temFuncao = (c, n = camada) => ![1, undefined].includes(d.camadas[n][c]);
    const semMac = tem(t, TEM.semMac), modos = tem(t, TEM.toggle), extinta = (c) => (semMac && (c === 61697 || c === 61698) ? 0 : c); // Win e Mac como função de tecla não existem no firmware modificado
    const fnMt = (c) => { const m = !naCamada() && d.mt?.[c]; return m ? fnDaTecla(m.teclas[1]) : null; };
    const naTela = (c) => {
      if (!naCamada() && avancada(c) === 'Macro' && caractereDaTecla(t, d, c)) return caractereDaTecla(t, d, c);
      const m = !naCamada() && d.mt?.[c]?.teclas[1] && d.mt[c], v = m ? m.teclas[1] : extinta(d.camadas[naCamada() && temFuncao(c) ? camada : 0][c]), f = modos && fnDaTecla(v);
      return f ? `Fn${f.n}` : m ? rotuloDe(v) : nome(v);
    };
    // tecla que é só Fn: o modo na etiqueta e, no toggle, on na principal e off na camada que ela desliga
    const modoNa = (c) => { const f = modos && !avancada(c) && fnDaTecla(d.camadas[0][c]); return f && (!naCamada() || (f.modo === 'toggle' && f.n === camada)) ? f.modo : null; };
    const emPerf = (...l) => pagina === 'performance' && l.includes(aba);
    const conteudo = h('div', { class: 'content' }), modelo = d.nome || nomeUsb, titulo = d.paws ? `${modelo} MadCat` : modelo;
    completarRelato({ modelo });
    const opcoes = (itens, atual, f) => itens.map((n, i) => h('button', { class: 'ghost' + (i === atual ? ' on' : ''), onClick: () => i !== atual && f(i) }, n));
    // as cores que os LEDs mostram, lidas do teclado enquanto a tela de luz está aberta (firmware modificado v6)
    let efeitoVivo = true; const leLeds = tem(t, TEM.leds), ordemLed = new Map();
    try { efeitoVivo = localStorage.getItem('luz-ao-vivo') !== '0'; } catch {}
    if (leLeds) for (const l of [1, 2, 3, 4, 5]) d.posicoes.filter((p) => p.linha === l).sort((a, b) => ((l & 1) === modeloV1(t).ledInverso ? b.coluna - a.coluna : a.coluna - b.coluna)).forEach((p) => ordemLed.set(`${p.linha}-${p.coluna}`, ordemLed.size));
    const chaveVivo = leLeds && toggle({ label: 'Mostrar efeito nas teclas', value: efeitoVivo, onChange: (v) => { efeitoVivo = v; try { localStorage.setItem('luz-ao-vivo', v ? '1' : '0'); } catch {} if (!v) { quadro = null; kb.recolor(); } } });
    // repouso da luz, do próprio teclado: sem tecla apertada por alguns minutos os LEDs apagam, e o desenho parece travado
    const avisoSono = leLeds && h('p', { class: 'muted small aviso-sono', hidden: true });
    // o teclado troca o quadro a cada 20 ms, mais ou menos, e a tela tem outro ritmo: o desenho desliza de um quadro ao outro, senão a luz anda aos trancos
    const inteiro = tem(t, TEM.quadro), filme = [], ATRASO = inteiro ? 34 : 45; let hora = 0, periodo = 20, pedido = 0; // hora: a de cada quadro no ritmo do teclado, sem o vaivém da leitura
    const chegou = (q) => {
      const ag = performance.now(), vao = ag - (hora + periodo);
      if (Math.abs(vao) > 60) { hora = ag; if (vao > 200 || !quadro) filme.length = 0; } else { hora += periodo + vao * 0.15; periodo = Math.min(50, Math.max(16, periodo + vao * 0.01)); }
      filme.push({ q, em: hora }); if (filme.length > 8) filme.shift();
      pedido ||= requestAnimationFrame(deslizar);
    };
    // firmware v9: a hora de cada quadro vem do próprio teclado; aqui só se acerta a diferença entre os dois relógios
    let horaTec = 0, desvio = null;
    const chegouInteiro = (r, em) => {
      horaTec += ((r.hora - horaTec) << 16) >> 16; const x = em - horaTec, novo = desvio === null || Math.abs(x - desvio) > 40;
      desvio = novo ? x : desvio + (x - desvio) * 0.1; if (novo) filme.length = 0;
      const u = filme.at(-1), q = u && u.q.every((c, i) => c.R === r.cores[i].R && c.G === r.cores[i].G && c.B === r.cores[i].B) ? u.q : r.cores;
      filme.push({ q, em: horaTec + desvio }); if (filme.length > 8) filme.shift();
      pedido ||= requestAnimationFrame(deslizar);
    };
    function deslizar(ag) {
      pedido = 0;
      if (!kb.el.isConnected || pagina !== 'luz' || luzTecla || !efeitoVivo || !filme.length) { filme.length = 0; return; }
      const em = ag - ATRASO; while (filme.length > 1 && filme[1].em <= em) filme.shift();
      const [a, b] = filme, k = b ? Math.min(1, Math.max(0, (em - a.em) / (b.em - a.em || 1))) : 0, x = (m, n) => Math.round(m + (n - m) * k);
      const q = !b || !k || a.q === b.q ? a.q : a.q.map((c, i) => ({ R: x(c.R, b.q[i].R), G: x(c.G, b.q[i].G), B: x(c.B, b.q[i].B) }));
      if (q !== quadro) { quadro = q; kb.recolor(); }
      if (b) pedido = requestAnimationFrame(deslizar);
    }
    async function verLeds() {
      let falhas = 0, antes = '', escuro = 0, ultimo = -1, mudou = 0;
      const ritmo = inteiro && medidorDeLuz(log), digitou = (e) => { if (!e.repeat) ritmo.tecla(); };
      if (ritmo) addEventListener('keydown', digitou, true);
      while (kb.el.isConnected && t.dev?.opened && falhas < 3) {
        const ver = efeitoVivo && pagina === 'luz' && !luzTecla && !ocupado && !document.hidden;
        const inicio = performance.now(); let espera = 12;
        if (ritmo && !ver) ritmo.corta(inicio);
        if (ver) try {
          let q;
          if (inteiro) { // um pedido por quadro, logo depois de ele ir aos LEDs
            const r = await t.quadro(), ag = performance.now(), novo = r.cores && r.n !== ultimo; falhas = 0;
            if (novo || !mudou) mudou = ag;
            if (r.cores) ritmo.ve(r.n, r.hora, ag);
            espera = ag - mudou > 300 ? 100 : novo ? Math.max(4, 23 - r.idade) : 5; // parado (luz desligada): pergunta devagar
            espera += ag - inicio; q = r.cores ?? (ag - mudou > 300 ? Array.from({ length: ordemLed.size }, () => ({ R: 0, G: 0, B: 0 })) : null);
            if (r.cores && (novo || !quadro) && efeitoVivo && pagina === 'luz' && !luzTecla) { ultimo = r.n; chegouInteiro(r, (inicio + ag) / 2 - r.idade); }
            else if (!r.cores && q && efeitoVivo && pagina === 'luz' && !luzTecla && (!quadro || quadro.some((c) => c.R || c.G || c.B))) { quadro = q; filme.length = 0; kb.recolor(); }
            if (!q) { await new Promise((ok) => setTimeout(ok, 5)); continue; }
          } else {
            q = await t.leds(); const s = JSON.stringify(q); falhas = 0;
            if (efeitoVivo && pagina === 'luz' && !luzTecla && (s !== antes || !quadro)) { antes = s; chegou(q); }
          }
          if (q.some((x) => x.R || x.G || x.B) || !d.luz?.ligada || !d.luz.brilho || !d.luz.repouso) escuro = 0; else escuro ||= performance.now();
          const dormiu = !!escuro && performance.now() - escuro > 1500;
          if (avisoSono.hidden === dormiu) { avisoSono.hidden = !dormiu; avisoSono.textContent = `O teclado apagou a luz depois de ${d.luz?.repouso} min sem uso. Aperte qualquer tecla para acender. O tempo está em Ajustes > Apagar a luz sem uso.`; }
        } catch { falhas++; }
        // até a v8, uma leitura a cada 12 ms, no máximo: acompanha o teclado sem perguntar mais em monitor de 144 Hz
        await new Promise((ok) => setTimeout(ok, ver ? Math.max(0, espera - (performance.now() - inicio)) : 200));
      }
      if (ritmo) { ritmo.corta(performance.now()); removeEventListener('keydown', digitou, true); }
      if (falhas === 3) { log('v1: o teclado parou de informar as cores; o efeito nas teclas foi pausado.'); quadro = null; kb.recolor(); }
    }
    // perfil trocado pela tecla: o teclado não avisa, então o app pergunta. Os LEDs continuam sendo lidos durante a releitura, e a indicação de perfil aparece inteira
    async function vigiarPerfil() {
      let falhas = 0;
      const livre = () => kb.el.isConnected && t.dev?.opened && !ocupado && !vivo && !app.firstChild?.inert && !document.querySelector('dialog[open]');
      while (kb.el.isConnected && t.dev?.opened && falhas < 3) {
        await new Promise((ok) => setTimeout(ok, 700));
        if (document.hidden || !livre() || d.perfil == null) continue;
        try { const p = await t.perfil(true); falhas = 0; if (p !== d.perfil && p < 4 && livre()) { log(`v1: perfil ${p + 1} escolhido no teclado.`); return await carregar(); } } catch { falhas++; }
      }
    }
    let kb = null; const fundo = new Map(), agora = new Map(); // calibração: o ponto mais fundo de cada tecla; Travel Test: [mm, apertada]
    if (d.posicoes.length) {
      store.styles = formato(d.posicoes);
      unidade = () => { const ks = physicalKeys(), max = (f) => Math.max(...ks.map(f)); return Math.max(34, Math.min(51, 0.3 * innerHeight / escala / max((k) => k.y + k.h), (innerWidth / escala - 740) / max((k) => k.x + k.w))); };
      kb = createKeyboard({
        selectable: true, arrasta: () => pagina === 'teclas', unit: (tamanho = unidade()),
        // numa camada Fn: a função dela no meio e o nome da tecla no canto; sem função própria (△), o nome da tecla, apagado
        label: (k) => naTela(tecla(k)).replace(/([+/])(?=.)/g, '$1\u200b'),
        badge: (k) => (calibrando() ? '' : pagina === 'teclas' && modoNa(tecla(k)) ? { momentary: 'Momentary', oneshot: 'One-shot', toggle: 'Toggle' }[modoNa(tecla(k))] : naCamada() ? (temFuncao(tecla(k)) ? nome(d.camadas[0][tecla(k)]) : '') : avancada(tecla(k)) === 'Macro' ? etiquetaMacro(t, d, tecla(k)) : avancada(tecla(k)) ?? ''),
        classe: (k) => [naCamada() && (temFuncao(tecla(k)) ? 'na-fn' : 'herdada'), k.w < 1.4 && naTela(tecla(k)).length > (naCamada() ? 5 : 7) && 'longa'].filter(Boolean).join(' '),
        cantos: (k) => {
          const c = tecla(k), m = modoDe(c);
          if (pagina === 'teclas') return modoNa(c) === 'toggle' ? ['', '', camada ? 'off' : 'on'] : null;
          if (emPerf('avancado')) return m === MODO.geral ? null : ['', mm(d.mortaPressionar[c]), mm(d.mortaSoltar[c])];
          return !emPerf('curso', 'rt') ? null : ehRt(m) ? [mm(d.curso[c]), mm(d.pressionar[c]), mm(d.soltar[c])] : [mm(curso(c))];
        },
        color: (k) => {
          const c = tecla(k), a = agora.get(c);
          if (medindo) return a?.[0] > 0.05 ? corCurso(a[1]) : null;
          if (naLuzTecla()) return naLuz(d, c) ? corDaLuz(d, c) : null;
          if (pagina !== 'luz') return null;
          const x = quadro?.[ordemLed.get(`${k.row}-${k.col}`)], pintada = d.luz?.modo === POR_TECLA && d.cores[c];
          // em Cor por tecla vale a cor pintada, exata; se o LED mostra outra coisa (a indicação de perfil, o Caps), vale o LED
          if (pintada && (!x || (d.luz.ligada && (!d.luz.brilho || ['R', 'G', 'B'].every((n) => Math.abs(x[n] - pintada[n]) <= 40))))) return rgbToHex(pintada);
          return x && (x.R || x.G || x.B) ? rgbToHex(x) : null;
        },
        info: (k) => (calibrando() ? { topo: fundo.get(tecla(k)) ? 'Apertada' : '', pe: fundo.get(tecla(k))?.toFixed(2) ?? '', classe: fundo.get(tecla(k)) ? 'cal-sim' : 'cal-nao' } : null),
        onSelect: (l) => {
          if (emPerf('calibracao') || (pagina === 'luz' && !naLuzTecla() && d.luz?.modo !== POR_TECLA)) return l.length && kb.select(() => false);
          const nova = l.find((k) => !sel.includes(tecla(k))); // em Teclas, uma por vez: a troca não pode ir para duas sem querer
          if (['teclas', 'macros'].includes(pagina) && l.length > 1) { sel = []; return kb.select((k) => k === (nova ?? l[0])); }
          if (pagina === 'avancadas' && l.length > 2) { const velhas = l.filter((k) => k !== nova); return kb.select((k) => k === nova || k === velhas.at(-1)); }
          const antes = sel.filter((x) => l.some((k) => tecla(k) === x)); // na ordem em que foram escolhidas
          sel = [...antes, ...l.map(tecla).filter((x) => !antes.includes(x))];
          if (medindo) return desligarMedida().then(painel);
          if (pagina === 'macros' && sel[0]) abrirMacroDa(t, d, sel[0]);
          painel();
        },
      });
    }

    const copiarLog = () => navigator.clipboard?.writeText(document.getElementById('log').textContent);
    const restaurar = h('button', { class: 'ghost', onClick: () => confirm('Restaurar TUDO para o padrão de fábrica (layout, luz, performance, macros)? A calibração também se perde: calibre as teclas depois.') && mudar('padrão de fábrica', async () => { await t.padraoFabrica(); await t.voltar(hid); for (const p of [0, 1, 2, 3]) lembrar(chaveRepouso(p), null); }, { reler: true }) }, 'Restaurar padrão de fábrica');
    const desconectar = async () => { await pararVivo(); sair(); };
    // sem teclas para mostrar, ou no meio de uma gravação de firmware: a tela simples
    if (!kb || t.info.gravando) return app.replaceChildren(h('div', { class: 'connect v1' }, topo(), h('h2', { class: 'v1-nome' }, h('span', { title: dicaSerie(t.info.serie) }, titulo)),
      h('p', { class: 'warn' }, !t.info.gravando ? 'O teclado não informou as teclas. Copie o log e envie para vermos.' : mostraFirmwareV1(t) ? 'Este teclado está no modo de gravação de firmware e não digita até receber um inteiro. Escolha o arquivo abaixo.' : 'Este teclado está no modo de gravação de firmware. Use o atualizador do fabricante.'),
      t.info.gravando && mostraFirmwareV1(t) && painelFirmwareV1(t, { antes: pararVivo }),
      h('div', { class: 'row' }, h('button', { onClick: copiarLog }, 'Copiar log'), !t.info.gravando && restaurar, h('button', { class: 'ghost', onClick: desconectar }, 'Desconectar')), rodape()));

    // ---- navegação ----
    const desligarMedida = async () => { medindo = false; await pararVivo(); agora.clear(); kb.refresh(); };
    const ir = async (pag, qual) => {
      if (pag === pagina && (!qual || qual === aba)) return;
      const seguem = pag === pagina && pagina === 'performance' && qual !== 'calibracao'; // a seleção continua entre as abas da Performance
      await desligarMedida(); fundo.clear(); pagina = pag; if (qual) aba = qual;
      if (!seguem && sel.length) kb.select(() => false);
      menu(); kb.refresh(); painel();
    };
    const itens = PAGINAS.filter((p) => !p.foraDoMenu).map((p) => h('button', { class: 'menu-item', 'data-pagina': p.id, onClick: () => ir(p.id) }, icon(p.icone, 20), h('span', {}, p.nome)));
    const abas = h('div', { class: 'v3-abas' }), lateral = h('div', { class: 'subtabs' }), topoKb = h('div', { class: 'panel top-panel v3-topo v1-topo' }), embaixo = h('div', { class: 'panel bottom-panel' }, lateral, conteudo);
    const esquerda = h('div', { class: 'left' }), direita = h('div', { class: 'right' }), camadas = h('div', { class: 'row tight v1-camadas' });
    encaixar(conteudo);
    const ladoBt = (n, f, on) => h('button', { class: 'ghost side-btn' + (on ? ' on' : ''), onClick: f }, n);
    const escolher = (l) => async () => { if (medindo) { await desligarMedida(); painel(); } kb.select((k) => l.includes(tecla(k))); };
    const todas = d.posicoes.map((p) => p.tecla);
    function menu() {
      itens.forEach((b) => b.classList.toggle('on', b.dataset.pagina === pagina));
      const p = PAGINAS.find((x) => x.id === pagina);
      abas.hidden = !p.abas.length;
      abas.replaceChildren(...p.abas.filter(([id]) => id !== 'switch' || d.switches).map(([id, n]) => h('button', { class: id === aba ? 'on' : '', 'data-id': id, onClick: () => ir(pagina, id) }, n)));
      topoKb.hidden = ['config', 'perfis'].includes(pagina); // telas sem nada para fazer no teclado
      const l = pagina === 'teclas' ? [['Predefinições', lista < 0, () => { lista = -1; menu(); painel(); }], ...LISTAS.map(([n], i) => [n, i === lista, () => { lista = i; menu(); painel(); }])]
        : pagina === 'avancadas' ? tiposDe(t).map((n) => [n, n === tipoAtual(t), () => { mudarTipo(n); kb.select(() => false); menu(); painel(); }])
          : pagina === 'luz' && paws ? ['Luz do teclado', 'Luz do perfil e Caps'].map((n, i) => [n, i === +luzTecla, () => { luzTecla = !!i; kb.select(() => false); menu(); kb.refresh(); painel(); }]) : [];
      lateral.hidden = !l.length; embaixo.classList.toggle('so-conteudo', !l.length);
      lateral.replaceChildren(...l.map(([n, on, f]) => h('button', { class: 'ghost' + (on ? ' on' : ''), 'data-lista': n, onClick: () => !on && f() }, n)));
      direita.replaceChildren(...(emPerf('curso', 'rt', 'avancado', 'switch') ? [['Selecionar todas', todas], ['WASD', WASD], ['Números', NUMEROS], ['Letras', LETRAS], ['Desmarcar', []]].map(([n, x]) => ladoBt(n, escolher(x))) : pagina === 'teclas' ? [camada && modos && quadroModoFnV1({ t, d, n: camada, mudar, redesenhar }), temFabrica(t, d) && btRestaurar()].filter(Boolean) : pagina === 'luz' && chaveVivo && !luzTecla ? [chaveVivo, avisoSono] : []));
      esquerda.replaceChildren(...(semMac ? [botoesSistema({ t, d, mudar, redesenhar })] : [])); esquerda.classList.toggle('com-sistema', semMac); topoKb.classList.toggle('modos-fn', modos && pagina === 'teclas');
      camadas.hidden = pagina !== 'teclas';
      camadas.replaceChildren(...(d.sistema && !semMac ? [h('span', { class: 'v1-grupo' }, opcoes(['WIN', 'MAC'], d.sistema === 'Mac' ? 1 : 0, (i) => mudar(`sistema ${i ? 'Mac' : 'Windows'}`, () => t.trocarSistema(!!i), { reler: true, texto: 'O teclado não trocou de sistema. Se ele tem o firmware modificado, desconecte, conecte de novo e use os botões Windows e Mac.' })))] : []),
        h('span', { class: 'v1-grupo' }, opcoes(['Principal', 'Fn1', 'Fn2', 'Fn3'], camada, (i) => { camada = i; menu(); kb.refresh(); })));
    }

    // só as teclas, como no v2; o "Restaurar padrão de fábrica" de Configurações apaga tudo
    const btRestaurar = () => h('button', { class: 'ghost small-btn', 'data-restaurar': '', onClick: () => confirm('Restaurar as teclas de fábrica nas 4 camadas deste perfil?\n\nOs macros e caracteres postos nas teclas saem delas. A luz, o curso e as outras teclas avançadas não mudam. Exporte seu perfil antes se quiser poder voltar.')
      && mudar('teclas de fábrica', async () => { await restaurarTeclasV1(t, d, { semMac, relerModos: (l) => relerModos(t, d, l) }); redesenhar(); }) }, icon('RotateCcw', 14), 'Restaurar');

    // ---- mapear ----
    const chamarAviso = () => conteudo.querySelector('.v3-aviso')?.animate([{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }], { duration: 250, iterations: 2 });
    // As camadas desta família têm defeitos no firmware (medidos no 1.1.1 do WIN 60 HE MAX; o hub oficial grava igual a nós). O firmware modificado corrige (d.paws).
    const fnDe = (v) => (v >= 61441 && v <= 61443 ? v - 61440 : (modos && fnDaTecla(v ?? 0)?.n) || 0), tecladas = [...new Set(todas)], quemTem = (n) => tecladas.filter((x) => (d.mt?.[x] ? [...d.mt[x].teclas, d.mt[x].duplo].some((v) => fnDe(v) === n) : fnDe(d.camadas[0][x]) === n));
    const tapada = (x, n) => { const v = d.camadas[n][x]; return v != null && v !== 1 && !fnDe(v); }; // a própria tecla Fn com outra função na camada que ela abre
    function problemas() {
      const l = [];
      for (const n of [1, 2, 3]) {
        const q = quemTem(n);
        if (q.length > 1 && !d.paws) l.push(`Há ${q.length} teclas com Fn${n}. O firmware desta família só atende uma; deixe só uma.`);
        if (!d.paws && q.some((x) => tapada(x, n))) l.push(`A tecla que abre a Fn${n} tem outra função dentro da própria Fn${n}. A camada pode soltar ou prender; escolha △ para ela nessa camada.`);
        const usa = tecladas.some((x) => !fnDe(d.camadas[n][x]) && ![0, 1, undefined].includes(d.camadas[n][x]));
        if (camada === n && usa && !quemTem(n).length && ![1, 2, 3].some((c) => tecladas.some((x) => fnDe(d.camadas[c][x]) === n))) l.push(`Nenhuma tecla abre a Fn${n}: ponha Fn${n} numa tecla da camada principal.`);
      }
      const escondidas = camada && !d.paws ? tecladas.filter((x) => avancada(x) && ![0, 1, undefined].includes(d.camadas[camada][x])) : [];
      if (escondidas.length) l.push(`Não funcionam nesta camada, porque a tecla usa função avançada: ${escondidas.map((x) => nome(d.camadas[0][x])).join(', ')}.`);
      return l;
    }
    const seguro = (x, c, code) => {
      const n = fnDe(code), antes = fnDe(d.camadas[c][x]);
      return [
        !c && n && !d.paws && quemTem(n).some((y) => y !== x) && `Já existe outra tecla com Fn${n}. O firmware desta família só atende uma por camada: esta pode não funcionar. Continuar?`,
        !c && antes && antes !== n && quemTem(antes).length === 1 && `Esta é a única tecla que abre a Fn${antes}. Sem ela, a camada não abre; para voltar, ponha a Fn${antes} em outra tecla pelo app. Continuar?`,
        c && !n && code !== 1 && !modos && fnDe(d.camadas[0][x]) === c && `Esta é a própria tecla que abre a Fn${c}. Com outra função aqui, a camada pode soltar ou ficar presa. Continuar?`,
        c && !n && code > 1 && !d.paws && avancada(x) && `Esta tecla usa ${avancada(x)}, e no firmware original a função avançada vale sobre a da camada: esta função não vai sair. Continuar?`,
      ].every((p) => !p || confirm(p));
    };
    const volta = (x) => { const f = camada && modos && (fnDaTecla(d.camadas[0][x]) ?? fnDaTecla(d.mt?.[x]?.teclas[1] ?? 0)); return f && f.n === camada && f.modo !== 'momentary' && !(alert(`Esta tecla liga a Fn${camada}, e aqui ela é a volta para a camada principal. Para usar esta posição, mude o modo para Momentary ou tire a Fn${camada} dela.`), 0); };
    // vazio ou △ em várias teclas: a tecla que abre a camada, as Fn da principal e as avançadas ficam como estão
    const pintarTeclas = (l, code) => {
      const c = camada, vai = [...new Set(l)].filter((x) => d.camadas[c][x] !== code && (c ? !(code === 0 && quemTem(c).includes(x)) && !(code === 0 && avancada(x) && !d.paws) : !fnDe(d.camadas[0][x]) && !avancada(x)));
      if (vai.length) return mudar(`camada ${c}, teclas ${vai.join(' ')} = ${code}`, async () => { for (const x of vai) d.camadas[c][x] = await t.gravar(x, c, code); kb.refresh(); });
    };
    const atribuir = (code, alvo = [...sel]) => {
      if (!alvo.length) return code < 2 ? usarPincel(code, { code }) : (soltarPincel(), chamarAviso());
      const c = camada;
      if (code !== 1 && alvo.some(volta)) return;
      if (!alvo.every((x) => seguro(x, c, code))) return;
      return mudar(`camada ${c}, teclas ${alvo.join(' ')} = ${code}`, async () => { for (const x of alvo) d.camadas[c][x] = await t.gravar(x, c, code); kb.refresh(); painel(); });
    };
    function trocar(a, b) {
      const c = camada, m = d.camadas[c], va = m[a], vb = m[b], ehFn = fnDe;
      if (va === vb || va == null || vb == null) return;
      if (c && ![[a, vb], [b, va]].every(([x, v]) => seguro(x, c, v))) return; // na principal, a troca não duplica nem perde a Fn
      const passos = ehFn(vb) ? [[a, vb], [b, va]] : [[b, va], [a, vb]]; // se parar no meio, a função fica repetida, nunca perdida; a Fn vai sempre primeiro
      return mudar(`camada ${c}, tecla ${a} ↔ ${b}`, async () => { for (const [x, v] of passos) m[x] = await t.gravar(x, c, v); kb.refresh(); kb.select((k) => tecla(k) === b); if (!sel.length) painel(); });
    }
    const solta = { alvo: '.v3-topo [data-rc]' };
    arrastavel(conteudo, { ...solta, seletor: '[data-code]',
      dado: (el) => (pagina !== 'teclas' || ocupado || lista < 0 || ['Combine', 'Caracteres'].includes(LISTAS[lista][0]) ? null : { code: +el.dataset.code, texto: nome(+el.dataset.code) || 'Nenhuma' }),
      soltar: (x, el) => { const k = daTela(el); kb.select((y) => tecla(y) === k); atribuir(x.code, [k]); } });
    arrastavel(conteudo, { ...solta, seletor: '[data-car]', dado: (el) => (ocupado ? null : { car: el.dataset.car, texto: el.dataset.car }), soltar: (x, el) => { const k = daTela(el); kb.select((y) => tecla(y) === k); usarCaractere(x.car, k); } });
    // nesta família o macro é função avançada da tecla: não existe por camada
    const usarCaractere = (ch, k = sel[0]) => (k == null ? conteudo.querySelector('.v3-aviso')?.animate([{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }], { duration: 250, iterations: 2 }) : camada ? alert('Neste teclado, o macro vale para a tecla inteira, não só na camada Fn. Escolha a camada principal.') : usarCaractereV1({ t, d, mudar, redesenhar }, ch, k));
    arrastavel(conteudo, { ...solta, seletor: '[data-cor-luz]', dado: (el) => (ocupado || !naLuzTecla() ? null : { n: +el.dataset.corLuz, cor: el.style.background }), soltar: (x, el) => mudar('luz do perfil: pintar', async () => { await pintarLuz(t, d, [daTela(el)], x.n); redesenhar(); }) });
    arrastavel(conteudo, { ...solta, seletor: '[data-macro]',
      dado: (el) => (pagina !== 'macros' || ocupado ? null : arrastaMacro(t, d, +el.dataset.macro)),
      soltar: (x, el) => usarMacro({ t, d, mudar, redesenhar }, x.macro, daTela(el)) });
    arrastavel(kb.el, { ...solta, seletor: '[data-rc]',
      pincel: () => { const p = pagina === 'teclas' && !ocupado && pincelLigado(); return p ? { dado: p.code, soltar: (code, els) => pintarTeclas(els.map(daTela), code) } : null; },
      dado: (el) => { const v = d.camadas[camada][daTela(el)]; return pagina !== 'teclas' || ocupado || !v || (camada && v === 1) ? null : { tecla: daTela(el), texto: nome(v) }; },
      soltar: (x, el) => trocar(x.tecla, daTela(el)) });

    // valores em mm; o modo muda só os 4 bits dele, a função avançada da tecla fica. modo null = cada tecla continua no seu
    const ajustar = (modo, campos = {}, alvo = [...sel]) => mudar(`acionamento de ${alvo.join(' ')}: modo ${modo ?? 'atual'} ${JSON.stringify(campos)}`, async () => {
      for (const c of alvo) {
        if (d.modo[c] == null) throw new Error('o teclado não informou o modo desta tecla'); // gravar sem saber apagaria a função avançada dela
        for (const [k, v] of Object.entries(campos)) d[k][c] = await t.gravar(c, CAMPO[k], Math.round(v * 1000));
        const m = (modo ?? modoDe(c)) << 4 | (d.modo[c] & 15);
        if (d.modo[c] !== m) d.modo[c] = await t.gravar(c, CAMPO.modo, m);
      }
      kb.refresh(); painel();
    });
    const redesenhar = () => { menu(); kb.refresh(); painel(); };
    const cartao = (nomeC, ...els) => h('div', { class: 'card v3-coluna' }, h('h3', {}, nomeC), els);
    const nota = (x) => h('p', { class: 'muted small' }, x);

    function painel() { montarPainel(); marcarPincel(); }
    function montarPainel() {
      conteudo.replaceChildren();
      if (naLuzTecla()) return conteudo.append(painelLuzV1({ t, d, sel, mudar, limpar: () => kb.select(() => false), redesenhar }));
      if (pagina === 'luz') return painelLuz();
      if (pagina === 'performance') return aba === 'calibracao' ? painelCalibracao() : aba === 'switch' ? conteudo.append(painelSwitches({ t, d, sel, mudar, redesenhar })) : painelPerformance();
      if (pagina === 'perfis') return painelPerfis();
      if (pagina === 'config') return painelConfig();
      if (pagina === 'avancadas') return conteudo.append(...[notaChaveV1(t), painelAvancadas({ t, d, sel, mudar, limpar: () => kb.select(() => false), escolher: (l) => kb.select((k) => l.includes(tecla(k))), redesenhar })].filter(Boolean));
      if (pagina === 'macros') return conteudo.append(painelMacro({ t, d, tecla: sel[0], mudar, redesenhar }));
      painelTeclas();
    }
    function painelTeclas() {
      if (lista < 0) return conteudo.append(painelPresetsV1({ t, d, mudar, redesenhar, semMac, relerMt: (l) => relerModos(t, d, l) }));
      const [aqui, l] = LISTAS[Math.max(0, lista)], L = l?.filter((c) => !(c === 1 && !camada) && extinta(c) === c && !(paws && c > 29449 && c < 29452)).concat(paws && aqui === 'Mídia' ? [4644, 4645] : []); // △ só existe nas camadas Fn; com o firmware modificado, Avançar e Voltar são teclas do navegador
      if (!sel.length) conteudo.append(h('p', { class: 'v3-aviso center' }, aqui === 'Combine' ? 'Selecione uma tecla no teclado acima.' : 'Selecione uma tecla no teclado acima, ou arraste uma função até ela.'));
      if (aqui === 'Combine') conteudo.append(h('div', { class: 'row tight combine' }, MODS.map(([bit, n]) => h('button', { class: 'ghost' + (mods & bit ? ' on' : ''), onClick: () => { mods ^= bit; painel(); } }, n)), h('span', { class: 'muted' }, '+'), h('span', { class: 'macro-tag' }, combo ? keyName(combo) : 'Escolha a tecla abaixo'),
        h('button', { disabled: !mods || !combo, onClick: () => atribuir(combineV1(mods, combo)) }, 'Aplicar na tecla')), fullKeyboard((c) => { if (c >= 224) mods ^= 1 << ((c - 224) % 4); else combo = c; painel(); }));
      else if (aqui === 'Caracteres') conteudo.append(quadroCaracteres({ onde: caracteresV1(t, d), usar: (ch) => usarCaractere(ch), notas: ['Neste teclado, o caractere vale na camada principal, em até 8 teclas por perfil.'] }));
      else conteudo.append(...(L ? [h('div', { class: 'keygrid' }, L.map((c) => h('button', { class: 'keybtn', 'data-code': c, ...(c < 2 ? { 'data-pincel': c } : {}), onClick: () => atribuir(c) }, c === 1 ? '△ Igual à principal' : nome(c) || 'Nenhuma'))), L.some((c) => c < 2) ? notaPincel() : ''] : [fullKeyboard((c) => atribuir(c))]));
      const avisos = problemas();
      if (avisos.length) conteudo.append(h('div', { class: 'warn small v1-problemas' }, avisos.map((x) => h('p', {}, x))));
      if (camada && !d.paws) conteudo.append(h('p', { class: 'muted small center' }, 'Ao usar uma camada, solte a tecla antes da Fn. Se a Fn sair primeiro, este firmware pode mandar também a função da camada principal. O defeito é do teclado, e acontece igual com o programa oficial.'));
      if (paws && aqui === 'Mouse') conteudo.append(painelMouseV1({ t, d, mudar, redesenhar: painel }));
    }

    // ---- performance: os ajustes à esquerda e o Travel Test ao lado, como no hub desta família ----
    function painelPerformance() {
      const c = sel.at(-1) ?? todas[0], tem = !!sel.length, { passo = 0.01, min = 0.1, max = 3.5 } = d.precisao ?? {};
      const barra = (label, k, modo, alvo) => stepper({ label, min: k.startsWith('morta') ? 0 : k === 'curso' ? min : passo, max: k.startsWith('morta') ? 1 : max, step: passo, value: (k === 'curso' ? curso(c) : d[k][c] ?? 0) / 1000, unit: 'mm', vertical: true, onChange: (v) => ajustar(modo, { [k]: v }, alvo) });
      const pede = (texto, liga, ...els) => (liga ? els : [h('p', { class: 'v3-aviso' }, texto), h('div', { class: 'v3-espera', inert: true }, els)]);
      const geral = () => d.cursoGeral, mudaGeral = (rotulo, x) => mudar(rotulo, async () => { d.cursoGeral = await t.mudarCursoGeral(x); kb.refresh(); painel(); });
      let cartoes;
      if (aba === 'curso') cartoes = [
        cartao('Curso geral', nota('Vale para todas as teclas que não têm curso próprio nem Rapid Trigger.'), geral() ? stepper({ label: 'Curso geral', min, max, step: passo, value: geral().curso, unit: 'mm', vertical: true, onChange: (v) => mudaGeral(`curso geral ${v}`, { curso: v }) }) : nota('O teclado não informou o curso geral.')),
        cartao('Curso da tecla', ...pede('Selecione teclas no teclado acima.', tem, nota('Só para as teclas selecionadas.'), barra('Curso de acionamento', 'curso', MODO.tecla), h('div', { class: 'row tight' }, h('button', { class: 'ghost', disabled: !sel.some((x) => modoDe(x) !== MODO.geral), onClick: () => ajustar(MODO.geral) }, 'Voltar ao curso geral')))),
      ];
      else if (aba === 'rt') {
        const m = modoDe(c), rt = tem && ehRt(m), modoRt = rt ? m : MODO.rt; // mexer nos cursos mantém o modo da tecla; ligar entra no contínuo, como no v2
        cartoes = [cartao('Rapid Trigger', ...pede('Selecione teclas no teclado acima.', tem, toggle({ label: 'Rapid Trigger nas teclas selecionadas', value: rt, onChange: (v) => ajustar(v ? MODO.rt : MODO.geral) }),
          rtNormal && rt && h('div', { title: 'Ligado: a tecla volta a acionar em qualquer altura, até ser solta por completo. Desligado: acima do primeiro acionamento, ela só volta a acionar ao passar por ele de novo.' },
            toggle({ label: 'Rapid Trigger contínuo', value: m === MODO.rt, onChange: (v) => ajustar(v ? MODO.rt : MODO.rtNormal) })),
          h('div', { class: 'row-center' + (tem && !rt ? ' v3-espera' : ''), inert: !rt }, barra('Primeiro acionamento', 'curso', modoRt), barra('Sensibilidade ao pressionar', 'pressionar', modoRt), barra('Sensibilidade ao soltar', 'soltar', modoRt))))];
      } else {
        const alvo = sel.filter((x) => modoDe(x) !== MODO.geral), z = (label, k) => stepper({ label, min: 0, max: 1, step: passo, value: geral()[k], unit: 'mm', vertical: true, onChange: (v) => mudaGeral(`${label} geral ${v}`, { [k]: v }) });
        cartoes = [
          cartao('Zona morta geral', nota('Um pouco de zona morta evita toques sem querer e falhas ao soltar.'), geral() ? h('div', { class: 'row-center' }, z('Ao pressionar', 'mortaPressionar'), z('Ao soltar', 'mortaSoltar')) : nota('O teclado não informou o curso geral.')),
          cartao('Zona morta da tecla', ...pede(tem ? 'As teclas selecionadas usam o curso geral, então vale a zona morta geral.' : 'Selecione teclas com curso próprio ou Rapid Trigger.', !!alvo.length, h('div', { class: 'row-center' }, barra('Ao pressionar', 'mortaPressionar', null, alvo), barra('Ao soltar', 'mortaSoltar', null, alvo)))),
          cartao('Taxa de polling', polling(), nota('Trocar reinicia o teclado. Ele volta sozinho em alguns segundos.')),
        ];
      }
      const r = regua(); let atual = null;
      const medir = () => {
        r.mostrar(0, false);
        comecarVivo((l) => {
          for (const [p, x, on] of l) { if (x > 0.05 && !(agora.get(p.tecla)?.[0] > 0.05)) atual = p.tecla; agora.set(p.tecla, [x, on]); }
          const a = agora.get(atual); r.mostrar(a?.[0] ?? 0, !!a?.[1]); kb.refresh();
        }, () => { if (vivo?.on) { medindo = false; agora.clear(); kb.refresh(); painel(); } }); // parou sozinho: o teclado não respondeu
      };
      conteudo.append(h('div', { class: 'v1-perf' }, h('div', { class: 'v3-cartoes' }, cartoes),
        h('div', { class: 'card v3-coluna v1-travel' }, toggle({ label: 'Travel Test', value: medindo, onChange: async (v) => { if (!v) return desligarMedida().then(() => r.mostrar(0, false)); await pararVivo(); medindo = true; medir(); } }), r.el)));
      if (medindo && !vivo) medir();
    }
    const polling = () => (d.polling ? h('select', { onChange: (e) => { const i = +e.target.value; if (!confirm('Trocar a taxa de polling reinicia o teclado. Ele volta sozinho em alguns segundos. Continuar?')) return painel(); mudar(`polling ${POLLING[i]}`, async () => { await t.trocarPolling(i); await t.voltar(hid); }, { reler: true }); } }, POLLING.map((n, i) => h('option', { value: i, selected: n === d.polling }, n))) : h('b', {}, '—'));
    // o teclado calibra as teclas apertadas até o fundo entre iniciar e encerrar; ele não diz quais já terminaram, então a tela mostra o que foi apertado
    function painelCalibracao() {
      const g = graficoCurso(), n = h('b', {}, '0');
      const bt = h('button', { class: 'cal-btn' + (calibrando() ? ' danger' : ''), onClick: async () => {
        if (vivo) { bt.disabled = true; await pararVivo(); log(`v1 calibração encerrada: ${fundo.size} tecla(s) apertada(s).`); fundo.clear(); kb.refresh(); return painel(); }
        try { await t.iniciarCalibracao(); } catch (e) { return log(`✗ v1 calibração: ${e?.message || e}`); }
        comecarVivo((l) => {
          for (const [p, x] of l) if (x > 1 && x > (fundo.get(p.tecla) ?? 0)) fundo.set(p.tecla, x);
          g.ponto(Math.max(0, ...l.map((x) => x[1]))); n.textContent = fundo.size; kb.refresh();
        }, () => t.encerrarCalibracao(), true);
        bt.textContent = 'Parar calibração'; bt.classList.add('danger'); kb.refresh();
      } }, 'Iniciar calibração');
      conteudo.append(h('div', { class: 'live-box' }, h('h3', {}, 'Calibração do teclado'), bt, h('p', { class: 'small' }, 'Inicie sem nenhuma tecla apertada. Depois aperte cada tecla até o fundo, segure por 1 ou 2 segundos, solte, e pare a calibração no fim.'), h('p', { class: 'muted small' }, 'Teclas apertadas: ', n), g.el));
    }

    // ---- iluminação ----
    function painelLuz() {
      if (!d.luz) return conteudo.append(h('p', { class: 'muted center' }, 'O teclado não informou a luz.'));
      const L = d.luz, porTecla = L.modo === POR_TECLA, dinamica = L.modo > 0 && L.modo < POR_TECLA, qual = !L.ligada ? 0 : porTecla ? 3 : dinamica ? 2 : 1;
      if (dinamica) dinamico = L.modo;
      const luz = (o) => mudar(`luz ${JSON.stringify(o)}`, async () => { d.luz = await t.mudarLuz(o); if (sel.length) kb.select(() => false); redesenhar(); });
      const pintar = (l) => mudar(`pintar ${l.join(' ')} ${pincel}`, async () => { for (const [k, v] of await t.pintar(l, hexToRgb(pincel))) d.cores[k] = v; kb.refresh(); painel(); });
      const i = qual === 1 ? L.fixa : corSel ?? L.fixa, n = L.cores[i] ? i : 0;
      const amostras = h('div', { class: 'v1-amostras' }, L.cores.map((c, k) => h('button', { class: 'v3-amostra' + (k === n ? ' on' : ''), 'data-cor': k, title: `Cor ${k + 1}`, 'aria-label': `Cor ${k + 1}`, style: { background: rgbToHex(c) }, onClick: () => { corSel = k; if (qual === 1 && k !== L.fixa) return luz({ fixa: k }); painel(); } })));
      conteudo.append(h('div', { class: 'v3-luz' },
        porTecla ? cartao('Cor da tecla', rodaV3({ valor: pincel, aoMover: (v) => { pincel = v; } }), h('div', { class: 'row tight' }, h('button', { disabled: !sel.length, onClick: () => pintar([...sel]) }, 'Pintar as teclas selecionadas'), h('button', { class: 'ghost', onClick: () => pintar([...new Set(todas)]) }, 'Pintar todas')), sel.length ? null : nota('Selecione teclas no teclado acima e escolha a cor.'))
          : cartao('Cores', amostras, rodaV3({ valor: rgbToHex(L.cores[n]), ao: (v) => luz({ cores: L.cores.map((x, k) => (k === n ? hexToRgb(v) : x)) }) }), nota('O teclado guarda sete cores. Em Cor fixa, vale a marcada.')),
        cartao('Modo', h('div', { class: 'row tight' }, opcoes(['Desligada', 'Cor fixa', 'Dinâmica', 'Cor por tecla'], qual, (k) => luz(k ? { ligada: true, modo: [0, 0, dinamico, POR_TECLA][k] } : { ligada: false }))),
          qual === 2 ? h('div', { class: 'keygrid' }, Array.from({ length: 20 }, (_, k) => h('button', { class: 'keybtn' + (L.modo === k + 1 ? ' on' : ''), 'data-modo': k + 1, onClick: () => luz({ modo: k + 1 }) }, `L${k + 1}`))) : null,
          qual === 2 && L.dinamica != null ? h('div', { class: 'v1-cor-efeito' }, h('span', {}, 'Cor do efeito'), h('div', { class: 'v1-amostras' }, h('button', { class: 'ghost' + (L.dinamica ? '' : ' on'), 'data-dinamica': 0, onClick: () => luz({ dinamica: 0 }) }, 'Do próprio efeito'),
            L.cores.map((c, k) => h('button', { class: 'v3-amostra' + (L.dinamica === k + 1 ? ' on' : ''), 'data-dinamica': k + 1, title: `Cor ${k + 1}`, 'aria-label': `Cor ${k + 1}`, style: { background: rgbToHex(c) }, onClick: () => { corSel = k; luz({ dinamica: k + 1 }); } })))) : null),
        // na 1.1.1 do WIN 60 HE MAX o brilho vai de 0 a 4 e a velocidade de 0 a 5; o manual do SDK cita brilho 80, então outro modelo pode usar 0 a 100
        cartao('Ajustes', slider({ label: 'Brilho', max: L.brilho <= 4 ? 4 : 100, value: L.brilho, onChange: (v) => luz({ brilho: v }) }), slider({ label: 'Velocidade', max: Math.max(5, L.velocidade), value: L.velocidade, onChange: (v) => luz({ velocidade: v }) }),
          toggle({ label: 'Inverter o sentido do efeito', value: L.sentido, onChange: (v) => luz({ sentido: v }) }),
          h('label', { class: 'v3-dado' }, h('span', {}, 'Apagar a luz sem uso'), h('select', { onChange: (e) => { lembrar(chaveRepouso(d.perfil), +e.target.value); luz({ repouso: +e.target.value }); } }, [...new Set([...REPOUSOS, L.repouso])].map((n) => h('option', { value: n, selected: n === L.repouso }, n ? `${n} min` : 'Nunca')))),
          d.quantoDeCor ? h('div', { class: 'v1-quanto' }, h('span', {}, 'Quanto sai de cada cor'), ['Vermelho', 'Verde', 'Azul'].map((nomeCor, k) => slider({ label: nomeCor, max: 100, value: d.quantoDeCor[k], unit: '%', onChange: (v) => mudar(`${nomeCor} ${v}%`, async () => { d.quantoDeCor = await t.quantoDeCor(d.quantoDeCor.map((x, i) => (i === k ? v : x))); painel(); }) }))) : null)));
    }

    // ---- perfis e configurações ----
    const trocarPara = (i) => i !== d.perfil && mudar(`perfil ${i + 1}`, () => t.trocarPerfil(i), { reler: true });
    function painelPerfis() {
      const renomear = (i) => { const n = prompt('Novo nome do perfil:', nomePerfil(i)); if (n === null) return; nomes[i] = n.trim().slice(0, 20); lembrar(`v1-nomes-${t.info.placa}`, nomes); if (!d.nomes) return desenhar(); mudar(`nome do perfil ${i + 1}`, async () => { d.nomes[i] = await t.nomePerfil(i, nomes[i]); desenhar(); }); };
      const importar = async () => { const a = await importarV1(t, d); if (a) mudar('importar perfil', () => a.aplicar((s) => log('v1 importar:', s)), { reler: true }); };
      // o teclado só entrega o perfil em uso: ativa um por vez e volta ao de antes
      const usar = async (i) => { if (await t.perfil() !== i) await t.trocarPerfil(i); };
      const ler = async (i, passo) => {
        passo('Ativando o perfil'); await usar(i); const x = await lerTudo(t, passo);
        if (x.incompleto || x.perfil !== i) throw new Error('a leitura do perfil veio incompleta');
        return x;
      };
      const importarTudo = async () => {
        const nomesT = [0, 1, 2, 3].map(nomePerfil), l = await abrirTodos({ nomes: nomesT, conferir: (j) => conferirV1(j, t, d) });
        if (!l || ocupado) return;
        const p = progress('Importando todos os perfis'), meu = d.perfil;
        return mudar('importar todos os perfis', () => importarTodos({ lista: l, nomes: nomesT,
          cada: async (i, j) => { const passo = (s) => { log('v1 importar:', s); p.step(`${nomesT[i]} (${l.findIndex((x) => x.i === i) + 1}/${l.length}): ${s.replace('…', '')}`); }; await aplicarV1(t, await ler(i, passo), j, passo); },
          voltar: () => { p.step('Voltando ao seu perfil'); return usar(meu); } }), { reler: true }).finally(p.close);
      };
      const todos = () => {
        const p = progress('Exportando todos os perfis'), meu = d.perfil;
        return mudar('exportar todos os perfis', () => exportarTodos({ teclado: titulo, nomes: [0, 1, 2, 3].map(nomePerfil),
          cada: async (i) => {
            const passo = (s) => p.step(`${nomePerfil(i)} (${i + 1}/4): ${s.replace('…', '')}`);
            const x = await ler(i, passo);
            adotar(t, x); // como ao abrir o perfil na tela: os macros das teclas entram na lista
            await exportarV1(t, x);
          },
          voltar: () => { p.step('Voltando ao seu perfil'); return usar(meu); } }), { reler: true, texto: FALHA_TODOS }).finally(p.close);
      };
      conteudo.append(h('div', { class: 'v3-perfis' }, h('div', { class: 'picker-head' }, h('span', { class: 'muted' }, 'Personalize ou escolha um perfil'), h('div', { class: 'row' }, h('button', { disabled: d.perfil == null, title: NOTA_TODOS, onClick: importarTudo }, 'Importar todos'), h('button', { disabled: d.perfil == null, title: NOTA_TODOS, onClick: todos }, 'Exportar todos'))),
        h('div', { class: 'cards' }, [0, 1, 2, 3].map((i) => h('div', { class: 'card cfg-item' + (i === d.perfil ? ' on' : ''), 'data-perfil': i, onClick: (e) => { if (!e.target.closest('button')) trocarPara(i); } },
          h('div', {}, h('div', { class: 'cfg-name' }, icon('Keyboard', 16), nomePerfil(i)), h('button', { class: 'small-btn', title: d.nomes ? 'O nome fica guardado no teclado' : 'O nome fica guardado neste navegador', onClick: () => renomear(i) }, 'Renomear')),
          h('div', { class: 'row' }, i === d.perfil ? [h('span', { class: 'pill' }, 'Atual'), h('button', { class: 'ghost', onClick: importar }, 'Importar'), h('button', { onClick: () => exportarV1(t, d) }, 'Exportar')] : h('button', { class: 'ghost', onClick: () => trocarPara(i) }, 'Usar'))))),
        nota('Importar e Exportar valem para o perfil atual. Para outro perfil, clique em Usar antes.'), nota(NOTA_TODOS)));
    }
    function painelConfig() {
      const linha = (n, v) => h('p', { class: 'v3-dado' }, h('span', { class: 'muted' }, n), h('b', {}, v ?? '—'));
      conteudo.append(h('div', { class: 'v3-cartoes' },
        cartao('Sobre o teclado', linha('Nome', titulo), linha('Firmware', t.info.versao), linha('Protocolo', d.protocolo), linha('Curso geral', d.cursoGeral && `${d.cursoGeral.curso} mm`)),
        cartao('Configurações', toggle({ label: 'Ajustar o tamanho do app à janela', value: ajustaJanela(), onChange: (v) => { mudarAjuste(v); dispatchEvent(new Event('resize')); } }), h('div', { class: 'v3-dado' }, h('span', { class: 'muted' }, 'Taxa de polling'), polling()), notaChaveV1(t)),
        cartao('Ajuda', nota('Suporte em teste: ainda não confirmado num teclado de verdade desta família. Se algo sair errado, use Restaurar padrão de fábrica, copie o log e envie.'), h('div', { class: 'row tight' }, h('button', { class: 'ghost', onClick: copiarLog }, 'Copiar log')),
          h('h3', {}, 'Restaurar'), nota('Apaga todas as suas mudanças no teclado: teclas, luz, curso e macros, em todos os perfis.'), h('div', { class: 'row tight' }, restaurar)),
        mostraFirmwareV1(t) && painelFirmwareV1(t, { antes: pararVivo })));
    }

    let fechar;
    const perfis = h('div', { class: 'popover', hidden: true }, [0, 1, 2, 3].map((i) => h('div', { class: 'pop-item' + (i === d.perfil ? ' on' : ''), 'data-perfil': i, onClick: () => { perfis.hidden = true; trocarPara(i); } }, h('span', {}, nomePerfil(i)), h('span', { class: 'radio' }, i === d.perfil ? icon('Check', 14) : null))));
    const btPerfil = h('button', { class: 'config-btn', onMouseenter: () => { perfis.hidden = false; }, onClick: () => ir('perfis') }, icon('Keyboard', 20), h('span', {}, 'Perfis', h('small', { title: nomePerfil(d.perfil ?? 0) }, d.perfil == null ? '—' : nomePerfil(d.perfil))), icon('ChevronRight'));
    topoKb.append(esquerda, h('div', { class: 'v1-meio' }, kb.el, camadas), direita);
    casca.montar(h('div', { class: 'v1 v3 v3-casca v1-casca' },
      casca.cabecalho({ nome: titulo, serie: t.info.serie, testado: false, sair: desconectar, chave: botaoChaveV1(t, async () => { await desligarMedida(); luzTecla = false; lista = Math.max(0, lista); await carregar(); }) }),
      h('div', { class: 'body' }, casca.lateral(h('div', { class: 'config-wrap', onMouseenter: () => clearTimeout(fechar), onMouseleave: () => { fechar = setTimeout(() => { perfis.hidden = true; }, 700); } }, btPerfil, perfis), h('nav', { class: 'menu' }, itens)),
        h('main', { class: 'page' }, d.incompleto && h('p', { class: 'warn small' }, 'O teclado não respondeu a uma parte das perguntas, então alguns valores podem faltar, também no arquivo exportado. Copie o log e envie para vermos.'), topoKb, h('div', { class: 'v3-embaixo' }, abas, embaixo)))));
    menu(); painel();
    if (leLeds) verLeds();
    vigiarPerfil();
  }
  await carregar();
}
