// Configurações — mesma organização da tela /settings oficial:
// firmware | restaurar padrão de fábrica | tempo de repouso da luz | taxa de polling
import { h, run, log, toggle } from '../ui.js';
import { conteudoPatch } from '../chave.js';
import { ajustaJanela, mudarAjuste } from '../escala.js';
import { icon } from '../icons.js';
import { painelFirmware } from '../firmware.js';

const SLEEP = [[0, 'Nunca'], [1, '1 min'], [2, '2 min'], [3, '3 min'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [30, '30 min']];
const RATE_LABEL = (k) => k.replace(/^R/, '').replace(/K?Hz$/, (u) => ` ${u.replace('K', 'k')}`);

export default {
  id: 'settings',
  title: 'Configurações',
  async mount(root, { store, rerender }) {
    const { kb, info } = store;
    let sleep = null, rates = [], rate = null;
    try { sleep = await run('getLightingSleepTime', () => kb.getLightingSleepTime()); } catch {}
    try { rates = (await run('getRateOfReturnList', () => kb.getRateOfReturnList())).list; } catch {}
    try { rate = (await run('getRateOfReturn', () => kb.getRateOfReturn())).key; } catch {}

    const sleepSel = h('select', { onChange: async (e) => { await run('setLightingSleepTime', () => kb.setLightingSleepTime(+e.target.value)); log('Repouso:', e.target.value, 'min'); } },
      (SLEEP.some(([v]) => v === sleep) ? SLEEP : [...SLEEP, [sleep, `${sleep} min`]]).map(([v, t]) => h('option', { value: v, selected: v === sleep }, t)));
    const rateSel = h('select', { onChange: async (e) => { await run('setRateOfReturn', () => kb.setRateOfReturn(e.target.value)); log('Polling:', e.target.value); } },
      rates.map((k) => h('option', { value: k, selected: k === rate }, RATE_LABEL(k))));

    root.append(
      h('div', { class: 'cards two' },
        h('div', { class: 'card fw' }, h('div', {}, h('h3', {}, 'Firmware'), h('p', { class: 'muted' }, `Versão atual: ${info.appVersion ?? '—'}`)), h('div', { class: 'fw-icon' }, icon('Upload', 30))),
        h('div', { class: 'card fw' }, h('div', {}, h('h3', {}, 'Placa'), h('p', { class: 'muted' }, `PCB ${info.pcbVersion ?? '—'} · board ${info.boardId ?? '—'}`)), h('div', { class: 'fw-icon' }, icon('Cpu', 30))),
      ),
      h('div', { class: 'panel' },
        h('div', { class: 'center' }, h('button', { class: 'ghost', onClick: factory }, icon('RotateCcw'), 'Restaurar padrão de fábrica')),
      ),
      painelFirmware(),
      painelSkill(),
      h('div', { class: 'panel row' },
        h('label', { class: 'sel-pill' }, 'Repouso da luz:', sleepSel),
        h('label', { class: 'sel-pill' }, 'Taxa de polling:', rateSel),
        toggle({ label: 'Ajustar o tamanho do app à janela', value: ajustaJanela(), onChange: mudarAjuste }),
      ),
    );

    async function factory() {
      if (!confirm('Restaurar TUDO para o padrão de fábrica (layout, luz, performance, macros)?')) return;
      await run('GFSRestore', () => kb.GFSRestore('All'));
      log('Restaurado para o padrão de fábrica.');
      rerender();
    }
  },
};

// o mesmo guia que a chave MadCat abre quando falta o patch
const painelSkill = () => h('div', { class: 'panel painel-skill' }, h('h3', {}, 'Firmware modificado para o seu teclado'), conteudoPatch());
