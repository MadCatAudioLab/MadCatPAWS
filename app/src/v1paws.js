// Família antiga (v1): as telas do que acrescentamos. Com o nosso firmware, o teclado é reconhecido sozinho e tudo aparece (tag MadCat); no original, só o que a chave MadCat libera, e ela começa desligada.
// Com a chave desligada, o app não manda nenhum comando nosso: é o app de fábrica, também num teclado com o firmware modificado (Victor, 25/12/2026).
// Com o firmware original, a chave só libera caracteres, atalhos e mídia no MT. O resto precisa do firmware modificado (comando 60, `t.paws`), hoje só para o WIN 60 HE MAX 1.1.1.
import { h, log, slider, stepper, toggle, rgbToHex, hexToRgb } from './ui.js';
import { icon } from './icons.js';
import { MODS } from './keyboard.js';
import { fullKeyboard } from './keypicker.js';
import { IDIOMAS, idioma, mudarIdioma, nomeSaida } from './caracteres.js';
import { rodaV3 } from './v3cor.js';
import { combineV1, ehCombineV1 } from './v1.js';
import { nome, LISTAS } from './telav1.js';

export const FN = { momentary: 0xf000, oneshot: 0xf010, toggle: 0xf020 };
export const TEM = { semMac: 64, toggle: 128, luz4: 256, pares: 1024, leds: 2048, curva: 4096, rtNormal: 16384, quadro: 32768 }; // funções do firmware modificado a partir da v2 (o que ele responde no índice 0x40)
export const tem = (t, bit) => ligadaV1(t) && !!(t.paws?.funcoes & bit);
export function fnDaTecla(c) { const n = c & 15, modo = Object.keys(FN).find((m) => c - n === FN[m]); return modo && n > 0 && n < 4 ? { modo, n } : null; }
export const nomeFn = (d, k) => (d.mt?.[k] ? rotuloDe(d.mt[k].teclas[1]) : nome(d.camadas[0][k]));
export const AJ = { sticky: 1, caps: 2, luz: 3, ritmo: 4, mascara: [5, 6, 7, 8], mouse: 17, grupoA: [0x89, 0x8a, 0x8b, 0x8c], grupoB: [0x8d, 0x8e, 0x8f, 0x90], cores: [3, 0x91, 0x92, 0x93], efeito: 0x94, subida: 0x95 };
const FUNDO = [0x96, 0x97, 0x98, 0x99]; // v5: teclas de SOCD em que as duas valem no fundo (bit por posição, nas duas do par). Fica fora dos dados do SOCD porque o firmware oficial deixaria o par mudo
export const AJUSTES = [1, 2, 3, 4, 5, 6, 7, 8, 17, ...Array.from({ length: 13 }, (_, i) => 0x89 + i), ...FUNDO];
export const ajustesDe = (t) => AJUSTES.filter((i) => i < 0x80 || t.paws?.funcoes & (i < 0x96 ? TEM.luz4 : TEM.pares));

let naHora = false; // quando o navegador não deixa guardar
const id = (t) => `madcat-${t.dev.vendorId}-${t.dev.productId}`;
// com o nosso firmware, o teclado é reconhecido sozinho e tudo fica habilitado, sem chave (Victor, 26/12/2026: igual ao MK60). A chave é só do firmware original
export const ligadaV1 = (t) => { if (t.paws) return true; try { return localStorage.getItem(id(t)) === '1'; } catch { return naHora; } };
export function botaoChaveV1(t, refazer) {
  if (t.paws) return h('span', { class: 'selo-madcat', title: `Firmware MadCatPAWS v${t.paws.versao}. As funções MadCat estão habilitadas.` }, icon('PawPrint', 16), h('span', {}, 'MadCat'));
  const on = ligadaV1(t);
  return h('button', { class: 'chave-madcat' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(on), 'aria-label': 'Funções MadCat',
    title: on ? 'Funções MadCat ligadas. Desligar esconde as telas; o que está salvo no teclado continua valendo.' : 'Liga as funções que o MadCatPAWS acrescentou',
    onClick: () => { naHora = !on; try { localStorage.setItem(id(t), on ? '0' : '1'); } catch {} refazer(); } },
  h('span', {}, 'MadCat'), h('span', { class: 'trilho' }, h('span', { class: 'pata' }, icon('PawPrint', 16))));
}
export const notaChaveV1 = (t) => (!ligadaV1(t) || t.paws ? null : h('p', { class: 'muted small' }, 'Este teclado está com o firmware original: a chave MadCat libera caracteres, atalhos e mídia no MT. Windows/Mac pelo app, predefinições, sticky keys, modos da Fn, velocidade do mouse, cor do Caps e luz do perfil precisam do firmware modificado.'));

export const rotuloDe = (c) => { if (!ehCombineV1(c)) return nome(c); const s = nomeSaida(0x1000 | (c & 0xfff)); return s.length === 1 || / \(/.test(s) ? s : nome(c); };

// janela de escolha com os códigos desta família; devolve o código, 0 (nenhuma) ou null
// vaga: 'toque' oferece a Fn one-shot e toggle no lugar da momentary, que não funciona ali
export function escolherV1(titulo, t, vaga) {
  return new Promise((ok) => {
    const completo = !!t.paws, modos = vaga === 'toque' ? (t.paws?.funcoes & TEM.toggle ? [1, 2, 3].flatMap((n) => [FN.oneshot + n, FN.toggle + n]) : []) : [1, 2, 3].map((n) => FN.momentary + n);
    const listas = LISTAS.filter(([n]) => n === 'Mídia' || (completo && ['Fn e perfis', 'Iluminação', 'Mouse'].includes(n))).map(([n, l]) => [n, n === 'Fn e perfis' ? [...modos, ...l.filter((c) => !fnDaTecla(c))] : n === 'Mouse' ? l.filter((c) => c < 29450) : l]), cats = ['Básico', 'Caracteres', 'Atalhos', ...listas.map(([n]) => n)];
    let cat = cats[0], r = null, mods = 1;
    const corpo = h('div', { class: 'picker' }), fim = (c) => { r = c; dlg.close(); };
    const bts = cats.map((n) => h('button', { class: 'ghost', onClick: () => { cat = n; desenha(); } }, n));
    const grade = (l) => h('div', { class: 'keygrid' }, l.map(([t, c]) => h('button', { class: 'keybtn', 'data-code': c, onClick: () => fim(c) }, t)));
    function desenha() {
      bts.forEach((b, i) => b.classList.toggle('on', cats[i] === cat));
      if (cat === 'Básico') return corpo.replaceChildren(fullKeyboard(fim, 42));
      if (cat === 'Caracteres') return corpo.replaceChildren(h('div', { class: 'row tight combine' }, h('span', { class: 'muted small' }, 'Idioma do teclado no Windows'), Object.entries(IDIOMAS).map(([k, v]) => h('button', { class: 'ghost small-btn' + (idioma() === k ? ' on' : ''), onClick: () => { mudarIdioma(k); desenha(); } }, v.nome))),
        grade(IDIOMAS[idioma()].lista.map(([t, c]) => [t, c > 255 ? combineV1((c >> 8) & 15, c & 255) : c])));
      if (cat === 'Atalhos') return corpo.replaceChildren(h('div', { class: 'row tight combine' }, MODS.map(([bit, n]) => h('button', { class: 'ghost' + (mods & bit ? ' on' : ''), onClick: () => { mods ^= bit; desenha(); } }, n)), h('span', { class: 'muted' }, '+ clique na tecla abaixo')),
        fullKeyboard((c) => { if (c >= 224) { mods ^= 1 << ((c - 224) % 4); desenha(); } else fim(mods ? combineV1(mods, c) : c); }, 42));
      corpo.replaceChildren(grade(listas.find(([n]) => n === cat)[1].filter((c) => c > 1 && ![61697, 61698, 62217].includes(c)).map((c) => [nome(c), c])));
    }
    const dlg = h('dialog', { class: 'dlg' }, h('div', { class: 'picker-head' }, h('h3', {}, titulo), h('div', { class: 'row tight' }, h('button', { class: 'ghost', onClick: () => fim(0) }, 'Nenhuma'), h('button', { class: 'ghost', onClick: () => dlg.close() }, 'Fechar'))), h('div', { class: 'row tight dlg-cats' }, bts), corpo);
    dlg.addEventListener('close', () => { dlg.remove(); ok(r); });
    desenha(); document.body.append(dlg); dlg.showModal();
  });
}

const grava = (t, d, i, b) => t.mudarAjuste(i, b).then((v) => { d.paws[i] = v; });

// ---- sticky keys ----
const STICKY = [[1, 'L-Shift'], [5, 'R-Shift'], [0, 'L-Ctrl'], [4, 'R-Ctrl'], [2, 'L-Alt'], [6, 'R-Alt'], [3, 'L-Gui'], [7, 'R-Gui']];
export function painelStickyV1({ t, d, mudar, redesenhar }) {
  const b = d.paws[AJ.sticky], ms = b[0] | (b[1] << 8) || 800, mods = b[2];
  const muda = (m, x) => mudar(`sticky keys ${m} ${x} ms`, async () => { await grava(t, d, AJ.sticky, [x & 255, x >> 8, m, 0]); redesenhar(); });
  return h('div', { class: 'mouse-cartoes' },
    h('div', { class: 'card' }, h('h3', {}, 'Teclas'), h('div', { class: 'sticky-mods' }, STICKY.map(([bit, n]) => h('button', { class: 'mode' + (mods >> bit & 1 ? ' on' : ''), 'aria-pressed': String(!!(mods >> bit & 1)), onClick: () => muda(mods ^ (1 << bit), ms) }, n))),
      h('p', { class: 'muted small' }, mods ? 'Toque na tecla, solte e aperte outra: as duas valem juntas, uma vez só.' : 'Tudo desligado. Selecione as teclas que serão sticky.')),
    h('div', { class: 'card' }, h('h3', {}, 'Tempo'), stepper({ label: 'Tempo para apertar a próxima tecla', min: 100, max: 3000, step: 50, value: ms, unit: 'ms', onChange: (x) => muda(mods, x) }), 
      mods ? h('p', { class: 'warn small' }, 'Atenção nos jogos: depois de um toque, a tecla continua valendo por um instante e pode atrapalhar correr, agachar ou mirar. Deixe tudo desligado no perfil que você usa para jogar.') : null));
}

// ---- velocidade das teclas de mouse ----
export function painelMouseV1({ t, d, mudar, redesenhar }) {
  const b = d.paws[AJ.mouse], dpi = b[0] | (b[1] << 8), roda = b[2] || 15;
  const muda = (x, r) => mudar(`mouse ${x} DPI, roda ${r}`, async () => { await grava(t, d, AJ.mouse, [x & 255, x >> 8, r, 0]); redesenhar(); });
  return h('div', { class: 'mouse-cartoes' },
    h('div', { class: 'card' }, h('h3', {}, 'Cursor'), toggle({ label: 'Velocidade ajustável', value: !!dpi, onChange: (v) => muda(v ? 800 : 0, roda) }),
      dpi ? stepper({ label: 'DPI do cursor', min: 50, max: 4000, step: 50, value: dpi, onChange: (x) => muda(x, roda) }) : h('p', { class: 'muted small' }, 'Desligada: o cursor anda como no firmware original, sem diagonal.')),
    dpi ? h('div', { class: 'card' }, h('h3', {}, 'Roda'), stepper({ label: 'Rolagem (passos por segundo)', min: 1, max: 60, step: 1, value: roda, onChange: (x) => muda(dpi, x) })) : null,
    h('p', { class: 'muted small' }, 'Vale só para as teclas de mouse deste teclado, em todos os perfis. O DPI do seu mouse e as configurações do Windows não mudam.'));
}

// ---- luz do perfil (as teclas escolhidas acendem ao entrar no perfil) e cor do Caps ----
const posDe = (d, tecla) => { const p = d.posicoes.find((x) => x.tecla === tecla); return p.linha * 21 + p.coluna; };
const bitDe = (d, grupo, i) => d.paws[grupo[i >> 5]]?.[i >> 3 & 3] >> (i & 7) & 1;
export const noFundo = (d, tecla) => !!(d.paws?.[FUNDO[0]] && bitDe(d, FUNDO, posDe(d, tecla)));
// tira a opção de todas as teclas mexidas e a põe nas do par, gravando só o que mudou
export async function gravarFundo(t, d, mexidas, par = []) {
  if (!d.paws?.[FUNDO[0]]) return;
  const novo = FUNDO.map((i) => [...d.paws[i]]);
  for (const k of [...mexidas, ...par]) { const i = posDe(d, k), m = 1 << (i & 7), b = novo[i >> 5], n = i >> 3 & 3; b[n] = par.includes(k) ? b[n] | m : b[n] & ~m; }
  for (const [n, b] of novo.entries()) if (b.some((x, i) => x !== d.paws[FUNDO[n]][i])) await grava(t, d, FUNDO[n], b);
}
export const naLuz = (d, tecla) => !!bitDe(d, AJ.mascara, posDe(d, tecla));
const qualCor = (d, tecla) => { const i = posDe(d, tecla); return bitDe(d, AJ.grupoA, i) | bitDe(d, AJ.grupoB, i) << 1; };
const corN = (d, n) => { const c = d.paws[AJ.cores[n]] ?? [0, 0, 0]; return rgbToHex({ B: c[0], G: c[1], R: c[2] }); };
export const corDaLuz = (d, tecla) => corN(d, qualCor(d, tecla));
const PRONTAS = ['#ff0000', '#00ff00', '#0000ff', '#ffff00'], bgr = (hex) => { const c = hexToRgb(hex); return [c.B, c.G, c.R]; };
// efeitos do próprio teclado que servem só para algumas teclas: 1 a 7 são cores paradas e 17 a 21 dependem de digitar
const EFEITOS = [8, 9, 10, 11, 12, 13, 14, 15, 16];
let ativa = 0; // qual das 4 cores está em uso na tela
// põe as teclas numa cor (0 a 3) ou tira da luz (null); grava só as palavras que mudaram
export async function pintarLuz(t, d, teclas, cor) {
  const novo = new Map(), palavra = (g, i) => { const n = g[i >> 5]; if (!novo.has(n)) novo.set(n, [...(d.paws[n] ?? [0, 0, 0, 0])]); return novo.get(n); };
  const por = (g, i, on) => { const b = palavra(g, i), m = 1 << (i & 7), k = i >> 3 & 3; b[k] = on ? b[k] | m : b[k] & ~m; };
  for (const k of teclas) { const i = posDe(d, k); por(AJ.mascara, i, cor != null); por(AJ.grupoA, i, cor & 1); por(AJ.grupoB, i, cor & 2); }
  if (cor != null && !(d.paws[AJ.cores[cor]] ?? []).slice(0, 3).some(Boolean)) await grava(t, d, AJ.cores[cor], [...bgr(PRONTAS[cor]), d.paws[AJ.cores[cor]][3]]);
  for (const [n, b] of novo) if (b.some((x, i) => x !== d.paws[n][i])) await grava(t, d, n, b);
}
export function painelLuzV1({ t, d, sel, mudar, limpar, redesenhar }) {
  if (!(t.paws.funcoes & TEM.luz4)) return h('p', { class: 'muted center' }, 'Esta tela precisa da versão atual do firmware modificado.');
  const L = d.paws[AJ.luz], R = d.paws[AJ.ritmo], C = d.paws[AJ.caps], E = d.paws[AJ.efeito], S = d.paws[AJ.subida], ligada = !!(L[3] & 1), fica = !!(L[3] & 2), ef = E[0], vel = E[1], duracao = E[3] || 20;
  const muda = (rotulo, i, b) => mudar(`luz do perfil: ${rotulo}`, async () => { await grava(t, d, i, b); redesenhar(); });
  const base = () => (R.some(Boolean) ? R : [2, 15, 15, 40]), q = base(), ritmo = (k, x) => muda('ritmo', AJ.ritmo, base().map((v, i) => (i === k ? x : v)));
  const tempo = (label, valor, ao, min = 0, max = 2.5, step = 0.01) => stepper({ label, min, max, step, value: valor, unit: 's', onChange: ao });
  const efeito = (o) => muda('efeito', AJ.efeito, [o.ef ?? ef, o.vel ?? vel, o.modo ?? E[2], Math.round((o.dur ?? duracao / 10) * 10)]);
  const todas = [...new Set(d.posicoes.map((p) => p.tecla))], atuais = todas.filter((k) => naLuz(d, k)), pintar = (l, cor) => mudar(`luz do perfil: ${l.length} tecla(s), cor ${cor == null ? 'nenhuma' : cor + 1}`, async () => { await pintarLuz(t, d, l, cor); limpar(); redesenhar(); });
  const amostra = (n) => h('button', { class: 'v3-amostra' + (n === ativa ? ' on' : ''), 'data-cor-luz': n, title: `Cor ${n + 1}. Arraste até uma tecla para pintar só ela.`, 'aria-label': `Cor ${n + 1}`, style: { background: corN(d, n) === '#000000' ? PRONTAS[n] : corN(d, n) }, onClick: () => { ativa = n; if (sel.length) pintar([...sel], n); else redesenhar(); } });
  const mudarCor = (hex) => muda(`cor ${ativa + 1}`, AJ.cores[ativa], [...bgr(hex), ativa ? 0 : L[3]]);
  const modo = (n, texto) => h('button', { class: 'keybtn' + (ef === n ? ' on' : ''), 'data-efeito': n, onClick: () => ef !== n && efeito({ ef: n, vel: ef > 1 ? vel : 3 }) }, texto);
  return h('div', { class: 'v3-luz v1-luz-perfil' },
    h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Cores'),
      toggle({ label: 'Mostrar com luz que estou neste perfil', value: ligada, onChange: (v) => mudar(`luz do perfil ${v ? 'ligada' : 'desligada'}`, async () => { if (v && !R.some(Boolean)) await grava(t, d, AJ.ritmo, base()); await grava(t, d, AJ.luz, [...(L.slice(0, 3).some(Boolean) ? L.slice(0, 3) : bgr(PRONTAS[0])), (L[3] & ~1) | (v ? 1 : 0)]); redesenhar(); }) }),
      h('div', { class: 'v1-amostras' }, [0, 1, 2, 3].map(amostra)), rodaV3({ valor: corN(d, ativa) === '#000000' ? PRONTAS[ativa] : corN(d, ativa), ao: mudarCor }),
      h('div', { class: 'row tight' }, h('button', { disabled: !sel.length, onClick: () => pintar([...sel], ativa) }, 'Pintar as teclas selecionadas'), h('button', { class: 'ghost', disabled: !sel.some((k) => naLuz(d, k)), onClick: () => pintar([...sel], null) }, 'Tirar'), atuais.length ? h('button', { class: 'ghost', onClick: () => pintar(atuais, null) }, 'Limpar') : null),
      h('p', { class: 'muted small' }, atuais.length ? 'As outras teclas não mudam.' : 'Sem tecla escolhida, acende a tecla que troca para este perfil.')),
    h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Modo de luz (só nessas teclas)'), h('div', { class: 'keygrid' }, modo(1, 'Estático'), modo(0, 'Piscar'), EFEITOS.map((n) => modo(n, `L${n}`))),
      ef > 1 ? [h('div', { class: 'row tight' }, [['Cores do perfil', 0], ['Cores do efeito', 1]].map(([n, v]) => h('button', { class: 'ghost' + ((E[2] & 1) === v ? ' on' : ''), onClick: () => (E[2] & 1) !== v && efeito({ modo: (E[2] & ~1) | v }) }, n))),
        slider({ label: 'Velocidade', max: 5, value: vel, onChange: (v) => efeito({ vel: v }) }), toggle({ label: 'Inverter o sentido do efeito', value: !!(E[2] & 2), onChange: (v) => efeito({ modo: (E[2] & ~2) | (v ? 2 : 0) }) })] : null),
    h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Ajustes'),
      h('div', { class: 'row tight' }, [['Só ao entrar no perfil', 0], ['Manter nestas teclas', 2]].map(([n, v]) => h('button', { class: 'ghost' + ((L[3] & 2) === v ? ' on' : ''), onClick: () => (L[3] & 2) !== v && muda('quando', AJ.luz, [L[0], L[1], L[2], (L[3] & ~2) | v]) }, n))),
      ef ? (fica ? null : tempo('Duração', duracao / 10, (v) => efeito({ dur: v }), 0.5, 10, 0.1))
        : [slider({ label: 'Piscadas', min: 1, max: 20, value: q[0], onChange: (v) => ritmo(0, v) }), tempo('Tempo aceso', q[1] / 100, (v) => ritmo(1, Math.round(v * 100)), 0.05), tempo('Tempo apagado', q[2] / 100, (v) => ritmo(2, Math.round(v * 100))), tempo('Acendendo aos poucos', S[0] / 100, (v) => muda('subida', AJ.subida, [Math.round(v * 100), 0, 0, 0])), tempo('Fade no fim', q[3] / 100, (v) => ritmo(3, Math.round(v * 100)))],
      h('button', { disabled: !ligada, onClick: () => t.testarLuz().catch((e) => log(`✗ v1 testar luz: ${e?.message || e}`)) }, 'Testar no teclado')),
    h('div', { class: 'card v3-coluna' }, h('h3', {}, 'Caps Lock'), toggle({ label: 'Cor própria', value: !!C[3], onChange: (v) => muda('cor do Caps', AJ.caps, C.some(Boolean) ? [C[0], C[1], C[2], v ? 1 : 0] : [255, 255, 255, v ? 1 : 0]) }),
      C[3] ? rodaV3({ valor: rgbToHex({ B: C[0], G: C[1], R: C[2] }), ao: (v) => muda('cor do Caps', AJ.caps, [...bgr(v), 1]) }) : h('p', { class: 'muted small' }, 'Desligada: o Caps acende em branco, como no firmware original.')));
}
