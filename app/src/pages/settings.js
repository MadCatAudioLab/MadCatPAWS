// Configurações — mesma organização da tela /settings oficial:
// firmware | restaurar padrão de fábrica | tempo de repouso da luz | taxa de polling
import { h, run, log, toggle } from '../ui.js';
import { idiomaApp } from '../i18n.js';
import { outroModelo, marcadoPaws } from '../pawsluz.js';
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
      painelSkill(rerender),
      h('div', { class: 'panel row' },
        h('label', { class: 'sel-pill' }, 'Repouso da luz:', sleepSel),
        h('label', { class: 'sel-pill' }, 'Taxa de polling:', rateSel),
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

// skill para preparar o firmware (o app nunca distribui .bin) e resumo do projeto, para baixar
function painelSkill(rerender) {
  const PASSOS = [
    'Baixe a skill e adicione às skills do seu Claude, nas configurações dele.',
    'Consiga o .bin oficial do seu teclado, na versão que ele usa.',
    'Envie o .bin ao Claude e peça: "use a skill madcatpaws-firmware neste arquivo".',
    'Grave aqui em cima o arquivo que ele devolver. Guarde o oficial para voltar.',
  ];
  const baixar = (arq) => { const a = h('a', { href: `./${arq}`, download: arq }); a.click(); };
  return h('div', { class: 'panel painel-skill' }, h('h3', {}, 'Firmware modificado para o seu teclado'),
    h('p', { class: 'muted' }, 'O app não distribui firmware. Com esta skill, o seu Claude prepara o arquivo a partir do firmware oficial que você tem.'),
    h('ol', {}, PASSOS.map((t) => h('li', {}, t))),
    h('p', { class: 'warn small' }, 'MK60 com a 2.0.5.0: pronto. Luzes, teclas de mouse e sticky keys já foram aprovados no teclado; o tap/hold avançado ainda está em teste. Outros modelos e versões: o Claude precisa adaptar o código, e isso ainda não foi provado em nenhum teclado de verdade.'),
    h('div', { class: 'acoes' },
      h('button', { onClick: () => baixar('madcatpaws-firmware.skill') }, icon('Download'), 'Baixar a skill'),
      h('button', { class: 'ghost', onClick: () => baixar(idiomaApp() === 'en' ? 'MadCatPAWS-summary.md' : 'MadCatPAWS-resumo.md') }, icon('Download'), 'Baixar o resumo do projeto')),
    outroModelo() ? h('div', { class: 'outro-modelo' }, toggle({ label: 'Este teclado usa um firmware MadCatPAWS', value: marcadoPaws(), onChange: (v) => { marcadoPaws(v); rerender(); } }),
      h('p', { class: 'muted small' }, 'Ligue só depois de gravar um firmware modificado neste modelo. Libera as telas das funções novas.')) : null);
}
