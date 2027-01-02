// utilitários de interface compartilhados pelas telas
export const $ = (id) => document.getElementById(id);

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

const linhas = []; // o Log sobrevive quando a tela é refeita (ex.: reconectar depois de gravar o firmware)
let conexao = -1; // lugar da linha em que a última conexão começou
export const linhasLog = () => linhas.slice();
export function log(...a) {
  const line = a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ');
  const el = $('log');
  linhas.push(`[${new Date().toLocaleTimeString()}] ${line}\n`);
  // passou do limite: sai a linha mais antiga, mas ficam as 40 da última conexão, que dizem qual é o teclado (o relato precisa delas)
  if (line.startsWith('Interfaces do teclado:')) conexao = linhas.length - 1;
  if (linhas.length > 2000) { if (conexao > 0) { linhas.shift(); conexao--; } else linhas.splice(conexao === 0 ? 40 : 0, 1); }
  console.log(...a);
  if (!el) return;
  el.append(linhas.at(-1));
  while (el.childNodes.length > 2000) el.firstChild.remove(); // guarda só as últimas linhas, senão a tela pesa
  el.scrollTop = el.scrollHeight;
}

export function debounce(fn, ms) {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

// fila: garante que só um comando HID roda por vez
let chain = Promise.resolve();
export function run(label, fn) {
  const p = chain.then(fn).catch((e) => {
    log(`${label} falhou:`, String(e?.message || e));
    throw e;
  });
  chain = p.catch(() => {});
  return p;
}

// slider + número sincronizados
export function slider({ label, min = 0, max = 100, value = 0, onChange }) {
  const num = h('input', { type: 'number', min, max, value, class: 'num' });
  const rng = h('input', { type: 'range', min, max, value });
  const send = debounce((v) => onChange(v), 80);
  rng.addEventListener('input', () => { num.value = rng.value; send(+rng.value); });
  num.addEventListener('change', () => {
    const v = Math.max(min, Math.min(max, +num.value || 0));
    num.value = rng.value = v; send(v);
  });
  const wrap = h('div', { class: 'field' }, h('label', {}, label), h('div', { class: 'slider' }, rng, num));
  wrap.set = (v) => { num.value = rng.value = v; };
  return wrap;
}

export function toggle({ label, value = false, onChange }) {
  const cb = h('input', { type: 'checkbox', checked: value, onChange: () => onChange(cb.checked) });
  const wrap = h('label', { class: 'toggle' }, cb, h('span', { class: 'track' }), label);
  wrap.set = (v) => { cb.checked = v; };
  return wrap;
}

export const rgbToHex = ({ R, G, B }) => '#' + [R, G, B].map((n) => n.toString(16).padStart(2, '0')).join('');
export const hexToRgb = (hex) => {
  const [R, G, B] = hex.replace('#', '').match(/.{2}/g).map((s) => parseInt(s, 16));
  return { R, G, B };
};

// controle "− valor +" com range (horizontal ou vertical), como no webdriver oficial
// Passo menor que 0,01 (teclados de 0,001 mm): arrastar a barra anda de 0,01 em 0,01, senão o número sai quebrado; os botões, as setas e o que se digita usam o passo fino.
export function stepper({ label, min, max, step, value, unit = '', vertical = false, dec = String(step).split('.')[1]?.length || 0, onChange }) {
  const fmt = (v) => Number(v).toFixed(dec);
  const rng = h('input', { type: 'range', min, max, step, value, class: vertical ? 'vrange' : '' });
  const out = h('input', { type: 'number', min, max, step, value: fmt(value), class: 'num' });
  const send = debounce((v) => onChange(v), 200);
  let puxando = false;
  const set = (v, fire = true) => {
    v = Math.min(max, Math.max(min, Math.round(v / step) * step));
    rng.value = v; out.value = fmt(v);
    if (fire) send(Number(fmt(v)));
  };
  if (step < 0.01) {
    rng.addEventListener('pointerdown', () => { puxando = true; });
    for (const ev of ['pointerup', 'pointercancel', 'change', 'blur']) rng.addEventListener(ev, () => { puxando = false; });
  }
  rng.addEventListener('input', () => set(puxando ? Math.round(+rng.value * 100) / 100 : +rng.value));
  out.addEventListener('change', () => set(+out.value));
  const minus = h('button', { onClick: () => set(+rng.value - step) }, '−');
  const plus = h('button', { onClick: () => set(+rng.value + step) }, '+');
  const wrap = h('div', { class: 'field' + (vertical ? ' vfield' : '') },
    label ? h('label', {}, label) : null,
    vertical
      ? h('div', { class: 'vbox' }, h('div', { class: 'vscale' }, [min, (max - min) / 3 + min, (2 * (max - min)) / 3 + min, max].map((v) => h('span', {}, v.toFixed(v && v < 0.01 ? dec : Math.min(dec, 2))))), rng)
      : h('div', { class: 'slider' }, rng),
    h('div', { class: 'stepper' }, minus, out, unit ? h('span', { class: 'muted unid' }, unit) : null, plus),
  );
  wrap.set = (v) => set(v, false);
  return wrap;
}

// balão do nome do teclado, nas três famílias; os do qmk.top não informam o número de série
export const dicaSerie = (sn) => `Número de série: ${String(sn ?? '').trim() || 'este teclado não informa'}`;
