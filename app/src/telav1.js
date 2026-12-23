// Tela dos teclados da família antiga (v1): por enquanto só mostra o que o teclado informa. Nada aqui grava.
import { h, log } from './ui.js';
import { store, COLS, ROWS } from './store.js';
import { createKeyboard, keyName } from './keyboard.js';
import { CAMPO } from './v1.js';

// a v1 informa linha e coluna, mas não a largura: desenho pelo padrão ANSI, a partir do código da tecla (número = código em RATIO)
const LARGURA = { 42: 5, 43: 3, 49: 3, 57: 4, 40: 6, 225: 6, 229: 8, 44: 9, 224: 2, 226: 2, 227: 2, 228: 2, 230: 2, 231: 2, 101: 2, 1: 2 };
const UNIDADES = { 1: 1, 2: 1.25, 3: 1.5, 4: 1.75, 5: 2, 6: 2.25, 8: 2.75, 9: 6.25 };
const NOMES = { 1: '△', 61441: 'Fn1', 61442: 'Fn2', 61443: 'Fn3', 61697: 'Win', 61698: 'Mac', 61704: 'Perfil 1', 61705: 'Perfil 2', 61706: 'Perfil 3', 61708: 'Perfil 4', 62217: 'Trava Win', 62224: 'Luz modo+', 62226: 'Luz +', 62227: 'Luz -', 62228: 'Luz veloc.+', 62229: 'Luz veloc.-', 62231: 'Luz', 4277: 'Próxima', 4278: 'Anterior', 4279: 'Stop', 4301: 'Play', 4322: 'Mudo', 4329: 'Vol+', 4330: 'Vol-' };
const nome = (c) => (c == null ? '?' : NOMES[c] ?? (c < 256 ? keyName(c) : `0x${c.toString(16)}`));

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
  const le = async (rotulo, f) => { try { const v = await f(); log(`v1 ${rotulo}:`, v); return v; } catch (e) { log(`✗ v1 ${rotulo}: ${e?.message || e}`); return null; } };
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
  const aviso = h('p', { class: 'muted' }, 'Lendo o teclado…');
  app.replaceChildren(h('div', { class: 'connect' }, topo(), aviso, rodape()));
  const d = await lerTudo(t, (s) => { aviso.textContent = s; });
  let camada = 0;
  const partes = [topo(), h('h2', { class: 'v1-nome' }, d.nome || nomeUsb),
    h('p', { class: 'warn' }, 'Teclado da família antiga: por enquanto o app só lê, não muda nada nele. Copie o log e envie para completarmos o suporte.'),
    t.info.gravando ? h('p', { class: 'warn' }, 'Este teclado está no modo de gravação de firmware. Use o atualizador do fabricante.') : null,
    h('div', { class: 'v1-dados' }, [['Firmware', t.info.versao], ['Perfil', d.perfil != null && d.perfil < 4 ? d.perfil + 1 : null], ['Sistema', d.sistema], ['Taxa de polling', d.polling], ['Curso geral', d.cursoGeral && `${d.cursoGeral.curso} mm`], ['Luz', d.luz && (d.luz.ligada ? `modo ${d.luz.modo}, brilho ${d.luz.brilho}` : 'desligada')]]
      .map(([n, v]) => h('div', {}, h('span', { class: 'muted small' }, n), h('b', {}, v ?? '—'))))];
  if (d.posicoes.length) {
    store.styles = formato(d.posicoes);
    const de = new Map(d.posicoes.map((p) => [`${p.linha}-${p.coluna}`, p.tecla])), tecla = (k) => de.get(`${k.row}-${k.col}`);
    const kb = createKeyboard({
      label: (k) => nome(d.camadas[camada][tecla(k)]),
      cantos: (k) => { const c = tecla(k), rt = (d.modo[c] >> 4 & 15) === 2; return camada ? null : rt ? [mm(d.curso[c]), mm(d.pressionar[c]), mm(d.soltar[c])] : [mm((d.modo[c] >> 4 & 15) === 0 && d.cursoGeral ? d.cursoGeral.curso * 1000 : d.curso[c])]; },
    });
    const bts = ['Camada principal', 'Camada Fn1', 'Camada Fn2', 'Camada Fn3'].map((n, i) => h('button', { class: 'ghost' + (i ? '' : ' on'), onClick: () => { camada = i; bts.forEach((b, j) => b.classList.toggle('on', i === j)); kb.refresh(); } }, n));
    partes.push(h('div', { class: 'row' }, bts), kb.el, h('p', { class: 'muted small' }, 'O tamanho das teclas no desenho é aproximado: este teclado não informa a largura delas.'));
  }
  partes.push(h('div', { class: 'row' }, h('button', { onClick: () => navigator.clipboard?.writeText(document.getElementById('log').textContent) }, 'Copiar log'), h('button', { class: 'ghost', onClick: sair }, 'Desconectar')), rodape());
  app.replaceChildren(h('div', { class: 'connect' }, partes));
  return d;
}
