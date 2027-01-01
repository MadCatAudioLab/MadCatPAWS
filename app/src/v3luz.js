// MonsGeek FUN60 com o firmware MadCatPAWS v3: luz própria por perfil, cores do teclado ao vivo no desenho e aviso ao trocar de perfil ou de conexão (D7 7 a 11 em v3.js).
// v6: [10] surgir aos poucos em 10 ms; [9] bit 1 a iluminação volta aos poucos enquanto o aviso some.
// Registro do aviso (32 bytes): [0] 0 desligado, 1 piscar, 2 aceso; [1-3] RGB; [4] vezes; [5] aceso e [6] apagado em 10 ms; [7] duração do aceso em 100 ms; [8] sumir aos poucos em 10 ms; [9] bit 0 apaga as outras teclas; [16-31] um bit por tecla.
import { h, toggle, stepper, rgbToHex, hexToRgb, log } from './ui.js';
import { rodaV3 } from './v3cor.js';
import { POR_TECLA } from './v3.js';

const LUZ = 1, AVISO = 2, VIVO = 4;
export const LUGAR_CAPS = 3; // coluna 0, fileira 3
export const temLuzPropria = (t) => !!(t.paws?.recursos2 & LUZ), temAviso = (t) => !!(t.paws?.recursos2 & AVISO), temVivo = (t) => !!(t.paws?.recursos2 & VIVO);
export const luzPropria = (t, perfil) => !!(t.paws?.luzes >> perfil & 1);
// Cor por tecla: a luz comum usa a imagem 0 do teclado e cada perfil com luz própria usa a dele (1 a 4)
export const imagemDe = (t, perfil) => (luzPropria(t, perfil) ? perfil + 1 : 0);
export const chaveCores = (t, perfil) => `v3-cores-${t.info.id}${luzPropria(t, perfil) ? `-p${perfil + 1}` : ''}`;

// Cada perfil tem a sua luz, sempre (Victor, 27/12/2026: sem chave para escolher). O firmware nasce com uma luz comum; aqui cada perfil recebe uma cópia dela, uma vez, e nada muda à vista.
// Em Cor por tecla, só o perfil em uso, para não mandar várias imagens seguidas; os outros, quando forem abertos no app
export async function separarLuzes(t, d, lembrar) {
  if (!temLuzPropria(t) || !d.luz || !(d.perfil < 4)) return;
  const porTecla = d.luz.modo === POR_TECLA, falta = [d.perfil, 0, 1, 2, 3].filter((p, i, l) => l.indexOf(p) === i && !luzPropria(t, p) && (!porTecla || p === d.perfil));
  if (!falta.length) return;
  try {
    const cores = porTecla ? lembrar(chaveCores(t, d.perfil)) ?? {} : {};
    for (const p of falta) await t.usarLuzPropria(p, true);
    if (Object.keys(cores).length) { lembrar(chaveCores(t, d.perfil), cores); await t.mandarCores(cores, imagemDe(t, d.perfil)); await t.mudarLuz(d.luz); } // a imagem nova começa vazia; sem cópia das cores no navegador, fica a imagem comum
    log('v3 luz: cada perfil com a sua', falta.map((p) => p + 1).join(' '));
  } catch (e) { log(`✗ v3 luz por perfil: ${e?.message || e}`); }
}
export function cartaoLuzV3({ t, vivo, aoVivo }) {
  const l = [];
  if (temLuzPropria(t)) l.push(h('p', { class: 'muted small' }, 'Cada perfil tem a sua luz: o que você mudar aqui fica só neste perfil.'));
  if (temVivo(t)) l.push(toggle({ label: 'Mostrar no desenho a luz do teclado', value: vivo, onChange: aoVivo }), h('p', { class: 'muted small' }, 'O desenho acompanha o que o teclado está acendendo. Em Cor por tecla, mostra as cores que você está pintando.'));
  return l;
}

// ---- cores ao vivo: pergunta enquanto a tela estiver aberta e pausa em qualquer leitura ou gravação ----
export async function olharLuz({ t, segue, pausa, mostra }) {
  let falhas = 0;
  while (segue() && falhas < 5) {
    if (pausa() || document.hidden) { await new Promise((r) => setTimeout(r, 200)); continue; }
    try { const c = await t.coresAoVivo(() => segue() && !pausa()); if (!segue()) break; if (c) { mostra(c); falhas = 0; } } catch (e) { if (++falhas === 5) log('Luz ao vivo:', e?.message || String(e)); }
    await new Promise((r) => setTimeout(r, 30));
  }
  mostra(null);
}
// o teclado manda no máximo metade do valor da cor (brilho cheio): aqui volta à escala da tela
export const corVista = ([r, g, b]) => (r + g + b ? rgbToHex({ R: Math.min(255, Math.round(r * 2)), G: Math.min(255, Math.round(g * 2)), B: Math.min(255, Math.round(b * 2)) }) : '#141414');

// ---- cor do Caps Lock: d.caps = [ligada, r, g, b], por perfil. A escolha já fica salva no teclado ----
export const corCaps = (d) => (d.caps?.[0] ? rgbToHex({ R: d.caps[1], G: d.caps[2], B: d.caps[3] }) : null);
export function painelCapsV3({ t, d, mudar, redesenhar }) {
  const por = (c) => mudar(`cor do Caps Lock ${c.join(' ')}`, async () => { await t.gravarCaps(d.perfil, c); d.caps = c; redesenhar(); }), [on, ...cor] = d.caps;
  return h('div', { class: 'v3-luz v3-lado' },
    h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Caps Lock'), toggle({ label: 'Escolher a cor do Caps Lock ligado', value: !!on, onChange: (v) => por([v ? 1 : 0, ...(cor.some(Boolean) ? cor : [255, 0, 0])]) }),
      h('p', { class: 'muted small' }, on ? 'Com o Caps Lock ligado, a tecla dele acende nesta cor. Desligado, ela segue a luz do teclado.' : 'Com o Caps Lock ligado, a tecla dele acende em branco, como de fábrica.'), h('p', { class: 'muted small' }, 'Vale só para este perfil.')),
    on ? h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Cor'), rodaV3({ valor: corCaps(d), ao: (v) => { const { R, G, B } = hexToRgb(v); por([1, R, G, B]); } })) : null);
}

// ---- aviso de troca ----
const CORES = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#00ffff', '#0000ff', '#ff00ff', '#00ff00', '#ffffff'];
export const EVENTOS = (t, nomePerfil) => [0, 1, 2, 3].map((i) => [i, nomePerfil(i)]).concat(t.info.id === 2307 ? [[4, 'Bluetooth 1'], [5, 'Bluetooth 2'], [6, 'Bluetooth 3'], [7, '2.4 GHz'], [8, 'Cabo']] : []);
const NUMERO = [7, 13, 19, 25, 31]; // lugares das teclas 1 a 5 no FUN60
export const padraoAviso = (i) => { const { R, G, B } = hexToRgb(CORES[i]), r = Array(32).fill(0); r.splice(0, 10, 1, R, G, B, 3, 15, 10, 10, 0, 1); poeTecla(r, NUMERO[i < 4 ? i : i - 4], true); return r; };
export const temTecla = (r, k) => !!(r[16 + (k >> 3)] >> (k & 7) & 1);
export const poeTecla = (r, k, on) => { const i = 16 + (k >> 3); r[i] = on ? r[i] | 1 << (k & 7) : r[i] & ~(1 << (k & 7)); };
export const avisoValido = (r) => Array.isArray(r) && r.length === 32 && r.every((x) => Number.isInteger(x) && x >= 0 && x <= 255) && r[0] <= 2;
export const corAviso = (r) => rgbToHex({ R: r[1], G: r[2], B: r[3] });

// e = { qual, r, salvo } : o aviso aberto na tela, ainda não salvo
export function painelAvisoV3({ t, d, e, mudar, redesenhar, abrir, nomePerfil, marcar }) {
  const r = e.r, tipo = r[0], por = (i, v) => { r[i] = v; redesenhar(); }, ev = EVENTOS(t, nomePerfil), mudou = r.some((x, i) => x !== e.salvo[i]);
  const salvar = () => mudar(`aviso de ${ev[e.qual][1]}`, async () => { await t.gravarAviso(e.qual, r); e.salvo = [...r]; if (r[0]) await t.tocarAviso(e.qual); redesenhar(); });
  const todos = () => { if (confirm('Ligar o aviso de fábrica do app em todos os itens desta lista? O que você já personalizou aqui é substituído.')) mudar('avisos: todos no padrão', async () => { for (const [i] of ev) await t.gravarAviso(i, padraoAviso(i), i === ev.at(-1)[0]); await t.conferirAviso(ev.at(-1)[0], padraoAviso(ev.at(-1)[0])); await abrir(e.qual); await t.tocarAviso(e.qual); }); };
  const n = (label, i, min, max, step, un, m = 1) => stepper({ label, min, max, step, value: r[i] * m, unit: un, onChange: (v) => por(i, Math.round(v / m)) });
  return h('div', { class: 'v3-luz' },
    h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Quando avisar'), h('div', { class: 'keygrid' }, ev.map(([i, nome]) => h('button', { class: 'keybtn' + (i === e.qual ? ' on' : ''), 'data-aviso': i, onClick: () => i !== e.qual && (!mudou || confirm('As mudanças deste aviso não foram salvas. Trocar mesmo assim?')) && abrir(i) }, nome))),
      h('p', { class: 'muted small' }, 'As teclas acendem por um instante quando você muda para o item escolhido, pelo teclado ou pelo app.'), t.info.id === 2307 ? h('p', { class: 'muted small' }, 'Os sinais de fábrica na tecla Esc, de bateria e de conexão, continuam como sempre.') : null,
      h('div', { class: 'row tight' }, h('button', { class: 'ghost', 'data-todos': '', onClick: todos }, 'Ligar todos no padrão'))),
    h('div', { class: 'card v3-coluna' }, h('h3', {}, ev[e.qual][1]), h('div', { class: 'row tight' }, ['Desligado', 'Piscar', 'Acender'].map((x, i) => h('button', { class: 'ghost' + (i === tipo ? ' on' : ''), 'data-tipo': i, onClick: () => { if (i && !r.slice(16).some(Boolean)) { const p = padraoAviso(e.qual); p.forEach((v, k) => { r[k] = v; }); } por(0, i); } }, x))),
      ...(tipo ? [rodaV3({ valor: corAviso(r), ao: (v) => { const c = hexToRgb(v); r[1] = c.R; r[2] = c.G; r[3] = c.B; redesenhar(); } })] : [h('p', { class: 'muted small' }, 'Sem aviso: o teclado troca como de fábrica.')])),
    h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Ajustes'),
      ...(tipo === 1 ? [n('Vezes', 4, 1, 10, 1, ''), n('Aceso', 5, 50, 1000, 50, 'ms', 10), n('Apagado', 6, 50, 1000, 50, 'ms', 10)] : tipo === 2 ? [n('Duração', 7, 200, 5000, 100, 'ms', 100)] : []),
      ...(tipo ? [t.temSuave ? n('Surgir aos poucos', 10, 0, 1000, 50, 'ms', 10) : null, n('Sumir aos poucos', 8, 0, 1000, 50, 'ms', 10), toggle({ label: 'Apagar as outras teclas durante o aviso', value: !!(r[9] & 1), onChange: (v) => por(9, v ? r[9] | 1 : 0) }),
        t.temSuave && r[9] & 1 ? toggle({ label: 'A iluminação volta aos poucos enquanto o aviso some', value: !!(r[9] & 2), onChange: (v) => por(9, v ? 3 : 1) }) : null,
        h('p', { class: 'muted small' }, 'Clique nas teclas do desenho para escolher quais acendem.'), h('div', { class: 'row tight' }, h('button', { class: 'ghost', onClick: () => marcar(true) }, 'Teclado todo'), h('button', { class: 'ghost', onClick: () => marcar(false) }, 'Nenhuma'))] : []),
      h('div', { class: 'row tight' }, h('button', { 'data-salvar': '', disabled: !mudou, onClick: salvar }, tipo ? 'Salvar e mostrar' : 'Salvar'), tipo && !mudou ? h('button', { class: 'ghost', 'data-tocar': '', onClick: () => mudar('mostrar o aviso', () => t.tocarAviso(e.qual)) }, 'Mostrar de novo') : null)));
}
