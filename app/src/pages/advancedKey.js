// Teclas avançadas: SOCD, DKS, MPT, MT, TGL, END, RS e sticky keys
import { h, run, log, stepper, toggle } from '../ui.js';
import { createKeyboard, keyName } from '../keyboard.js';
import { pickKey, CATS_V10 } from '../keypicker.js';
import { loadAdvanced, passoCurso } from '../store.js';
import { painelSticky } from '../sticky.js';
import { modsSticky, ehSticky, conflitos, inativar, inativas, descreve } from '../conflitos.js';
import { lerAvancada, gravarMT, SEGURAR, ESPERA } from '../taphold.js';
import { rotulo, dicaTecla, resumoMT } from '../rotulo.js';
import { nomeSaida } from '../caracteres.js';
import { madcat, ligarChave } from '../chave.js';
import { gravarSOCD } from '../pares.js';
import { versaoPaws, TAPHOLD, STICKYKEYS, MODOSFN, PARES, ehModelo } from '../pawsluz.js';
import { fnNoToque } from '../modofn.js';
import { codeToHid } from '../hidcodes.js';

// número do modo no firmware
const MODE = { DKS: 1, MPT: 2, MT: 3, TGL: 4, END: 5, SOCD: 6, RS: 7, MDS: 8, TURBO: 9 };
const NAME = Object.fromEntries(Object.entries(MODE).map(([k, v]) => [v, k]));
const TABS = [
  ['SOCD', 'Duas teclas opostas (ex.: A e D): define qual delas vale quando as duas estão pressionadas.'],
  ['DKS', 'Até 4 teclas, cada uma ligada em pontos diferentes da descida e da subida.'],
  ['MPT', 'Até 3 teclas, uma para cada profundidade.'],
  ['MT', 'Um toque envia uma função, segurar envia outra e o toque duplo, uma terceira.'],
  ['TGL', 'Um toque mantém a tecla pressionada; outro toque solta.'],
  ['END', 'Uma tecla ao pressionar e outra ao soltar.'],
  ['RS', 'Entre duas teclas, vale a que estiver mais funda.'],
];
const STICKY = ['STICKY', '']; // vale para o modificador, não para uma tecla do desenho; só com a chave MadCat
let abrirSticky = false; // a chave remonta a tela: abre de novo nesta aba
const PAIR = ['SOCD', 'RS'];
const SOCD_MODES = ['A última pressionada vence', 'A primeira tecla tem prioridade', 'A segunda tecla tem prioridade', 'Nenhuma das duas é enviada'];
const RS_PARES = 'Entre duas teclas, vale a que estiver mais funda. Com as duas no fundo, as duas valem.';
const id = (k) => `${k.row}-${k.col}`;

export default {
  id: 'advancedKey',
  title: 'Teclas avançadas',
  async mount(root, { store }) {
    const { kb } = store;
    const codeAt = (k) => store.layers[0]?.[k.row]?.[k.col] ?? 0;
    const abas = madcat(STICKYKEYS) ? [...TABS, STICKY] : TABS;
    let sub = abrirSticky && abas.length > TABS.length ? TABS.length : 0;
    abrirSticky = false;
    let painel = null; // cartões do sticky, refeitos a cada vez que a aba abre
    let picks = []; // teclas físicas do formulário
    let form = null; // null = lista
    let adv = new Map();
    let busy = false;
    let versao = 0; // do firmware modificado
    const passo = await passoCurso();
    let curso = 3.4; // do switch da tecla escolhida, em mm
    const verCurso = async () => { // DKS e MPT vão até o fim do switch da tecla
      const [k] = picks;
      if (!k || !['DKS', 'MPT'].includes(type())) return;
      let max = 0;
      try { max = (await run('getPerformance', () => kb.getPerformance({ row: k.row, col: k.col })))?.axisRangeMax; } catch {}
      if (picks[0] !== k || (max || 3400) / 1000 === curso) return;
      curso = (max || 3400) / 1000;
      if (form) render();
    };
    let sticky = 0, emConflito = []; // modificadores com sticky ligado neste perfil; funções que já estavam gravadas e conflitam
    const type = () => abas[sub][0];

    const board = createKeyboard({
      label: (k) => rotulo(k),
      dica: (k) => dicaTecla(k, 0, !adv.has(id(k)) && ehSticky(codeAt(k), sticky)),
      badge: (k) => NAME[adv.get(id(k))?.mode] ?? (ehSticky(codeAt(k), sticky) ? 'Sticky' : ''),
      onClick: (k) => {
        if (busy || type() === 'STICKY') return;
        const max = PAIR.includes(type()) ? 2 : 1;
        if (picks.some((p) => id(p) === id(k))) picks = picks.filter((p) => id(p) !== id(k));
        else picks = max === 1 ? [k] : [...picks, k].slice(-2);
        const cur = picks.length === 1 && adv.get(id(picks[0]));
        if (cur && NAME[cur.mode] === type()) return edit(cur);
        form = picks.length ? blank() : null;
        render();
        verCurso();
      },
    });
    const content = h('div', { class: 'content' });
    const abrir = (i) => { sub = i; picks = []; form = null; painel = null; render(); };
    const btns = abas.map(([t], i) => h('button', { class: 'ghost', onClick: () => abrir(i) }, t === 'STICKY' ? 'Sticky keys' : t));
    const test = testArea();
    root.append(
      h('div', { class: 'panel top-panel' }, h('div', { class: 'left' }), board.el, h('div', { class: 'right' })),
      h('div', { class: 'panel adv-panel' }, h('div', { class: 'subtabs' }, btns), content, test.el),
    );
    content.append(h('p', { class: 'muted' }, 'Lendo teclas avançadas…'));
    try { adv = await loadAdvanced(); versao = await versaoPaws(); sticky = await modsSticky(); emConflito = await conflitos(sticky); } catch { content.replaceChildren(h('p', { class: 'warn' }, 'Não foi possível ler as teclas avançadas.')); return; }

    function blank() {
      const [a, b] = picks.map(codeAt);
      return {
        SOCD: { kcs: [a, b], delay: 0, socdMode: 0 }, RS: { kcs: [a, b], delay: 0 },
        DKS: { kcs: [a, 0, 0, 0], trps: [0x1f, 0, 0, 0], dbs: [1.5, 3] }, MPT: { kcs: [a, 0, 0], dbs: [0.5, 1.5, 2.5] },
        MT: { kcs: [a, 0], time: SEGURAR, duplo: 0, espera: ESPERA, outra: false }, TGL: { kcs: a, time: 200 }, END: { kcs: [a, 0], delay: 0 },
      }[type()];
    }
    function edit(item) {
      const d = structuredClone(item.data);
      if (NAME[item.mode] === 'MT') Object.assign(d, { duplo: d.duplo ?? 0, espera: d.espera ?? ESPERA, outra: !!d.outra });
      if (NAME[item.mode] === 'MPT') d.dbs = d.dbs.map((v) => v / 1000); // o SDK lê em µm e grava em mm
      picks = [board.keys.find((k) => id(k) === id(item))];
      if (d.row2 != null) picks.push(board.keys.find((k) => k.row === d.row2 && k.col === d.col2));
      picks = picks.filter(Boolean);
      form = d;
      render();
      verCurso();
    }

    // com o sticky keys ligado: END não vale em tecla nenhuma, e a tecla do modificador não aceita função avançada
    const bloqueio = () => {
      if (!sticky) return null;
      if (type() === 'END') return 'Para habilitar o END, desative o sticky keys.';
      const k = picks.find((p) => ehSticky(codeAt(p), sticky));
      return k ? `Para habilitar o ${type()} no ${keyName(codeAt(k))}, desative o sticky keys do ${keyName(codeAt(k))}.` : null;
    };
    const irAoSticky = () => h('button', { class: 'ghost small-btn', onClick: () => {
      if (abas.includes(STICKY)) return abrir(TABS.length);
      abrirSticky = true; ligarChave(); // a aba do sticky só aparece com a chave ligada
    } }, 'Abrir sticky keys');
    const faixa = (texto, ...bts) => h('div', { class: 'warn conflito' }, h('span', {}, texto), ...bts);
    // o sticky mudou no teclado: etiquetas, conflitos e END travado acompanham
    async function mudouSticky(m) {
      const antes = sticky;
      sticky = m; board.refresh();
      const c = await conflitos(m).catch(() => emConflito);
      if (m === antes && c.length === emConflito.length) return; // só o tempo mudou: não mexe na tela embaixo do mouse
      emConflito = c;
      render();
    }
    async function desativar() {
      if (busy) return;
      busy = true;
      try { await inativar(emConflito); } catch (e) { log('✗ ' + (e?.message || e)); }
      emConflito = await conflitos(sticky).catch(() => emConflito); busy = false; abrir(sub);
    }

    function render() {
      const trava = bloqueio(), paradas = sticky ? inativas() : [];
      btns.forEach((b, i) => { b.classList.toggle('on', i === sub); b.classList.toggle('travado', !!sticky && abas[i][0] === 'END'); });
      board.select((k) => picks.some((p) => id(p) === id(k)));
      board.refresh();
      if (type() === 'STICKY') {
        painel ??= painelSticky(mudouSticky);
        content.replaceChildren(emConflito.length ? faixa(`O sticky keys está ativo e conflita com: ${emConflito.map(descreve).join(', ')}.`, h('button', { class: 'small-btn', onClick: desativar }, 'Deixar inativo')) : '', painel);
        return;
      }
      const list = [...adv.values()].filter((x) => NAME[x.mode] === type());
      const seen = new Set();
      const rows = list.filter((x) => {
        if (seen.has(id(x))) return false;
        if (PAIR.includes(type())) seen.add(`${x.data.row2}-${x.data.col2}`);
        return true;
      });
      content.replaceChildren(
        h('p', { class: 'muted' }, type() === 'MT' && !madcat(TAPHOLD) ? 'Um toque envia uma função e segurar envia outra.' : type() === 'RS' && madcat(PARES) ? RS_PARES : TABS[sub][1]),
        emConflito.length ? faixa(`O sticky keys está ativo e conflita com: ${emConflito.map(descreve).join(', ')}.`, h('button', { class: 'small-btn', onClick: desativar }, 'Deixar inativo'), irAoSticky()) : '',
        paradas.length ? faixa(`Inativo por causa do sticky keys: ${paradas.map(descreve).join(', ')}. Para habilitar, desative o sticky keys.`, irAoSticky()) : '',
        trava ? faixa(trava, irAoSticky()) : !form ? h('div', { class: 'add-adv' }, PAIR.includes(type()) ? 'Clique em duas teclas no teclado acima para criar o par' : 'Clique em uma tecla no teclado acima para configurar') : editor(),
        rows.length ? h('div', { class: 'adv-list' }, rows.map((x) => h('div', { class: 'adv-item' }, h('b', {}, summary(x)),
          h('button', { class: 'ghost small-btn', onClick: () => edit(x) }, 'Editar'),
          h('button', { class: 'ghost small-btn', onClick: () => remove(x) }, 'Excluir')))) : '',
      );
    }
    const at = (r, c) => keyName(store.layers[0]?.[r]?.[c]);
    const summary = (x) => (PAIR.includes(NAME[x.mode]) ? `${at(x.row, x.col)} ↔ ${at(x.data.row2, x.data.col2)}`
      : x.mode === MODE.MT ? resumoMT(x.data) // o desenho já mostra a tecla pelo toque
      : `${at(x.row, x.col)}: ${[x.data.kcs].flat().filter(Boolean).map(keyName).join(' / ')}`);

    // ---- formulário ----
    const slot = (label, get, set) => h('div', { class: 'slot' }, h('span', { class: 'muted small' }, label),
      h('button', { class: 'ghost', onClick: async () => { const c = await pickKey({ title: label }); if (c != null) { set(c); render(); } } }, get() ? keyName(get()) : 'Escolher'));
    const kc = (i, label) => slot(label, () => form.kcs[i], (c) => (form.kcs[i] = c));
    const ms = (label, f, max = 1000) => stepper({ label, min: 0, max, step: 10, value: form[f], unit: 'ms', onChange: (v) => (form[f] = v) });
    const mm = (label, i) => stepper({ label, min: 0.1, max: curso, step: passo, value: form.dbs[i], unit: 'mm', onChange: (v) => (form.dbs[i] = v) });

    function editor() {
      const t = type();
      if (PAIR.includes(t) && picks.length < 2) return h('div', { class: 'add-adv' }, `${rotulo(picks[0])} escolhida. Clique na segunda tecla.`);
      const other = picks.map((p) => adv.get(id(p))).find((x) => x && NAME[x.mode] !== t);
      const box = h('div', { class: 'adv-form' });
      if (other) box.append(h('p', { class: 'warn' }, `Esta tecla já usa ${NAME[other.mode]}. Salvar substitui a função atual.`));
      if (PAIR.includes(t)) {
        box.append(h('div', { class: 'slots' }, kc(0, 'Primeira tecla'), kc(1, 'Segunda tecla')));
        if (t === 'SOCD') box.append(h('div', { class: 'grid-btns' }, SOCD_MODES.map((n, i) => h('div', { class: 'mode-opt' + (form.socdMode === i ? ' on' : ''), onClick: () => { form.socdMode = i; render(); } }, n))));
        if (t === 'SOCD' && madcat(PARES)) box.append(toggle({ label: 'As duas valem quando chegam ao fundo', value: !!form.fundo, onChange: (v) => (form.fundo = v) }),
          h('p', { class: 'muted small' }, 'Alguns jogos proíbem SOCD, como o Counter-Strike 2. Confira a regra antes de jogar.'));
        if (!ehModelo()) box.append(ms('Atraso', 'delay')); // o firmware do MK60, de fábrica ou nosso, guarda este atraso e não o usa
      }
      if (t === 'MT') box.append(...tapHold().filter(Boolean));
      if (t === 'TGL') box.append(h('div', { class: 'slots' }, slot('Tecla', () => form.kcs, (c) => (form.kcs = c))), ms('Tempo', 'time'));
      if (t === 'END') box.append(h('div', { class: 'slots' }, kc(0, 'Ao pressionar'), kc(1, 'Ao soltar')), ms('Atraso', 'delay'));
      if (t === 'MPT') box.append(h('div', { class: 'slots' }, [0, 1, 2].map((i) => h('div', {}, kc(i, `Ponto ${i + 1}`), mm('Profundidade', i)))));
      if (t === 'DKS') box.append(dks());
      box.append(h('div', { class: 'row tight' }, h('button', { onClick: save }, 'Salvar'), h('button', { class: 'ghost', onClick: () => { picks = []; form = null; render(); } }, 'Cancelar')));
      return box;
    }
    // tap/hold: com o firmware v10, qualquer código, toque duplo e a opção "outra tecla"; sem ele, o MT de fábrica
    function tapHold() {
      const v10 = versao >= 10 && madcat(TAPHOLD);
      const nao = (camada) => (c) => c === 0 || c === 1 || c === 0xf200 || (!camada && c >= 0xf100 && c < 0xf200) || (c >= 0x4600 && c < 0x5000); // Reset e mover o cursor ficam de fora
      // no toque, a Fn só pode ser one-shot ou toggle (momentary não funciona ali); no segurar e no toque duplo, só momentary
      const modos = v10 && madcat(MODOSFN), fnToque = fnNoToque(form.kcs[0]);
      const vaga = (label, get, set, camada) => h('div', { class: 'slot' }, h('span', { class: 'muted small' }, label),
        h('button', { class: 'ghost', onClick: async () => {
          const c = await pickKey(v10 ? { title: label, cats: camada || modos ? CATS_V10 : CATS_V10.filter(([k]) => k !== 'special'), fora: nao(camada), listas: camada ? {} : { special: [0xf111, 0xf112, 0xf113, 0xf121, 0xf122, 0xf123] } } : { title: label, cats: [['basic', 'Básico']] });
          if (c != null) { set(c); render(); }
        } }, get() ? nomeSaida(get()) : 'Nenhuma'));
      const duplo = [vaga('Toque duplo', () => form.duplo, (c) => (form.duplo = c), true)];
      const tempos = [ms('Tempo para contar como segurar', 'time')];
      if (form.duplo) tempos.push(ms('Espera pelo segundo toque', 'espera'), // mesma régua do tempo de segurar: valores iguais ficam no mesmo ponto
        h('p', { class: 'muted small' }, 'O toque simples só sai depois dessa espera, ou assim que você apertar outra tecla.'));
      if (!v10) return [h('div', { class: 'slots' }, vaga('Ao tocar', () => form.kcs[0], (c) => (form.kcs[0] = c)), vaga('Ao segurar', () => form.kcs[1], (c) => (form.kcs[1] = c))), tempos[0],
        madcat(TAPHOLD) && h('p', { class: 'warn small' }, 'Caracteres como ( e {, atalhos, camada Fn, perfis, macros e toque duplo precisam do firmware modificado v10.')];
      return [h('div', { class: 'slots' }, vaga('Ao tocar', () => form.kcs[0], (c) => { form.kcs[0] = c; if (fnNoToque(c)) form.duplo = 0; }), vaga('Ao segurar', () => form.kcs[1], (c) => (form.kcs[1] = c), true), fnToque ? null : duplo), ...tempos,
        fnToque && h('p', { class: 'muted small' }, `Esta tecla liga a Fn${fnToque.n} no toque. Na camada Fn${fnToque.n}, a posição dela fica reservada para voltar.`),
        toggle({ label: 'Apertar outra tecla no meio também conta como segurar', value: form.outra, onChange: (v) => (form.outra = v) }),
        h('p', { class: 'muted small' }, 'Ligue em letras e quando segurar for Shift, Ctrl ou Fn: evita erros digitando rápido.')];
    }
    // trps: 8 bits por tecla. 0–3 = descendo, 4–7 = subindo
    function dks() {
      const cell = (i, bit) => h('button', { class: 'dks-cell' + ((form.trps[i] >> bit) & 1 ? ' on' : ''), title: `${bit < 4 ? 'Descendo' : 'Subindo'}, ponto ${(bit % 4) + 1}`, onClick: () => { form.trps[i] ^= 1 << bit; render(); } });
      return h('div', {},
        h('div', { class: 'dks' }, h('span'), h('span', { class: 'dks-h' }, 'Descendo'), h('span', { class: 'dks-h' }, 'Subindo'),
          [0, 1, 2, 3].map((i) => [kc(i, `Tecla ${i + 1}`), ...Array.from({ length: 8 }, (_, b) => cell(i, b))]).flat()),
        h('div', { class: 'slots' }, mm('Início do curso', 0), mm('Fim do curso', 1)));
    }

    // ---- gravação ----
    const reread = async (k) => {
      const r = await lerAvancada(k);
      r?.mode ? adv.set(id(k), r) : adv.delete(id(k));
      return r;
    };
    const clear = async (k) => { await run('setHigherKeyNONE', () => kb.setHigherKeyNONE({ row: k.row, col: k.col, mode: 'NONE', data: { mode: 0 } })); await reread(k); };
    const partner = (x) => (x && PAIR.includes(NAME[x.mode]) ? { row: x.data.row2, col: x.data.col2 } : null);

    async function save() {
      if (busy) return;
      const t = type(), [a, b] = picks, first = Array.isArray(form.kcs) ? form.kcs : [form.kcs];
      if (t === 'MT' ? !form.kcs[0] || !(form.kcs[1] || form.duplo) : PAIR.includes(t) ? first.slice(0, 2).some((c) => !c) : !first.some(Boolean)) return log('Escolha todas as teclas antes de salvar.');
      busy = true;
      sticky = await modsSticky();
      if (bloqueio()) { busy = false; log(bloqueio()); return render(); }
      try {
        // desfaz pares antigos que ficariam pela metade
        for (const p of picks) { const o = partner(adv.get(id(p))); if (o && !picks.some((q) => id(q) === id(o))) await clear(o); }
        const pos = { row: a.row, col: a.col };
        if (t === 'SOCD') {
          await gravarSOCD({ ...pos, row2: b.row, col2: b.col, kcs: form.kcs, delay: form.delay, socdMode: form.socdMode, fundo: !!form.fundo });
        } else if (t === 'MT') await gravarMT({ ...pos, data: form });
        else {
          const data = t === 'RS' ? { ...form, row2: b.row, col2: b.col } : form;
          await run(`setHigherKey${t}`, () => kb[`setHigherKey${t}`]({ ...pos, mode: t, data }));
        }
        let ok = true;
        for (const p of picks) ok = (await reread(p))?.mode === MODE[t] && ok;
        log(ok ? `${t} salvo em ${picks.map((p) => rotulo(p)).join(' e ')}.` : `O teclado não confirmou o ${t}. Tente de novo.`);
        if (ok) { picks = []; form = null; }
      } catch (e) { log(`${t} não foi salvo:`, String(e?.message || e)); } finally { busy = false; }
      render();
    }
    async function remove(x) {
      if (busy) return;
      busy = true;
      try { const o = partner(x); await clear(x); if (o) await clear(o); emConflito = await conflitos(sticky); log('Tecla avançada excluída.'); } catch {} finally { busy = false; }
      picks = []; form = null;
      render();
    }
    render();
  },
};

// mostra o que o computador recebe, para conferir as teclas avançadas
function testArea() {
  const out = h('div', { class: 'test-area', tabindex: 0 }, h('span', { class: 'muted small' }, 'Clique aqui e pressione as teclas.'));
  let last = 0;
  const onKey = (e) => {
    e.preventDefault();
    if (e.repeat) return;
    const now = window.performance.now(), down = e.type === 'keydown';
    if (!last) out.replaceChildren();
    out.prepend(h('div', { class: 'act' }, h('span', { class: down ? 'down' : 'up' }, down ? '↓' : '↑'), h('b', {}, keyName(codeToHid(e.code)) || e.code), h('span', { class: 'muted' }, last ? `+${Math.round(now - last)} ms` : '')));
    while (out.children.length > 40) out.lastChild.remove();
    last = now;
  };
  out.addEventListener('keydown', onKey);
  out.addEventListener('keyup', onKey);
  return {
    el: h('div', { class: 'card' }, h('div', { class: 'picker-head' }, h('h3', {}, 'Teste'), h('button', { class: 'ghost small-btn', onClick: () => { out.replaceChildren(); last = 0; } }, 'Limpar')), out),
  };
}
