// Tela dos teclados do qmk.top (terceira família). Só mostra: modelo, perfil, luz e teclas. Nada é gravado; ver v3.js.
import { h, log, rgbToHex } from './ui.js';
import { store, COLS, ROWS } from './store.js';
import { createKeyboard, keyName } from './keyboard.js';
import { hexa } from './v3.js';

const LARGURA = { 42: 5, 43: 3, 49: 3, 57: 4, 40: 6, 225: 6, 229: 8, 44: 9, 224: 2, 226: 2, 227: 2 }; // número = código em RATIO (store.js)
const UNIDADES = { 1: 1, 2: 1.25, 3: 1.5, 4: 1.75, 5: 2, 6: 2.25, 8: 2.75, 9: 6.25 };
const MIDIA = { 0xb5: 'Próxima', 0xb6: 'Anterior', 0xb7: 'Stop', 0xcd: 'Play', 0xe2: 'Mudo', 0xe9: 'Vol+', 0xea: 'Vol-', 0x183: 'Player', 0x18a: 'E-mail', 0x192: 'Calculadora', 0x194: 'Arquivos', 0x221: 'Buscar', 0x223: 'Navegador', 0x6f: 'Brilho +', 0x70: 'Brilho -' };
const LUZES = ['Apagada', 'Cor fixa', 'Respiração', 'Espectro', 'Onda', 'Ondulação', 'Estrelas', 'Fluxo', 'Sombra da tecla', 'Camadas', 'Senoide', 'Mola', 'Neon', 'Desenho', 'Radiante', 'Giro', 'Grade de cores', 'Neve', 'Meteoro', 'Neve silenciosa'];

const vazio = (s) => !s || s.every((x) => !x);
export function nomeV3(s) {
  if (vazio(s)) return '';
  const [tipo, x, y, z] = s;
  if (tipo === 0 && !x && !z) return keyName(y);
  if (tipo === 3) return MIDIA[y | (z << 8)] ?? `0x${(y | (z << 8)).toString(16)}`;
  if (tipo === 9) return `Macro ${y + 1}`;
  if (tipo === 10 && x === 1) return 'Fn';
  if (tipo === 1) return 'Mouse';
  return hexa(s); // função que ainda não sabemos o nome: mostra os bytes
}

// Lugar no desenho: na maioria dos modelos, lugar = coluna × 6 + linha. Isso é da placa, não do protocolo: só vale se as letras caírem em fileiras
export function emFileiras(mapa) {
  const lugar = new Map(); mapa.forEach((s, i) => { if (s[0] === 0 && !s[1] && !s[3] && s[2] && !lugar.has(s[2])) lugar.set(s[2], i); });
  let boas = 0, todas = 0;
  for (const f of [[30, 31, 32, 33, 34, 35], [20, 26, 8, 21, 23, 28], [4, 22, 7, 9, 10, 11], [29, 27, 6, 25, 5, 17]]) for (let i = 1; i < f.length; i++) {
    const a = lugar.get(f[i - 1]), b = lugar.get(f[i]);
    if (a == null || b == null) continue;
    todas++; if (b - a === 6) boas++;
  }
  return todas >= 6 && boas / todas > 0.7;
}
function formato(base, fn) {
  const fileiras = emFileiras(base), estilos = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({ row: 0, col: 0, ratio: 0 })));
  const usados = base.map((s, i) => i).filter((i) => i < ROWS * COLS && (!vazio(base[i]) || !vazio(fn?.[i])));
  const x = {};
  usados.forEach((i, n) => {
    const l = i % ROWS, c = Math.floor(i / ROWS), ratio = fileiras && base[i][0] === 0 ? LARGURA[base[i][2]] ?? 1 : 1;
    estilos[l][c] = fileiras ? { row: l, col: x[l] ?? 0, ratio } : { row: Math.floor(n / 16), col: n % 16, ratio: 1 };
    x[l] = (x[l] ?? 0) + UNIDADES[ratio];
  });
  return { estilos, fileiras, tem: usados.length > 0 };
}

export async function lerTudoV3(t) {
  const le = async (rotulo, f) => { try { const v = await f(); if (rotulo !== 'teclas' && rotulo !== 'teclas da Fn') log(`v3 ${rotulo}:`, v); return v; } catch (e) { log(`✗ v3 ${rotulo}: ${e?.message || e}`); return null; } };
  const d = {};
  if (t.sub) {
    d.perfil = await le('perfil', () => t.perfil());
    d.luz = await le('luz', () => t.luz());
    const p = d.perfil != null && d.perfil < 8 ? d.perfil : null;
    if (p != null) { d.base = await le('teclas', () => t.mapa(p)); d.fn = await le('teclas da Fn', () => t.mapa(p, true)); }
  }
  log('v3 pacotes:', t.trafego.filter(([p]) => p[0] !== 0x8f).map(([p, r]) => `${hexa(p)}>${r ? hexa(r) : '-'}`).join(' '));
  t.trafego = [];
  return d;
}

export async function mostrarV3(app, t, { nomeUsb, topo, rodape, sair }) {
  let modelo = null;
  try { modelo = (await import('./v3nomes.json')).default[t.info.id]; } catch (e) { log(`✗ v3 lista de modelos: ${e?.message || e}`); }
  const [nome, marca] = (modelo ?? '').split('|');
  log('v3 modelo:', t.info.id, modelo ?? 'fora da lista');

  async function carregar() {
    app.replaceChildren(h('div', { class: 'connect' }, topo(), h('p', { class: 'muted' }, 'Lendo o teclado…'), rodape()));
    desenhar(await lerTudoV3(t));
  }
  function desenhar(d) {
    const dado = (n, v) => h('div', {}, h('span', { class: 'muted small' }, n), h('b', {}, v ?? '—'));
    let camada = 'base', teclado = null, nota = null;
    if (d.base) {
      const f = formato(d.base, d.fn);
      if (f.tem) {
        store.styles = f.estilos;
        const kb = createKeyboard({ label: (k) => nomeV3(d[camada]?.[k.col * ROWS + k.row]) });
        const bts = [['base', 'Camada principal'], ['fn', 'Camada Fn']].map(([id, n]) => h('button', { class: 'ghost' + (id === camada ? ' on' : ''), disabled: !d[id], onClick: () => { camada = id; bts.forEach((b) => b.classList.toggle('on', b.dataset.id === id)); kb.refresh(); }, 'data-id': id }, n));
        teclado = [h('div', { class: 'row' }, bts), kb.el];
        nota = f.fileiras ? 'O desenho é aproximado: este teclado não informa a posição nem a largura das teclas.' : 'Ainda não temos o desenho deste modelo: as teclas aparecem na ordem em que o teclado as guarda.';
      }
    }
    const { luz } = d;
    app.replaceChildren(h('div', { class: 'connect v1 v3' }, topo(), h('h2', { class: 'v1-nome' }, nome || nomeUsb || 'Teclado', marca ? h('span', { class: 'muted' }, ` · ${marca}`) : null),
      h('p', { class: 'warn' }, 'Só leitura: o app identifica e mostra este teclado, mas ainda não muda nada nele. Copie o log e envie para liberarmos os ajustes.'),
      h('div', { class: 'v1-dados' }, dado('Modelo nº', String(t.info.id)), dado('Tipo', t.sub ?? 'Não reconhecido'), dado('Firmware', t.info.versao), dado('Perfil', d.perfil == null ? null : String(d.perfil + 1)),
        dado('Efeito da luz', luz && (LUZES[luz.modo] ?? `Efeito ${luz.modo}`)), dado('Brilho', luz && String(luz.brilho)), dado('Velocidade', luz && String(luz.velocidade)),
        luz && h('div', {}, h('span', { class: 'muted small' }, 'Cor'), h('i', { class: 'v3-cor', title: rgbToHex(luz.rgb), style: { background: rgbToHex(luz.rgb) } }))),
      modelo ? null : h('p', { class: 'muted small' }, 'Este número não está na nossa lista de teclados.'),
      ...(teclado ?? [h('p', { class: 'warn' }, t.sub ? 'O teclado não informou as teclas. Copie o log e envie para vermos.' : 'O modelo respondeu, mas não reconhecemos o tipo dele, então paramos por aqui. Copie o log e envie para vermos.')]),
      nota && h('p', { class: 'muted small' }, nota),
      h('div', { class: 'row' }, h('button', { onClick: () => navigator.clipboard?.writeText(document.getElementById('log').textContent) }, 'Copiar log'),
        t.sub && h('button', { class: 'ghost', onClick: carregar }, 'Ler de novo'), h('button', { class: 'ghost', onClick: sair }, 'Desconectar')), rodape()));
  }
  await carregar();
}
