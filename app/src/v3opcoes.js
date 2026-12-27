// MonsGeek FUN60 com o firmware MadCatPAWS v2: opções guardadas em memória nossa, por perfil, um registro de 8 bytes por tecla (D7 5 e 6 em v3.js).
// Par (na tecla de lugar menor): [1, parceira, modo, fundo, margem(2)]; tap/hold: [2, opções, segurar ms(2), espera ms(2)]; registro 126 = sticky keys: [modificadores, 0, ms(2)].
// Sem registro, vale a função de fábrica: o que o firmware oficial já faz continua com ele.
import { h, stepper } from './ui.js';
import { tipoV3 } from './v3avancadas.js';

export const REGISTROS = 127, STICKY = 126, VAZIO = Array(8).fill(0);
const SOCD = 0x20, TAPHOLD = 0x40, STICKYKEYS = 0x80, u16 = (v) => [v & 255, v >> 8], n16 = (r, i) => r[i] | (r[i + 1] << 8), oito = (l) => [...l, ...VAZIO].slice(0, 8);
export const OPCOES = SOCD | TAPHOLD | STICKYKEYS;
export const temSocd = (t, d) => !!d.ops && !!(t.paws?.recursos & SOCD), temTapHold = (t, d) => !!d.ops && !!(t.paws?.recursos & TAPHOLD), temSticky = (t, d) => !!d.ops && !!(t.paws?.recursos & STICKYKEYS);
export const SEGURAR = 120, ESPERA = 100, STICKY_MS = 800, MARGEM = 0.05; // os mesmos do MK60

// modo na tela: 0 última, 1 nenhuma, 2 a primeira, 3 a segunda, 4 a mais funda. No registro: 0 última, 1 a de lugar menor, 2 a outra, 3 nenhuma, 4 a mais funda
const NO_REG = (modo, invertido) => [0, 3, invertido ? 2 : 1, invertido ? 1 : 2, 4][modo], NA_TELA = (m, invertido) => [0, invertido ? 3 : 2, invertido ? 2 : 3, 1, 4][m] ?? 0;
export function lerPar(t, d, a, b) {
  const r = d.ops[Math.min(a, b)]; if (r[0] !== 1 || r[1] !== Math.max(a, b)) return { modo: 0, fundo: false, margem: MARGEM };
  return { modo: NA_TELA(r[2], a > b), fundo: !!(r[3] & 1), margem: +(n16(r, 4) * t.unidade).toFixed(3) };
}
export function regPar(t, a, b, { modo, fundo, margem = MARGEM }) {
  return [Math.min(a, b), !modo && !fundo ? VAZIO : oito([1, Math.max(a, b), NO_REG(modo, a > b), fundo ? 1 : 0, ...u16(Math.round(margem / t.unidade))])];
}
export function lerTH(d, k) { const r = d.ops[k]; return r[0] !== 2 ? { duplo: [0, 0, 0, 0], outra: false, espera: ESPERA } : { outra: !!(r[1] & 1), duplo: r[1] & 2 ? d.sub[2][k] : [0, 0, 0, 0], espera: n16(r, 4) || ESPERA }; }
// toque e segurar simples ficam com o MT de fábrica
export const regTH = (k, { teclas, duplo, outra, tempo, espera }) => { const dois = duplo?.some(Boolean); return [k, !dois && !outra && teclas[1].some(Boolean) ? VAZIO : oito([2, (outra ? 1 : 0) | (dois ? 2 : 0), ...u16(tempo), ...u16(dois ? espera : 0)])]; };
export const difere = (d, l) => l.filter(([k, r]) => r.some((x, i) => x !== d.ops[k][i]));
export async function gravarOps(t, d, l) { l = difere(d, l); if (!l.length) return; await t.gravarOpcoes(d.perfil, l); for (const [k, r] of l) d.ops[k] = [...r]; }
export const regValido = (r) => Array.isArray(r) && r.length === 8 && r.every((x) => Number.isInteger(x) && x >= 0 && x <= 255);

// ---- sticky keys: mesma tela do MK60 ----
const MODS = [[1, 'L-Shift'], [5, 'R-Shift'], [0, 'L-Ctrl'], [4, 'R-Ctrl'], [2, 'L-Alt'], [6, 'R-Alt'], [3, 'L-Gui'], [7, 'R-Gui']];
const modDe = (v) => (v && !v[0] && !v[1] && !v[3] && v[2] >= 0xe0 && v[2] <= 0xe7 ? v[2] - 0xe0 : -1);
export const ehStickyV3 = (t, d, k) => { const i = modDe(d.base[k]); return temSticky(t, d) && i >= 0 && !!(d.ops[STICKY][0] >> i & 1) && !tipoV3(d, k); };
export function painelStickyV3({ t, d, mudar, redesenhar, nome }) {
  const [mods, , ...m] = d.ops[STICKY], tempo = n16(m, 0) || STICKY_MS;
  const por = (x, ms) => mudar(`sticky keys ${x.toString(2)} ${ms} ms`, async () => { await gravarOps(t, d, [[STICKY, oito([x, 0, ...u16(ms)])]]); redesenhar(); });
  const presas = d.lugares.filter((k) => { const i = modDe(d.base[k]); return i >= 0 && mods >> i & 1 && tipoV3(d, k); });
  const exemplo = !mods ? 'Tudo desligado. Selecione as teclas que serão sticky.' : mods & 0x22 ? 'Toque no Shift, solte e aperte A: sai A maiúsculo. A letra seguinte volta ao normal.' : 'Toque na tecla, solte e aperte outra: as duas valem juntas, uma vez só.';
  return h('div', { class: 'content-av' }, h('p', { class: 'muted small center' }, 'Vale só para este perfil. Cada perfil guarda as próprias teclas e o próprio tempo.'),
    h('div', { class: 'mouse-cartoes' },
      h('div', { class: 'card' }, h('h3', {}, 'Teclas'), h('div', { class: 'sticky-mods' }, MODS.map(([bit, n]) => { const on = !!(mods >> bit & 1); return h('button', { class: 'mode' + (on ? ' on' : ''), 'aria-pressed': on, 'data-mod': bit, onClick: () => por(mods ^ (1 << bit), tempo) }, n); })), h('p', { class: 'muted small' }, exemplo)),
      h('div', { class: 'card' }, h('h3', {}, 'Tempo'), stepper({ label: 'Tempo para apertar a próxima tecla', min: 100, max: 3000, step: 50, value: tempo, unit: 'ms', onChange: (v) => por(mods, v) }),
        h('button', { class: 'ghost', onClick: () => por(mods, STICKY_MS) }, `Voltar ao padrão (${STICKY_MS} ms)`))),
    presas.length ? h('p', { class: 'warn small' }, `O sticky não funciona em ${presas.map((k) => `${nome(k)} (${tipoV3(d, k)})`).join(', ')}. Para habilitar, exclua a função dessa tecla em Teclas avançadas.`) : null,
    mods ? h('p', { class: 'warn small' }, 'Atenção nos jogos: depois de um toque, a tecla continua valendo por um instante e pode atrapalhar correr, agachar ou mirar. Deixe tudo desligado no perfil que você usa para jogar.') : null,
    h('p', { class: 'muted small' }, 'Segurar a tecla funciona como sempre. O tempo conta desde o aperto. Inspirado no EPKL, de DreymaR.'));
}
