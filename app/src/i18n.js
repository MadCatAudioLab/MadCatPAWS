// Idioma, igual ao dos outros MadCat (MadCatEQ): o código é escrito em português e o inglês entra por cima, em tempo de execução.
// Guardado em localStorage 'mcLang' ('pt' | 'en'); o MadCatEQ usa a mesma chave no mesmo endereço, então a escolha vale para os dois.
// Texto novo: escrever em português e pôr a tradução em en.js. {} = pedaço variável (também é traduzido, se estiver no dicionário).
import { EN } from './en.js';

const ATTR = ['title', 'placeholder', 'aria-label'];
const exato = new Map(), modelos = [];
for (const [pt, en] of Object.entries(EN)) {
  if (!pt.includes('{}')) { exato.set(pt, en); continue; }
  const esc = pt.split('{}').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  modelos.push({ peso: pt.replaceAll('{}', '').length, re: new RegExp('^' + esc.join('([\\s\\S]*?)') + '$'), en });
}
modelos.sort((a, b) => b.peso - a.peso); // o mais específico primeiro

let lang = 'pt';
try { if (localStorage.getItem('mcLang') === 'en') lang = 'en'; } catch {}
const cache = new Map();

function achar(t, fundo) {
  const e = exato.get(t);
  if (e !== undefined) return e;
  const log = /^(\[\d[^\]]*\] )([\s\S]*)$/.exec(t); // linha do Log: a hora fica de fora
  if (log) return log[1] + partes(log[2], fundo + 1);
  if (fundo > 3 || !/[A-Za-zÀ-ÿ]{2}/.test(t)) return t;
  for (const m of modelos) {
    const r = m.re.exec(t);
    if (!r) continue;
    let i = 0;
    return m.en.replace(/\{(\d?)\}/g, (_, n) => partes(r[n ? +n : ++i] ?? '', fundo + 1)); // {2} = segundo pedaço, para trocar a ordem
  }
  return t;
}
// pedaço variável: inteiro, ou uma lista separada por vírgula, barra ou linha
function partes(t, fundo) {
  const s = inteiro(t, fundo);
  return s !== t ? s : t.split(/(, | · |\n)/).map((x) => inteiro(x, fundo)).join('');
}
const inteiro = (s, fundo) => { const t = s.trim(); return t ? s.replace(t, () => achar(t, fundo)) : s; };

export function tr(s) {
  if (lang !== 'en' || typeof s !== 'string' || !s) return s;
  let c = cache.get(s);
  if (c === undefined) {
    c = partes(s, 0);
    if (cache.size > 4000) cache.clear();
    cache.set(s, c);
  }
  return c;
}
export const idiomaApp = () => lang;
export const numero = (x, op) => x.toLocaleString(lang === 'en' ? 'en-US' : 'pt-BR', op);

// ---- tradutor da página: nós de texto e atributos, guardando o original para voltar ao português ----
const textos = new WeakMap(), attrs = new WeakMap();
function texto(n) {
  if (/^(SCRIPT|STYLE)$/.test(n.parentNode?.nodeName)) return;
  const r = textos.get(n);
  if (lang === 'en') {
    if (r && n.data === r.out) return;
    const e = tr(n.data);
    if (e !== n.data) { textos.set(n, { orig: n.data, out: e }); n.data = e; } else if (r) textos.delete(n);
  } else if (r) { if (n.data === r.out) n.data = r.orig; textos.delete(n); }
}
function atributo(el, a) {
  const v = el.getAttribute(a);
  if (v === null) return;
  let m = attrs.get(el); const r = m?.[a];
  if (lang === 'en') {
    if (r && v === r.out) return;
    const e = tr(v);
    if (e !== v) { if (!m) attrs.set(el, m = {}); m[a] = { orig: v, out: e }; el.setAttribute(a, e); } else if (r) delete m[a];
  } else if (r) { if (v === r.out) el.setAttribute(a, r.orig); delete m[a]; }
}
function andar(raiz) {
  if (raiz.nodeType === 3) return texto(raiz);
  if (raiz.nodeType !== 1) return;
  ATTR.forEach((a) => atributo(raiz, a));
  const w = document.createTreeWalker(raiz, 5); // elementos e textos
  for (let n; (n = w.nextNode());) n.nodeType === 3 ? texto(n) : ATTR.forEach((a) => atributo(n, a));
}
const obs = new MutationObserver((ms) => {
  if (lang !== 'en') return;
  for (const m of ms) {
    if (m.type === 'characterData') texto(m.target);
    else if (m.type === 'attributes') atributo(m.target, m.attributeName);
    else m.addedNodes.forEach(andar);
  }
  obs.takeRecords(); // o que nós mesmos mudamos
});
function aplicar() {
  document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
  andar(document.body);
  obs.takeRecords();
}
export function mudarIdiomaApp(l) {
  lang = l === 'en' ? 'en' : 'pt';
  try { localStorage.setItem('mcLang', lang); } catch {}
  cache.clear();
  aplicar();
  dispatchEvent(new Event('mcidioma'));
}
for (const f of ['alert', 'confirm', 'prompt']) { const o = window[f].bind(window); window[f] = (s, ...r) => o(tr(String(s ?? '')), ...r); }
obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
aplicar();
