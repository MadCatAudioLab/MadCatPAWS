// Família antiga (v1): chave MadCat e as telas do que acrescentamos. Nada aqui aparece com a chave desligada (regra do Victor), e ela começa desligada.
// Com o firmware original, a chave só libera caracteres, atalhos e mídia no MT. O resto precisa do firmware modificado (comando 60, `t.paws`), hoje só para o WIN 60 HE MAX 1.1.1.
import { h, log, slider, stepper, toggle, rgbToHex, hexToRgb } from './ui.js';
import { icon } from './icons.js';
import { MODS } from './keyboard.js';
import { fullKeyboard } from './keypicker.js';
import { IDIOMAS, idioma, mudarIdioma, nomeSaida } from './caracteres.js';
import { combineV1, ehCombineV1 } from './v1.js';
import { nome, LISTAS } from './telav1.js';

export const UMA_VEZ = [61457, 61458, 61459]; // 0xF011 a 0xF013
export const AJ = { sticky: 1, caps: 2, luz: 3, ritmo: 4, mascara: [5, 6, 7, 8], mouse: 17 };
export const AJUSTES = [1, 2, 3, 4, 5, 6, 7, 8, 17];

let naHora = false; // quando o navegador não deixa guardar
const id = (t) => `madcat-${t.dev.vendorId}-${t.dev.productId}`;
export const ligadaV1 = (t) => { try { return localStorage.getItem(id(t)) === '1'; } catch { return naHora; } };
export function botaoChaveV1(t, refazer) {
  const on = ligadaV1(t);
  return h('button', { class: 'chave-madcat' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(on), 'aria-label': 'Funções MadCat',
    title: on ? 'Funções MadCat ligadas. Desligar esconde as telas; o que está salvo no teclado continua valendo.' : 'Liga as funções que o MadCatPAWS acrescentou',
    onClick: () => { naHora = !on; try { localStorage.setItem(id(t), on ? '0' : '1'); } catch {} refazer(); } },
  h('span', {}, 'MadCat'), h('span', { class: 'trilho' }, h('span', { class: 'pata' }, icon('PawPrint', 16))));
}
export const notaChaveV1 = (t) => (!ligadaV1(t) || t.paws ? null : h('p', { class: 'muted small' }, 'Este teclado está com o firmware original: a chave MadCat libera caracteres, atalhos e mídia no MT. Sticky keys, Fn e mouse no MT, camada "uma vez", velocidade do mouse, cor do Caps e luz da tecla precisam do firmware modificado.'));

export const rotuloDe = (c) => { if (!ehCombineV1(c)) return nome(c); const s = nomeSaida(0x1000 | (c & 0xfff)); return s.length === 1 || / \(/.test(s) ? s : nome(c); };

// janela de escolha com os códigos desta família; devolve o código, 0 (nenhuma) ou null
export function escolherV1(titulo, completo) {
  return new Promise((ok) => {
    const listas = LISTAS.filter(([n]) => n === 'Mídia' || (completo && ['Fn e perfis', 'Iluminação', 'Mouse'].includes(n))), cats = ['Básico', 'Caracteres', 'Atalhos', ...listas.map(([n]) => n)];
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
    h('div', { class: 'card' }, h('h3', {}, 'Tempo'), stepper({ label: 'Tempo para apertar a próxima tecla', min: 100, max: 3000, step: 50, value: ms, unit: 'ms', onChange: (x) => muda(mods, x) }), h('p', { class: 'muted small' }, 'Também vale para a camada "uma vez".'),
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

// ---- cor do Caps e luz da tecla ----
const posDe = (d, tecla) => { const p = d.posicoes.find((x) => x.tecla === tecla); return p.linha * 21 + p.coluna; };
export const naLuz = (d, tecla) => { const i = posDe(d, tecla); return !!(d.paws[AJ.mascara[i >> 5]][i >> 3 & 3] >> (i & 7) & 1); };
export const corDaLuz = (d) => rgbToHex({ B: d.paws[AJ.luz][0], G: d.paws[AJ.luz][1], R: d.paws[AJ.luz][2] });
export function painelLuzV1({ t, d, sel, mudar, limpar, redesenhar }) {
  const L = d.paws[AJ.luz], R = d.paws[AJ.ritmo], C = d.paws[AJ.caps], ligada = !!(L[3] & 1), fica = !!(L[3] & 2);
  const muda = (rotulo, i, b) => mudar(rotulo, async () => { await grava(t, d, i, b); redesenhar(); });
  const cor = (v, ao) => h('input', { type: 'color', value: v, onChange: (e) => { const c = hexToRgb(e.target.value); ao([c.B, c.G, c.R]); } });
  const base = () => (R.some(Boolean) ? R : [2, 15, 15, 40]);
  const ritmo = (k, x) => muda('luz da tecla: ritmo', AJ.ritmo, base().map((v, i) => (i === k ? x : v)));
  const teclas = (l) => mudar(`luz da tecla: ${l.length} tecla(s)`, async () => {
    const m = Array(16).fill(0); for (const k of l) { const i = posDe(d, k); m[i >> 3] |= 1 << (i & 7); }
    for (let i = 0; i < 4; i++) await grava(t, d, AJ.mascara[i], m.slice(i * 4, i * 4 + 4));
    limpar(); redesenhar();
  });
  const atuais = d.posicoes.map((p) => p.tecla).filter((k) => naLuz(d, k)), q = base(), tempo = (label, k, min = 0) => stepper({ label, min, max: 2.5, step: 0.01, value: q[k] / 100, unit: 's', onChange: (v) => ritmo(k, Math.round(v * 100)) });
  return h('div', { class: 'mouse-cartoes' },
    h('div', { class: 'v1-coluna' }, h('div', { class: 'card' }, h('h3', {}, 'Luz da tecla'), h('p', { class: 'muted small' }, 'As teclas escolhidas piscam e apagam aos poucos ao entrar neste perfil. O resto do teclado não muda.'),
      toggle({ label: 'Ligada neste perfil', value: ligada, onChange: (v) => mudar('luz da tecla', async () => { if (v && !R.some(Boolean)) await grava(t, d, AJ.ritmo, base()); await grava(t, d, AJ.luz, L.some(Boolean) ? [L[0], L[1], L[2], (L[3] & ~1) | (v ? 1 : 0)] : [0, 0, 255, 1]); redesenhar(); }) }),
      h('div', { class: 'row tight' }, h('span', {}, 'Cor'), cor(corDaLuz(d), (c) => muda('luz da tecla: cor', AJ.luz, [...c, L[3]]))),
      h('div', { class: 'row tight' }, h('button', { disabled: !sel.length, onClick: () => teclas([...sel]) }, 'Usar as teclas selecionadas'), atuais.length ? h('button', { class: 'ghost', onClick: () => teclas([]) }, 'Limpar') : null),
      h('p', { class: 'muted small' }, atuais.length ? `Teclas: ${atuais.map((k) => nome(d.camadas[0][k])).join(', ')}` : 'Selecione teclas no teclado acima.')),
      h('div', { class: 'card' }, h('h3', {}, 'Caps Lock'), toggle({ label: 'Cor própria', value: !!C[3], onChange: (v) => muda('cor do Caps', AJ.caps, C.some(Boolean) ? [C[0], C[1], C[2], v ? 1 : 0] : [255, 255, 255, v ? 1 : 0]) }),
      C[3] ? cor(rgbToHex({ B: C[0], G: C[1], R: C[2] }), (c) => muda('cor do Caps', AJ.caps, [...c, 1])) : h('p', { class: 'muted small' }, 'Desligada: o Caps acende em branco, como no firmware original.'))),
    h('div', { class: 'card' }, h('h3', {}, 'Ritmo'), slider({ label: 'Piscadas', min: 1, max: 20, value: q[0], onChange: (v) => ritmo(0, v) }), tempo('Tempo aceso', 1, 0.05), tempo('Tempo apagado', 2), tempo('Fade no fim', 3),
      toggle({ label: 'Manter acesa depois', value: fica, onChange: (v) => muda('luz da tecla: manter', AJ.luz, [L[0], L[1], L[2], (L[3] & ~2) | (v ? 2 : 0)]) }),
      h('button', { disabled: !ligada || !atuais.length, onClick: () => t.testarLuz().catch((e) => log(`✗ v1 testar luz: ${e?.message || e}`)) }, 'Testar no teclado')));

}
