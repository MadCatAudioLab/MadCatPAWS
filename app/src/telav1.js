// Tela dos teclados da família antiga (v1): teclas, acionamento, luz, perfil e sistema. Fora: teclas avançadas, macros, calibração, arquivo e firmware.
import { h, log, stepper, slider, toggle } from './ui.js';
import { fullKeyboard } from './keypicker.js';
import { store, COLS, ROWS } from './store.js';
import { createKeyboard, keyName } from './keyboard.js';
import { CAMPO, MODO } from './v1.js';

// a v1 informa linha e coluna, mas não a largura: desenho pelo padrão ANSI, a partir do código da tecla (número = código em RATIO)
const LARGURA = { 42: 5, 43: 3, 49: 3, 57: 4, 40: 6, 225: 6, 229: 8, 44: 9, 224: 2, 226: 2, 227: 2, 228: 2, 230: 2, 231: 2, 101: 2, 1: 2 };
const UNIDADES = { 1: 1, 2: 1.25, 3: 1.5, 4: 1.75, 5: 2, 6: 2.25, 8: 2.75, 9: 6.25 };
const NOMES = { 1: '△', 61441: 'Fn1', 61442: 'Fn2', 61443: 'Fn3', 61697: 'Win', 61698: 'Mac', 61704: 'Perfil 1', 61705: 'Perfil 2', 61706: 'Perfil 3', 61708: 'Perfil 4', 62217: 'Trava Win', 62224: 'Luz modo+', 62225: 'Luz sentido', 62255: 'Luz modo-', 62226: 'Luz +', 62227: 'Luz -', 61696: 'Restaurar', 61699: 'Calibrar', 4483: 'Player', 4490: 'E-mail', 4498: 'Calculadora', 4500: 'Arquivos', 4641: 'Buscar', 4643: 'Navegador', 62228: 'Luz veloc.+', 62229: 'Luz veloc.-', 62231: 'Luz', 4277: 'Próxima', 4278: 'Anterior', 4279: 'Stop', 4301: 'Play', 4322: 'Mudo', 4329: 'Vol+', 4330: 'Vol-' };
// só códigos da documentação da v1; os de mídia, luz e sistema também estão no mapa de fábrica do WIN 60 HE MAX. "Restaurar" fica de fora de propósito
const LISTAS = [['Básico'], ['Fn e perfis', [0, 1, 61441, 61442, 61443, 61704, 61705, 61706, 61708, 61697, 61698, 62217]], ['Mídia', [4301, 4277, 4278, 4279, 4322, 4329, 4330, 4483, 4490, 4498, 4500, 4641, 4643]], ['Iluminação', [62231, 62224, 62255, 62225, 62226, 62227, 62228, 62229]]];
const AVANCADAS = { 1: 'DKS', 2: 'MPT', 3: 'MT', 4: 'TGL', 5: 'END', 6: 'Macro', 8: 'SOCD', 9: 'RS' };
const nome = (c) => (c == null ? '?' : NOMES[c] ?? (c === 0 ? '' : c < 256 ? keyName(c) : `0x${c.toString(16)}`));

function formato(posicoes) {
  const estilos = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({ row: 0, col: 0, ratio: 0 })));
  const x = {};
  for (const p of [...posicoes].sort((a, b) => a.linha - b.linha || a.coluna - b.coluna)) {
    const ratio = LARGURA[p.tecla] ?? 1;
    if (!estilos[p.linha]) continue;
    estilos[p.linha][p.coluna] = { row: p.linha, col: x[p.linha] ?? 0, ratio };
    x[p.linha] = (x[p.linha] ?? 0) + UNIDADES[ratio];
  }
  return estilos;
}

export async function lerTudo(t, passo = () => {}) {
  const le = async (rotulo, f) => { try { const v = await f(); log(`v1 ${rotulo}:`, v?.cru ? { ...v, cru: undefined } : v); return v; } catch (e) { log(`✗ v1 ${rotulo}: ${e?.message || e}`); return null; } };
  const d = { info: t.info };
  for (const q of ['nome', 'protocolo', 'perfil', 'sistema', 'polling', 'precisao', 'cursoGeral', 'luz']) d[q] = await le(q, () => t[q]());
  passo('Lendo as teclas…');
  d.posicoes = (await le('posicoes', () => t.posicoes())) ?? [];
  const teclas = [...new Set(d.posicoes.map((p) => p.tecla))];
  const campo = (rotulo, n) => le(rotulo, async () => Object.fromEntries(await t.campo(teclas, n)));
  d.camadas = [];
  for (let c = 0; c < 4; c++) d.camadas.push((await campo(`camada ${c}`, c)) ?? {});
  passo('Lendo o acionamento…');
  for (const [k, n] of Object.entries(CAMPO)) d[k] = (await campo(k, n)) ?? {};
  log('v1 pacotes:', t.trafego.map((par) => par.map((b) => [...b.slice(0, 4 + b[1])].map((n) => n.toString(16).padStart(2, '0')).join('')).join('>')).join(' '));
  return d;
}

const mm = (v) => (v == null || v === 65535 ? '?' : `${v / 1000}`);
export async function mostrarV1(app, t, { nomeUsb, topo, rodape, sair }) {
  let camada = 0, aba = 'teclas', lista = 0, sel = [], ocupado = false, d;
  const aviso = h('p', { class: 'muted' }, 'Lendo o teclado…');

  async function carregar() {
    sel = [];
    app.replaceChildren(h('div', { class: 'connect' }, topo(), aviso, rodape()));
    d = await lerTudo(t, (s) => { aviso.textContent = s; });
    desenhar();
  }
  // uma gravação por vez; falhou, relê tudo para a tela mostrar o que ficou no teclado
  async function mudar(rotulo, f, { reler = false } = {}) {
    if (ocupado) return;
    ocupado = true; app.firstChild.inert = true;
    let falhou = false;
    try { log(`v1 → ${rotulo}`); await f(); log(`v1 ← ${rotulo}: ok`); } catch (e) { falhou = true; log(`✗ v1 ${rotulo}: ${e?.message || e}`); }
    ocupado = false; if (app.firstChild) app.firstChild.inert = false;
    if (falhou) alert('O teclado não confirmou a mudança. Copie o log e envie para vermos.');
    if (falhou || reler) await carregar();
  }

  function desenhar() {
    const modoDe = (c) => (d.modo[c] ?? 0) >> 4 & 15, avancada = (c) => AVANCADAS[(d.modo[c] ?? 0) & 15];
    const de = new Map(d.posicoes.map((p) => [`${p.linha}-${p.coluna}`, p.tecla])), tecla = (k) => de.get(`${k.row}-${k.col}`);
    const curso = (c) => (modoDe(c) === MODO.geral && d.cursoGeral ? d.cursoGeral.curso * 1000 : d.curso[c]);
    const conteudo = h('div', { class: 'content' });
    const opcoes = (itens, atual, f) => itens.map((n, i) => h('button', { class: 'ghost' + (i === atual ? ' on' : ''), onClick: () => i !== atual && f(i) }, n));
    let kb = null;
    if (d.posicoes.length) {
      store.styles = formato(d.posicoes);
      kb = createKeyboard({
        selectable: true,
        label: (k) => nome(d.camadas[camada][tecla(k)]),
        badge: (k) => (camada ? '' : avancada(tecla(k)) ?? ''),
        cantos: (k) => { const c = tecla(k); return camada || aba !== 'curso' ? null : modoDe(c) === MODO.rt ? [mm(d.curso[c]), mm(d.pressionar[c]), mm(d.soltar[c])] : [mm(curso(c))]; },
        onSelect: (l) => {
          if (aba === 'luz' && l.length) return kb.select(() => false);
          const nova = l.find((k) => !sel.includes(tecla(k))); // em Teclas, uma por vez: a troca não pode ir para duas sem querer
          if (aba === 'teclas' && l.length > 1) { sel = []; return kb.select((k) => k === (nova ?? l[0])); }
          sel = l.map(tecla); painel();
        },
      });
    }
    const bts = ['Camada principal', 'Camada Fn1', 'Camada Fn2', 'Camada Fn3'].map((n, i) => h('button', { class: 'ghost' + (i === camada ? ' on' : ''), onClick: () => { camada = i; bts.forEach((b, j) => b.classList.toggle('on', i === j)); kb?.refresh(); } }, n));
    const abas = [['teclas', 'Teclas'], ['curso', 'Performance'], ['luz', 'Iluminação']].map(([id, n]) => h('button', { class: 'ghost' + (id === aba ? ' on' : ''), onClick: () => { aba = id; kb?.select(() => false); abas.forEach((b) => b.classList.toggle('on', b.dataset.id === id)); kb?.refresh(); painel(); }, 'data-id': id }, n));

    const atribuir = (code) => {
      if (!sel.length) return log('Selecione primeiro uma tecla no teclado de cima.');
      const c = camada, alvo = [...sel];
      return mudar(`camada ${c}, teclas ${alvo.join(' ')} = ${code}`, async () => { for (const x of alvo) d.camadas[c][x] = await t.gravar(x, c, code); kb.refresh(); });
    };
    // valores em mm; o modo muda só os 4 bits dele, a função avançada da tecla fica
    const ajustar = (modo, campos = {}) => {
      const alvo = [...sel];
      return mudar(`acionamento de ${alvo.join(' ')}: modo ${modo} ${JSON.stringify(campos)}`, async () => {
        for (const c of alvo) {
          for (const [k, v] of Object.entries(campos)) d[k][c] = await t.gravar(c, CAMPO[k], Math.round(v * 1000));
          const m = modo << 4 | (d.modo[c] & 15);
          if (d.modo[c] !== m) d.modo[c] = await t.gravar(c, CAMPO.modo, m);
        }
        kb.refresh(); painel();
      });
    };
    function painel() {
      conteudo.replaceChildren();
      if (aba === 'luz') return painelLuz();
      if (!sel.length) return conteudo.append(h('p', { class: 'muted center' }, 'Selecione teclas no teclado acima (clique ou arraste).'));
      if (aba === 'teclas') {
        const L = LISTAS[lista][1];
        return conteudo.append(h('div', { class: 'row tight v1-listas' }, opcoes(LISTAS.map(([n]) => n), lista, (i) => { lista = i; painel(); })),
          L ? h('div', { class: 'keygrid' }, L.map((c) => h('button', { class: 'keybtn', 'data-code': c, onClick: () => atribuir(c) }, nome(c) || 'Nenhuma'))) : fullKeyboard(atribuir, 42));
      }
      const c = sel.at(-1), rt = modoDe(c) === MODO.rt, { passo = 0.01, min = 0.1, max = 3.5 } = d.precisao ?? {};
      const barra = (label, k, modo) => stepper({ label, min: k.startsWith('morta') ? 0 : k === 'curso' ? min : passo, max: k.startsWith('morta') ? 1 : max, step: passo, value: (k === 'curso' ? curso(c) : d[k][c] ?? 0) / 1000, unit: 'mm', vertical: true, onChange: (v) => ajustar(modo, { [k]: v }) });
      if (camada) conteudo.append(h('p', { class: 'muted center' }, 'O acionamento vale para a tecla em todas as camadas.'));
      conteudo.append(
        h('div', { class: 'row v1-listas' }, opcoes(['Curso geral', 'Curso próprio', 'Rapid Trigger (RT)'], modoDe(c), (m) => ajustar(m))),
        modoDe(c) === MODO.geral ? h('p', { class: 'muted center' }, `Estas teclas seguem o curso geral do teclado${d.cursoGeral ? ` (${d.cursoGeral.curso} mm)` : ''}. Escolha Curso próprio ou Rapid Trigger para ajustar.`)
          : h('div', { class: 'row-center' }, barra(rt ? 'Primeiro acionamento' : 'Curso de acionamento', 'curso', modoDe(c)),
            ...(rt ? [barra('Sensibilidade ao pressionar', 'pressionar', MODO.rt), barra('Sensibilidade ao soltar', 'soltar', MODO.rt)] : []),
            barra('Zona morta ao pressionar', 'mortaPressionar', modoDe(c)), barra('Zona morta ao soltar', 'mortaSoltar', modoDe(c))));
    }
    function painelLuz() {
      if (!d.luz) return conteudo.append(h('p', { class: 'muted center' }, 'O teclado não informou a luz.'));
      const luz = (o) => mudar(`luz ${JSON.stringify(o)}`, async () => { d.luz = await t.mudarLuz(o); painel(); });
      const modos = Array.from({ length: 20 }, (_, i) => i + 1);
      conteudo.append(h('div', { class: 'v1-luz' }, toggle({ label: 'Luz ligada', value: d.luz.ligada, onChange: (v) => luz({ ligada: v }) }),
        slider({ label: 'Brilho', max: Math.max(100, d.luz.brilho), value: d.luz.brilho, onChange: (v) => luz({ brilho: v }) }),
        slider({ label: 'Velocidade', max: Math.max(5, d.luz.velocidade), value: d.luz.velocidade, onChange: (v) => luz({ velocidade: v }) }),
        h('div', { class: 'keygrid' }, modos.map((m) => h('button', { class: 'keybtn' + (d.luz.modo === m ? ' on' : ''), onClick: () => luz({ modo: m }) }, `L${m}`)))));
    }

    const dado = (n, v) => h('div', {}, h('span', { class: 'muted small' }, n), h('b', {}, v ?? '—'));
    app.replaceChildren(h('div', { class: 'connect v1' }, topo(), h('h2', { class: 'v1-nome' }, d.nome || nomeUsb),
      t.info.gravando ? h('p', { class: 'warn' }, 'Este teclado está no modo de gravação de firmware. Use o atualizador do fabricante.')
        : h('p', { class: 'warn' }, 'Suporte em teste: ainda não confirmado num teclado de verdade desta família. Se algo sair errado, use Restaurar padrão de fábrica, copie o log e envie.'),
      h('div', { class: 'v1-dados' }, dado('Firmware', t.info.versao), dado('Taxa de polling', d.polling), dado('Curso geral', d.cursoGeral && `${d.cursoGeral.curso} mm`),
        h('div', {}, h('span', { class: 'muted small' }, 'Perfil'), h('div', { class: 'row tight' }, opcoes(['1', '2', '3', '4'], d.perfil, (i) => mudar(`perfil ${i + 1}`, () => t.trocarPerfil(i), { reler: true })))),
        d.sistema && h('div', {}, h('span', { class: 'muted small' }, 'Sistema'), h('div', { class: 'row tight' }, opcoes(['WIN', 'MAC'], d.sistema === 'Mac' ? 1 : 0, (i) => mudar(`sistema ${i ? 'Mac' : 'Windows'}`, () => t.trocarSistema(!!i), { reler: true }))))),
      ...(kb ? [h('div', { class: 'row' }, bts), kb.el, h('p', { class: 'muted small' }, 'O tamanho das teclas no desenho é aproximado: este teclado não informa a largura delas.'),
        !t.info.gravando && h('div', { class: 'panel v1-painel' }, h('div', { class: 'row' }, abas), conteudo)] : [h('p', { class: 'warn' }, 'O teclado não informou as teclas. Copie o log e envie para vermos.')]),
      h('div', { class: 'row' }, h('button', { onClick: () => navigator.clipboard?.writeText(document.getElementById('log').textContent) }, 'Copiar log'),
        !t.info.gravando && h('button', { class: 'ghost', onClick: () => confirm('Restaurar TUDO para o padrão de fábrica (layout, luz, performance, macros)?') && mudar('padrão de fábrica', async () => { await t.padraoFabrica(); await new Promise((ok) => setTimeout(ok, 500)); }, { reler: true }) }, 'Restaurar padrão de fábrica'),
        h('button', { class: 'ghost', onClick: sair }, 'Desconectar')), rodape()));
    painel();
  }
  await carregar();
}
