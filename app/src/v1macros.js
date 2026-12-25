// Família antiga (v1): macros. Oito por perfil (M1 a M8), gravados na própria tela e arrastados até a tecla. Pedido do Victor (25/12/2026): sem popup.
// O teclado guarda uma cópia do macro em cada tecla e não devolve as ações: a lista e a cópia de cada tecla ficam neste navegador, por teclado e perfil.
// Limites do hub oficial (v0.29.7b): 8 teclas com macro por perfil e 64 ações. O firmware 1.1.1 aceita até 84 ações (MACRO_ACOES); o 9º macro nunca foi testado nele.
import { h, log } from './ui.js';
import { keyName } from './keyboard.js';
import { codeToHid } from './hidcodes.js';
import { AV } from './v1.js';
import { nome } from './telav1.js';
import { caractereDa, semEspaco, sequenciaDe } from './altcode.js';

export const MACROS = 8, ACOES = 64;
const MODOS = ['Um toque: executa', 'Um toque: repete sem parar; outro toque para', 'Segurar: repete; soltar para na hora', 'Segurar: repete; soltar termina o atual'];
const vazio = () => ({ nome: '', modo: 0, vezes: 1, intervalo: 0, acoes: [] });
const copia = (o) => JSON.parse(JSON.stringify(o));
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const base = (t, d) => `${t.info.placa}-${t.info.serie}-${d.perfil}`;
const impressao = (m) => JSON.stringify([m.modo, m.vezes, m.intervalo, m.acoes.map((a) => [a.tecla, a.tempo, !!a.aperta])]); // o que vai para o teclado; o nome, não
const comMacro = (d) => d.posicoes.map((p) => p.tecla).filter((k) => ((d.modo[k] ?? 0) & 15) === AV.MACRO);

// ---- o que fica no navegador ----
export const copiaMacro = (t, d, tecla, v) => { const k = `macro-v1-${base(t, d)}-${tecla}`; if (v) guardar(k, v); return ler(k); };
const inteiro = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
export const macroValido = (m) => !!m && Array.isArray(m.acoes) && m.acoes.length > 0 && m.acoes.length <= 84 && inteiro(m.modo, 0, 3) && inteiro(m.vezes, 1, 65535) && inteiro(m.intervalo, 0, 65535)
  && m.acoes.every((a) => inteiro(a?.tecla, 1, 255) && inteiro(a.tempo, 0, 65535));
export function listaMacros(t, d, nova) {
  const k = `macros-v1-${base(t, d)}`;
  if (nova) guardar(k, nova);
  const l = ler(k) ?? [];
  return Array.from({ length: MACROS }, (_, i) => (macroValido(l[i]) ? l[i] : null));
}
// macros que já estavam nas teclas (versões antigas, arquivo importado): cada um ganha um lugar na lista
export function adotar(t, d) {
  const l = listaMacros(t, d); let mudou = false;
  for (const k of comMacro(d)) {
    const c = copiaMacro(t, d, k);
    if (!macroValido(c)) continue;
    const eu = impressao(c), igual = (m) => m && impressao(m) === eu;
    if (igual(l[c.id])) continue;
    let i = l.findIndex(igual);
    if (i < 0) {
      i = inteiro(c.id, 0, MACROS - 1) && !l[c.id] ? c.id : l.findIndex((m) => !m);
      if (i < 0) continue; // lista cheia: a tecla aparece só como "Macro"
      l[i] = { ...vazio(), ...copia(c), nome: String(c.nome ?? '').slice(0, 24) }; delete l[i].id; mudou = true;
    }
    copiaMacro(t, d, k, { ...c, id: i });
  }
  if (mudou) listaMacros(t, d, l);
  return l;
}
const lugar = (t, d, tecla, l = listaMacros(t, d)) => { const c = copiaMacro(t, d, tecla); return macroValido(c) && l[c.id] && impressao(l[c.id]) === impressao(c) ? c.id : -1; };
export const etiquetaMacro = (t, d, tecla) => { const i = lugar(t, d, tecla); return i < 0 ? 'Macro' : `M${i + 1}`; };

// ---- estado da tela: sobrevive quando ela é redesenhada ----
let atual = 0, dono = '', rascunhos = {}, parar = () => {};
export const abrirMacroDa = (t, d, tecla) => { if (((d.modo[tecla] ?? 0) & 15) === AV.MACRO) { const i = lugar(t, d, tecla); if (i >= 0) { parar(); atual = i; } } };

const relerModos = async (t, d, teclas) => { for (const [k, v] of await t.campo(teclas, 8)) d.modo[k] = v; };
async function porNaTecla(t, d, tecla, i, m) {
  const tipo = Object.keys(AV).find((n) => AV[n] === ((d.modo[tecla] ?? 0) & 15)), mexidas = [tecla];
  if (tipo && tipo !== 'MACRO') mexidas.push(...await t.tirarAvancada(tecla, tipo)); // um par não pode ficar pela metade
  await t.gravarMacro(tecla, m); copiaMacro(t, d, tecla, { ...copia(m), id: i });
  await relerModos(t, d, [...new Set(mexidas)]);
}
// guarda o rascunho e atualiza as teclas deste perfil que já usam o macro
async function confirmarRascunho(t, d, i) {
  const m = rascunhos[i], l = listaMacros(t, d);
  if (!m) return l[i];
  const usam = comMacro(d).filter((k) => lugar(t, d, k, l) === i), mudou = !l[i] || impressao(l[i]) !== impressao(m);
  l[i] = copia(m); listaMacros(t, d, l); delete rascunhos[i];
  if (mudou) for (const k of usam) await porNaTecla(t, d, k, i, m);
  return m;
}
const pronto = (m) => (m?.acoes.length ? m.acoes.length <= ACOES || (alert(`Um macro tem no máximo ${ACOES} ações.`), false) : (alert('Grave pelo menos uma tecla antes de salvar.'), false));

// ---- caracteres: macro da lista que escreve Alt + 0ddd ----
const carDo = (m) => (m && m.vezes === 1 && !m.modo ? caractereDa(m.acoes.map((a) => [a.aperta, a.tecla])) : '');
export const caracteresV1 = (t, d) => new Map(adotar(t, d).flatMap((m, i) => (carDo(rascunhos[i] ?? m) ? [[carDo(rascunhos[i] ?? m), `M${i + 1}`]] : [])));
export const caractereDaTecla = (t, d, tecla) => { const c = copiaMacro(t, d, tecla); return macroValido(c) ? carDo(c) : ''; };
export function usarCaractereV1(ctx, ch, tecla) {
  const { t, d } = ctx, l = adotar(t, d); let i = l.findIndex((m, k) => carDo(rascunhos[k] ?? m) === ch);
  if (i < 0) try {
    const seq = sequenciaDe(ch); i = l.findIndex((m, k) => !m && !rascunhos[k]); if (i < 0) throw semEspaco(MACROS);
    rascunhos[i] = { ...vazio(), nome: ch, acoes: seq.map(([ap, k], j) => ({ tecla: k, tempo: j ? 5 : 0, aperta: !!ap })) };
  } catch (e) { return alert(e.aviso ?? String(e)); }
  const novo = !l[i], r = usarMacro(ctx, i, tecla);
  if (!r && novo) delete rascunhos[i]; // recusou na pergunta: a lista fica como estava
  return r;
}

// solta o macro i na tecla
export function usarMacro({ t, d, mudar, redesenhar }, i, tecla) {
  parar();
  const l = adotar(t, d), m = rascunhos[i] ?? l[i];
  if (!pronto(m)) return;
  const tipo = (d.modo[tecla] ?? 0) & 15, ja = comMacro(d), fn = d.camadas[0][tecla] - 61440;
  if (tipo !== AV.MACRO && ja.length >= MACROS) return alert(`Este perfil já tem ${MACROS} teclas com macro, o máximo deste teclado. Tire o macro de uma delas antes.`);
  if (tipo && tipo !== AV.MACRO && !confirm(`Esta tecla já usa ${Object.keys(AV).find((n) => AV[n] === tipo)}. A nova função substitui a atual. Continuar?`)) return;
  if (fn >= 1 && fn <= 3 && !confirm(`Esta tecla abre a Fn${fn}. Com um macro nela, a camada pode não abrir. Continuar?`)) return;
  atual = i;
  return mudar(`macro M${i + 1} em ${tecla}: ${m.acoes.length} ações, modo ${m.modo}`, async () => { await confirmarRascunho(t, d, i); await porNaTecla(t, d, tecla, i, m); redesenhar(); });
}
export const arrastaMacro = (t, d, i) => { const m = rascunhos[i] ?? listaMacros(t, d)[i]; return m?.acoes.length ? { macro: i, texto: `M${i + 1}` } : null; };

export function painelMacro({ t, d, tecla, mudar, redesenhar }) {
  parar();
  if (dono !== base(t, d)) { dono = base(t, d); rascunhos = {}; atual = 0; }
  const ctx = { t, d, mudar, redesenhar }, l = adotar(t, d), usam = comMacro(d), onde = new Map(usam.map((k) => [k, lugar(t, d, k, l)]));
  const m = () => rascunhos[atual] ?? l[atual] ?? vazio();
  const edita = (f) => { rascunhos[atual] ??= copia(m()); f(rascunhos[atual]); marcar(); };
  const nomeTecla = (k) => nome(d.camadas[0][k]) || nome(k);
  const tirar = (k) => mudar(`tirar macro de ${k}`, async () => { await relerModos(t, d, await t.tirarAvancada(k, 'MACRO')); redesenhar(); });
  const etiqueta = (k) => h('button', { class: 'v1m-tecla', title: 'Tirar o macro desta tecla', onClick: (e) => { e.stopPropagation(); tirar(k); } }, nomeTecla(k), h('span', {}, '✕'));

  const itens = l.map((x, i) => h('div', { class: 'v1m-item', role: 'button', tabindex: '0', 'data-macro': i, onClick: () => abrir(i), onKeydown: (e) => { if (e.target === itens[i] && ['Enter', ' '].includes(e.key)) { e.preventDefault(); abrir(i); } } }));
  const abrir = (i) => { if (i !== atual) { parar(); atual = i; redesenhar(); } };
  function marcar() {
    itens.forEach((el, i) => {
      const x = rascunhos[i] ?? l[i], tem = !!x?.acoes.length;
      el.className = 'v1m-item' + (i === atual ? ' on' : '') + (tem ? '' : ' vazio');
      el.replaceChildren(h('b', {}, `M${i + 1}`), h('span', { class: 'v1m-nome' }, x?.nome || (tem ? 'Sem nome' : 'Vazio')), ...(rascunhos[i] ? [h('span', { class: 'v1m-novo', title: 'Ainda não salvo' }, '●')] : []), ...usam.filter((k) => onde.get(k) === i).map(etiqueta));
    });
  }
  const fora = usam.filter((k) => onde.get(k) < 0);
  const lista = h('div', { class: 'card v1m-lista' }, h('h3', {}, 'Macros'), h('p', { class: 'muted small' }, 'Clique para editar. Arraste até a tecla para usar.'), itens,
    fora.length ? h('div', { class: 'warn small v1m-fora' }, h('span', {}, 'Macro gravado fora deste navegador, sem conteúdo para mostrar:'), fora.map(etiqueta)) : null,
    h('p', { class: 'muted small v1m-pe' }, `${usam.length} de ${MACROS} teclas com macro neste perfil`));

  // ---- sequência gravada ----
  const conta = h('span', { class: 'muted small' }), linha = h('div', { class: 'v1m-linha' });
  const num = (v, min, max, f, attrs = {}) => h('input', { type: 'number', class: 'num', min, max, value: v, ...attrs, onChange: (e) => { const x = Math.min(max, Math.max(min, Math.round(+e.target.value) || min)); e.target.value = x; f(x); } });
  function sequencia() {
    const a = m().acoes;
    conta.textContent = `${a.length} de ${ACOES} ações`;
    linha.replaceChildren(...(a.length ? a.flatMap((x, i) => [
      ...(i ? [h('label', { class: 'v1m-ms' }, num(x.tempo, 0, 4095, (v) => edita((r) => { r.acoes[i].tempo = v; }), { 'aria-label': 'Tempo antes desta ação' }), 'ms')] : []),
      h('button', { class: 'v1m-acao', title: 'Tirar da sequência', onClick: () => { edita((r) => { r.acoes.splice(i, 1); if (r.acoes[0]) r.acoes[0].tempo = 0; }); sequencia(); } }, h('span', { class: x.aperta ? 'down' : 'up' }, x.aperta ? '↓' : '↑'), keyName(x.tecla)),
    ]) : [h('p', { class: 'muted' }, 'Clique em Gravar e pressione as teclas no seu teclado.')]));
    linha.scrollTop = linha.scrollHeight;
  }
  let antes = 0;
  const ouvir = (e) => {
    if (!linha.isConnected) return parar();
    const c = codeToHid(e.code); if (!c) return;
    e.preventDefault(); e.stopPropagation();
    if (e.repeat) return;
    if (m().acoes.length >= ACOES) { parar(); return alert(`Um macro tem no máximo ${ACOES} ações.`); }
    const agora = performance.now();
    edita((r) => r.acoes.push({ tecla: c, tempo: r.acoes.length && antes ? Math.min(4095, Math.round(agora - antes)) : 0, aperta: e.type === 'keydown' }));
    antes = agora; sequencia();
  };
  let gravando = false;
  const EVENTOS = ['keydown', 'keyup'];
  const bt = h('button', { class: 'v1m-gravar', onClick: () => { if (gravando) return parar(); bt.blur(); gravando = true; antes = 0; bt.textContent = '■ Parar'; bt.classList.add('danger'); linha.classList.add('v1m-rec'); EVENTOS.forEach((n) => window.addEventListener(n, ouvir, true)); } }, '● Gravar');
  parar = () => { if (!gravando) return; gravando = false; bt.textContent = '● Gravar'; bt.classList.remove('danger'); linha.classList.remove('v1m-rec'); EVENTOS.forEach((n) => window.removeEventListener(n, ouvir, true)); };

  const modos = MODOS.map((n, i) => h('button', { class: 'mode-opt', onClick: () => { edita((r) => { r.modo = i; }); pintarModo(); } }, n));
  const pintarModo = () => modos.forEach((b, i) => { b.classList.toggle('on', m().modo === i); b.setAttribute('aria-pressed', String(m().modo === i)); });
  const salvar = () => { parar(); const x = m(), i = atual; if (!pronto(x)) return; edita(() => {}); mudar(`salvar macro M${i + 1}: ${x.acoes.length} ações, modo ${x.modo}`, async () => { await confirmarRascunho(t, d, i); redesenhar(); }); };
  const apagar = () => {
    parar();
    const i = atual, teclas = usam.filter((k) => onde.get(k) === i);
    if (!l[i] && !rascunhos[i]) return;
    if (!confirm(teclas.length ? `Apagar o M${i + 1}? Ele também sai destas teclas: ${teclas.map(nomeTecla).join(', ')}.` : `Apagar o M${i + 1}?`)) return;
    mudar(`apagar macro M${i + 1}`, async () => { for (const k of teclas) await relerModos(t, d, await t.tirarAvancada(k, 'MACRO')); const n = listaMacros(t, d); n[i] = null; listaMacros(t, d, n); delete rascunhos[i]; redesenhar(); });
  };
  const x = m();
  const editor = h('div', { class: 'card v1m-editor' },
    h('div', { class: 'v1m-cab' }, h('h3', {}, `M${atual + 1}`), h('input', { type: 'text', maxlength: 24, value: x.nome, placeholder: 'Nome do macro', 'aria-label': 'Nome do macro', onInput: (e) => edita((r) => { r.nome = e.target.value; }) }), conta, h('span', { class: 'v1m-vao' }), bt, h('button', { class: 'ghost', onClick: () => { parar(); if (m().acoes.length) { edita((r) => { r.acoes = []; }); sequencia(); } } }, 'Limpar')),
    linha, h('p', { class: 'muted small' }, 'Clique no tempo para mudar, ou em uma tecla para tirar da sequência.'),
    h('h3', {}, 'Como executar'), h('div', { class: 'v1m-modos' }, modos),
    h('div', { class: 'v1m-reps' }, h('label', {}, 'Repetições ', num(x.vezes, 1, 65535, (v) => edita((r) => { r.vezes = v; }))), h('label', {}, 'Intervalo entre repetições ', num(x.intervalo, 0, 65535, (v) => edita((r) => { r.intervalo = v; })), ' ms')),
    h('div', { class: 'v1m-fim' }, h('button', { class: 'ghost', disabled: !l[atual] && !rascunhos[atual], onClick: apagar }, 'Apagar macro'), h('span', { class: 'v1m-vao' }),
      tecla ? h('button', { class: 'ghost', onClick: () => usarMacro(ctx, atual, tecla) }, `Usar na tecla ${nomeTecla(tecla)}`) : null, h('button', { onClick: salvar }, 'Salvar')));
  marcar(); sequencia(); pintarModo();
  return h('div', { class: 'v1m' }, lista, editor);
}
