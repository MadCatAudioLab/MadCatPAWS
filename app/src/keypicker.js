// janela para escolher um keycode (usada pelas teclas avançadas e pelo Combine)
import { h } from './ui.js';
import { keyName } from './keyboard.js';
import { keyMap, keysByType } from './keymap.js';
import { fullKeyboardLayout } from './fullkeyboard.js';

const CATS = [['basic', 'Básico'], ['special', 'Especial'], ['media', 'Mídia'], ['mouse', 'Mouse'], ['macro', 'Macro'], ['system', 'Sistema']];

// desenha o teclado completo; onPick(code)
export function fullKeyboard(onPick, U = 44) {
  const keys = fullKeyboardLayout();
  const W = Math.max(...keys.map((k) => k.x + k.w)), H = Math.max(...keys.map((k) => k.y + k.h));
  return h('div', { class: 'kb-wrap flat' }, h('div', { class: 'kb', style: { width: `${W * U}px`, height: `${H * U}px` } },
    keys.map((k) => h('div', {
      class: 'key', title: keyName(k.code), 'data-code': k.code,
      style: { left: `${k.x * U}px`, top: `${k.y * U}px`, width: `${k.w * U - 4}px`, height: `${k.h * U - 4}px` },
      onClick: () => onPick(k.code),
    }, h('span', { class: 'lbl' }, keyName(k.code))))));
}

// devolve o código escolhido, ou null se a janela for fechada
export function pickKey({ title = 'Escolha a tecla', cats = CATS } = {}) {
  return new Promise((resolve) => {
    let cat = cats[0][0], result = null;
    const body = h('div', { class: 'picker' });
    const choose = (code) => { result = code; dlg.close(); };
    const btns = cats.map(([key, t]) => h('button', { class: 'ghost', onClick: () => { cat = key; draw(); } }, t));
    const draw = () => {
      btns.forEach((b, i) => b.classList.toggle('on', cats[i][0] === cat));
      body.replaceChildren(cat === 'basic' ? fullKeyboard(choose, 42)
        : h('div', { class: 'keygrid' }, (keysByType[cat] || []).map((c) => h('button', { class: 'keybtn', 'data-code': c, title: keyMap[c]?.c || '', onClick: () => choose(c) }, keyName(c)))));
    };
    const dlg = h('dialog', { class: 'dlg' },
      h('div', { class: 'picker-head' }, h('h3', {}, title), h('div', { class: 'row tight' }, h('button', { class: 'ghost', onClick: () => choose(0) }, 'Nenhuma'), h('button', { class: 'ghost', onClick: () => dlg.close() }, 'Fechar'))),
      h('div', { class: 'row tight dlg-cats' }, btns), body);
    dlg.addEventListener('close', () => { dlg.remove(); resolve(result); });
    draw();
    document.body.append(dlg);
    dlg.showModal();
  });
}
