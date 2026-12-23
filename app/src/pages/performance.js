// Performance — mesma organização da tela /performance oficial:
// teclado com o curso de cada tecla, ações (WASD / Selecionar tudo / Inverter / Cancelar)
// e sub-abas: Trigger, Dead Zone, Axis, Calibration, Travel Test.
import { h, run, log, toggle, stepper } from '../ui.js';
import { createKeyboard, keyName } from '../keyboard.js';
import { icon } from '../icons.js';
import { switchArt } from '../switchart.js';
import { graficoCurso } from '../graficocurso.js';
import { switchVivo } from '../switchvivo.js';
import { savedSwitches, pasteSwitches, savedNames, saveName } from '../switches.js';

const WASD = [26, 4, 22, 7];
const SUBTABS = [
  ['trigger', 'Trigger'],
  ['deadzone', 'Dead Zone'],
  ['axis', 'Axis'],
  ['calibration', 'Calibration'],
  ['travel', 'Travel Test'],
];

export default {
  id: 'performance',
  title: 'Performance',
  async mount(root, { store }) {
    const { kb } = store;
    const layer0 = store.layers[0];
    const perf = new Map(); // "r-c" -> dados de performance
    const id = (k) => `${k.row}-${k.col}`;
    let minTravel = 0.01;
    try { minTravel = Number((await run('getRtPrecision', () => kb.getRtPrecision())).min) || 0.01; } catch {}
    const maxOf = (p) => (p?.axisRangeMax ? p.axisRangeMax / 1000 : 3.4); // curso do switch da tecla
    let sub = 'trigger';
    let sel = [];
    let axes = []; // lista de switches guardada no teclado (vazia nos modelos que usam a lista on-line)
    try { axes = (await run('getAxisList', () => kb.getAxisList())).list || []; } catch {}
    let switches = savedSwitches(), names = savedNames(), swQuery = ''; // lista colada e nomes dados pelo usuário
    let live = null; // leitura contínua em andamento (Calibration / Travel Test)
    const depth = new Map(), peak = new Map(), calib = new Map(), adc = new Map(), down = new Set();
    const grafico = graficoCurso(), vivo = switchVivo();
    let atual = null; // tecla mostrada no Travel Test
    vivo.limpar();

    const board = createKeyboard({
      selectable: true,
      label: (k) => keyName(layer0?.[k.row]?.[k.col]),
      badge: (k) => {
        const p = perf.get(id(k));
        if (!p) return '';
        if (sub === 'travel') return depth.get(id(k)) > 0.05 ? depth.get(id(k)).toFixed(2) : '';
        if (sub === 'calibration') return '';
        if (sub === 'axis') return String(axes.length ? axes[p.axis] ?? p.axis : switchOf(p.axisV2Id)?.name ?? p.axisV2Id ?? '');
        return p.mode === 1 ? 'RT' : fmt(p.normalPress);
      },
      color: (k) => (sub === 'travel' && down.has(id(k)) ? '#2f6bff' : null),
      info: (k) => {
        const c = sub === 'calibration' ? calib.get(id(k)) : null;
        return c == null ? null : { topo: c === 2 ? 'Calibrada' : 'A calibrar', pe: adc.get(id(k)) ?? '', classe: c === 2 ? 'cal-sim' : 'cal-nao' };
      },
      onSelect: (keys) => { sel = keys; renderSub(); },
    });

    const rows = [...new Set(board.keys.map((k) => k.row))];
    const active = board.keys.filter((k) => layer0?.[k.row]?.[k.col]);

    const actions = [
      ['WASD', 'Keyboard', () => board.select((k) => WASD.includes(layer0?.[k.row]?.[k.col]))],
      ['Selecionar tudo', 'Check', () => board.select(() => true)],
      ['Inverter', 'RotateCcw', () => { const s = new Set(board.selected().map(id)); board.select((k) => !s.has(id(k))); }],
      ['Cancelar', 'RotateCcw', () => board.select(() => false)],
    ];

    const tabBtns = SUBTABS.map(([key, label]) =>
      h('button', { class: 'ghost' + (key === sub ? ' on' : ''), onClick: async () => { await stopLive(); sub = key; board.refresh(); tabBtns.forEach((b, i) => b.classList.toggle('on', SUBTABS[i][0] === sub)); renderSub(); } }, label),
    );
    const content = h('div', { class: 'content' });

    root.append(
      h('div', { class: 'panel top-panel' },
        h('div', { class: 'left' }),
        board.el,
        h('div', { class: 'right' }, actions.map(([t, ic, fn]) => h('button', { class: 'ghost side-btn', onClick: fn }, icon(ic), t))),
      ),
      h('div', { class: 'panel bottom-panel' }, h('div', { class: 'subtabs' }, tabBtns), content),
    );

    // lê performance de todas as teclas
    content.append(h('p', { class: 'muted' }, 'Lendo configurações das teclas…'));
    for (const k of board.keys) {
      if (!board.el.isConnected) return; // tela trocada (ex.: Fn + número): para de ler
      if (!layer0?.[k.row]?.[k.col]) continue;
      try { perf.set(id(k), await run('getPerformance', () => kb.getPerformance({ row: k.row, col: k.col }))); } catch {}
    }
    board.refresh();
    renderSub();
    if (!board.el.isConnected) return stopLive();
    return () => stopLive();

    async function apply(patch) {
      if (!sel.length) return log('Selecione uma ou mais teclas.');
      for (const k of sel) {
        const p = perf.get(id(k));
        if (!p) continue;
        Object.assign(p, patch);
        try { await run('setPerformance', () => kb.setPerformance({ ...p, calibrate: 0, row: k.row, col: k.col })); } catch {}
      }
      board.refresh();
    }

    function renderSub() {
      const first = sel.length ? perf.get(id(sel[sel.length - 1])) : null;
      content.replaceChildren();
      if (!sel.length) content.append(h('p', { class: 'muted center' }, 'Selecione teclas no teclado acima (clique ou arraste).'));
      const MAX = maxOf(first);
      if (sub === 'trigger') {
        const rt = first?.mode === 1;
        const box = h('div', { class: 'trigger' },
          h('div', { class: 'rt-head' }, toggle({ label: 'Rapid Trigger (RT)', value: rt, onChange: async (v) => { await apply({ mode: v ? 1 : 0 }); renderSub(); } })),
        );
        if (!rt) {
          box.append(h('div', { class: 'row-center' },
            stepper({ label: 'Curso de acionamento', min: minTravel, max: MAX, step: 0.01, value: first?.normalPress ?? 1.8, unit: 'mm', vertical: true, onChange: (v) => apply({ mode: 0, normalPress: v }) })));
        } else {
          box.append(h('div', { class: 'row-center' },
            stepper({ label: 'Primeiro acionamento', min: minTravel, max: MAX, step: 0.01, value: first?.rtFirstTouch ?? 0.5, unit: 'mm', vertical: true, onChange: (v) => apply({ mode: 1, rtFirstTouch: v }) }),
            stepper({ label: 'Sensibilidade ao pressionar', min: minTravel, max: MAX, step: 0.01, value: first?.rtPress ?? 0.3, unit: 'mm', vertical: true, onChange: (v) => apply({ mode: 1, rtPress: v }) }),
            stepper({ label: 'Sensibilidade ao soltar', min: minTravel, max: MAX, step: 0.01, value: first?.rtRelease ?? 0.3, unit: 'mm', vertical: true, onChange: (v) => apply({ mode: 1, rtRelease: v }) }),
          ));
        }
        content.append(box);
      } else if (sub === 'deadzone') {
        content.append(h('div', { class: 'row-center' },
          stepper({ label: 'Zona morta ao pressionar', min: 0, max: 1, step: 0.01, value: first?.pressDeadStroke ?? 0, unit: 'mm', vertical: true, onChange: (v) => apply({ pressDeadStroke: v }) }),
          stepper({ label: 'Zona morta ao soltar', min: 0, max: 1, step: 0.01, value: first?.releaseDeadStroke ?? 0, unit: 'mm', vertical: true, onChange: (v) => apply({ releaseDeadStroke: v }) }),
        ));
      } else {
        ({ axis: renderAxis, calibration: renderCalibration, travel: renderTravel })[sub](first);
      }
    }

    // ---- Axis: tipo de switch de cada tecla ----
    function renderAxis(first) {
      if (axes.length) {
        content.append(h('div', { class: 'keygrid' }, axes.map((ax, i) =>
          h('button', { class: 'keybtn' + (first?.axis === i ? ' on' : ''), disabled: !sel.length, onClick: async () => { await apply({ axis: i }); renderSub(); } }, `Switch ${ax}`))));
        return;
      }
      const inUse = new Map();
      for (const p of perf.values()) if (p.axisV2Id) inUse.set(p.axisV2Id, p);
      const card = (x) => h('button', { class: 'card axis' + (first?.axisV2Id === x.axisV2Id ? ' on' : ''), disabled: !sel.length, 'data-switch': x.axisV2Id, onClick: () => applySwitch(x) },
        switchArt(x.color || switchOf(x.axisV2Id)?.color),
        h('span', { class: 'sw-text' }, h('b', {}, x.name || switchOf(x.axisV2Id)?.name || `Switch ${x.axisV2Id}`), h('span', { class: 'muted' }, [x.zh || switchOf(x.axisV2Id)?.zh, `${(x.axisRangeMax / 1000).toFixed(2)} mm`].filter(Boolean).join(' · '))));
      const list = h('div', {});
      const fill = () => {
        const q = swQuery.trim().toLowerCase();
        const groups = groupsAll().map((b) => ({ ...b, items: b.items.filter((x) => q.split(/\s+/).every((w) => `${b.brand} ${x.name} ${x.zh || ''}`.toLowerCase().includes(w))) })).filter((b) => b.items.length);
        list.replaceChildren(...groups.flatMap((b) => [h('h3', { class: 'sw-brand' }, b.brand), h('div', { class: 'sw-grid' }, b.items.map(card))]));
        if (groupsAll().length && !groups.length) list.append(h('p', { class: 'muted' }, 'Nenhum switch com esse nome.'));
      };
      const search = h('input', { type: 'text', placeholder: 'Buscar switch', value: swQuery });
      search.addEventListener('input', () => { swQuery = search.value; fill(); });
      content.append(
        h('div', { class: 'picker-head' }, h('h3', {}, 'Em uso neste teclado'), h('div', { class: 'row tight' }, first ? h('button', { class: 'ghost small-btn', onClick: () => rename(first) }, 'Dar nome ao switch') : '', h('button', { class: 'ghost small-btn', onClick: async () => { const l = await pasteSwitches(); if (l) { switches = l; log(`Lista de switches: ${l.reduce((n, b) => n + b.items.length, 0)} modelos.`); board.refresh(); renderSub(); } } }, switches ? 'Atualizar lista' : 'Colar lista'))),
        h('div', { class: 'sw-grid' }, [...inUse.values()].map((p) => card({ axisV2Id: p.axisV2Id, axisRangeMax: p.axisRangeMax, axisCoefficient: p.axisCoefficient, color: switchOf(p.axisV2Id)?.color }))),
        !groupsAll().length ? h('p', { class: 'muted' }, 'O teclado só informa o número do switch. Para ver nomes e outros modelos, cole a lista do site oficial ou dê um nome ao switch da tecla selecionada.') : '',
        switches?.some((b) => b.items.some((x) => x.zh)) ? h('p', { class: 'muted small' }, '* Nome traduzido do chinês: não encontramos o switch à venda com esse nome.') : '',
        groupsAll().length ? h('div', { class: 'picker-head sw-head' }, h('h3', {}, 'Todos os switches'), search) : '',
        list);
      fill();
    }
    function groupsAll() {
      const mine = Object.values(names);
      return [...(mine.length ? [{ brand: 'Meus switches', items: mine }] : []), ...(switches || [])];
    }
    function switchOf(v2id) {
      const known = switches?.flatMap((b) => b.items).find((x) => x.axisV2Id === v2id);
      return names[v2id] ? { ...known, ...names[v2id] } : known;
    }
    function rename(p) {
      const name = prompt(`Nome do switch ${p.axisV2Id} (vazio apaga):`, names[p.axisV2Id]?.name ?? '');
      if (name == null) return;
      names = saveName(p, name.trim().slice(0, 40));
      board.refresh();
      renderSub();
    }
    // troca o switch das teclas selecionadas e confere lendo de volta
    async function applySwitch({ axisV2Id, axisRangeMax, axisCoefficient, name }) {
      const max = axisRangeMax / 1000;
      let fail = 0;
      for (const k of [...sel]) {
        const p = perf.get(id(k));
        if (!p) continue;
        const want = { ...p, axisV2Id, axisRangeMax, axisCoefficient };
        for (const f of ['normalPress', 'normalRelease', 'rtFirstTouch', 'rtPress', 'rtRelease']) want[f] = Math.min(want[f] ?? 0, max);
        try {
          await run('setPerformance', () => kb.setPerformance({ ...want, calibrate: 0, row: k.row, col: k.col }));
          const back = await run('getPerformance', () => kb.getPerformance({ row: k.row, col: k.col }));
          perf.set(id(k), back);
          if (back.axisV2Id !== axisV2Id) fail++;
        } catch { fail++; }
      }
      log(fail ? `O teclado não confirmou a troca em ${fail} tecla(s).` : `Switch ${name || axisV2Id} aplicado em ${sel.length} tecla(s). Calibre essas teclas na aba Calibration.`);
      board.refresh();
      renderSub();
    }

    // ---- leitura contínua ----
    // Ler e desenhar andam separados: o teclado é lido sem pausa e a tela é pintada no ritmo do monitor.
    // O curso de todas as linhas é lido em toda volta; os dados que mudam pouco (extra), só na linha da tecla em uso e em mais uma, em rodízio.
    function startLive({ curso, extra, linha, pintar, fim }) {
      const job = { on: true }, vivoAinda = () => job.on && board.el.isConnected && store.dev;
      const teclas = new Map(rows.map((r) => [r, active.filter((k) => k.row === r)]));
      const quadro = (t) => { if (!vivoAinda()) return; pintar(t); board.refresh(); requestAnimationFrame(quadro); };
      requestAnimationFrame(quadro);
      job.done = (async () => {
        let vez = 0;
        try {
          for (const r of rows) if (vivoAinda()) await extra(r, teclas.get(r));
          while (vivoAinda()) {
            for (const r of rows) { if (!job.on) break; curso(teclas.get(r), (await run('getRoute', () => kb.getRoute({ row: r }))).data); }
            const foco = linha(), outra = rows[vez++ % rows.length];
            if (job.on && foco != null) await extra(foco, teclas.get(foco));
            if (job.on && outra !== foco) await extra(outra, teclas.get(outra));
          }
        } catch (e) { log('✗ Leitura ao vivo: ' + (e?.message || e)); }
        job.on = false;
        try { await fim?.(); } catch {}
        if (live === job) live = null;
      })();
      live = job;
    }
    async function stopLive() { const job = live; if (!job) return; job.on = false; await job.done; }

    // ---- Calibration ----
    // O teclado responde, por tecla: 0 nunca calibrada, 1 calibrada antes, 2 calibrada desde que esta calibração começou.
    // Ao encerrar, ele mesmo salva as teclas em 2 (as outras ficam como estavam).
    function renderCalibration() {
      const on = !!live, n = () => active.filter((k) => calib.get(id(k)) === 2).length;
      const count = h('b', {}, `${n()} de ${active.length}`);
      const btn = h('button', { class: 'cal-btn' + (on ? ' danger' : ''), onClick: async () => {
        btn.disabled = true;
        if (live) {
          await stopLive();
          log(`Calibração encerrada: ${n()} tecla(s) calibrada(s).`);
          calib.clear(); adc.clear(); grafico.limpar(); board.refresh();
          return renderSub();
        }
        calib.clear(); adc.clear(); grafico.limpar();
        try { await run('calibrationStart', () => kb.calibrationStart()); }
        catch (e) { log('✗ Calibração: ' + (e?.message || e)); return renderSub(); }
        const mm = new Map(); let foco = null;
        startLive({
          curso: (keys, d) => { for (const k of keys) { const v = (d[k.col] || 0) / 1000; if (v > 0.05 && !(mm.get(k) > 0.05)) foco = k.row; mm.set(k, v); } },
          extra: async (row, keys) => {
            const st = (await run('getCalibrationStatus', () => kb.getCalibrationStatus({ row }))).data;
            const raw = (await run('getADCSample', () => kb.getADCSample({ row }))).data;
            for (const k of keys) { calib.set(id(k), st[k.col]); adc.set(id(k), raw[k.col]); }
          },
          linha: () => foco,
          pintar: () => {
            grafico.ponto(Math.max(0, ...mm.values())); // a tecla mais funda
            const el = content.querySelector('.live-box b'), t = `${n()} de ${active.length}`;
            if (el && el.textContent !== t) el.textContent = t;
          },
          fim: () => run('calibrationEnd', () => kb.calibrationEnd()),
        });
        renderSub();
      } }, on ? 'Parar calibração' : 'Iniciar calibração');
      content.replaceChildren(h('div', { class: 'live-box' },
        h('h3', {}, 'Calibração do teclado'), btn,
        h('p', { class: 'small' }, on ? ['Aperte cada tecla até o fundo e solte. ', h('span', { class: 'cal-azul' }, 'Azul'), ': ainda não calibrada. ', h('span', { class: 'cal-verde' }, 'Verde'), ': calibrada.']
          : 'Inicie sem nenhuma tecla apertada. Só as teclas que você apertar são recalibradas.'),
        on ? h('p', { class: 'muted small' }, 'Calibradas agora: ', count) : null,
        grafico.el));
    }

    // ---- Travel Test: o switch desenhado desce com a última tecla apertada ----
    function renderTravel() {
      const lista = h('div', { class: 'sv-lista' });
      const draw = () => {
        const ks = active.filter((k) => peak.get(id(k)) > 0), igual = ks.map((k) => id(k) + peak.get(id(k))).join() + '|' + (atual ? id(atual) : '');
        if (igual !== lista.igual) lista.igual = igual, lista.replaceChildren(...ks.map((k) => h('span', { class: 'sv-chip' + (atual === k ? ' on' : '') }, h('b', {}, keyName(layer0[k.row][k.col])), ` ${peak.get(id(k)).toFixed(2).replace('.', ',')}`)));
        lista.hidden = !ks.length;
        if (!atual) return;
        const p = perf.get(id(atual));
        if (p?.axisV2Id !== lista.sw) vivo.cor(switchOf(lista.sw = p?.axisV2Id)?.color || undefined);
        vivo.mostrar({ nome: keyName(layer0[atual.row][atual.col]), mm: depth.get(id(atual)) ?? 0, max: peak.get(id(atual)) ?? 0, ponto: p?.mode === 1 ? p.rtFirstTouch : p?.normalPress, apertada: down.has(id(atual)) });
      };
      const btn = h('button', { class: live ? 'danger' : '', onClick: async () => {
        btn.disabled = true;
        if (live) { await stopLive(); down.clear(); depth.clear(); board.refresh(); return renderSub(); }
        peak.clear(); atual = null; vivo.limpar();
        startLive({
          curso: (keys, d) => {
            for (const k of keys) {
              const v = (d[k.col] || 0) / 1000, antes = depth.get(id(k)) ?? 0;
              if (v > 0.05 && antes <= 0.05) atual = k; // a que acabou de ser apertada
              depth.set(id(k), v);
              if (v > 0.05) peak.set(id(k), Math.max(v, peak.get(id(k)) || 0));
            }
          },
          extra: async (row, keys) => {
            const { data } = await run('getKeyStatus', () => kb.getKeyStatus({ row }));
            for (const k of keys) data[k.col] ? down.add(id(k)) : down.delete(id(k));
          },
          linha: () => atual?.row,
          pintar: () => content.sv?.(),
        });
        renderSub();
      } }, live ? 'Parar teste' : 'Iniciar teste');
      vivo.cor(switchOf([...perf.values()][0]?.axisV2Id)?.color || undefined);
      content.sv = draw;
      content.replaceChildren(h('div', { class: 'live-box' }, btn, h('p', { class: 'muted small' }, live ? 'Aperte uma tecla devagar para ver a haste descer.' : 'Mostra o quanto cada tecla desce e onde ela aciona.')), vivo.el, lista);
      draw();
    }
  },
};

const fmt = (v) => (v == null ? '' : Number(v).toFixed(2).replace(/0$/, ''));
