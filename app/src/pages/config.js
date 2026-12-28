// Perfis (rota /config do webdriver oficial): lista de perfis com renomear e trocar
import { h, run, log } from '../ui.js';
import { icon } from '../icons.js';
import { NOTA_TODOS } from '../saida.js';
import { exportAll, exportConfig, importAll, importConfig } from '../configfile.js';

export default {
  id: 'config',
  title: 'Perfis',
  mount(root, { store, rerender }) {
    const { kb } = store;
    root.append(
      h('div', { class: 'cfg-layout' },
        h('div', { class: 'panel' },
          h('div', { class: 'picker-head' }, h('span', { class: 'muted' }, 'Personalize ou escolha um perfil'),
            h('div', { class: 'row' }, [h('button', { onClick: () => importConfig(rerender) }, 'Importar'), h('button', { onClick: exportConfig }, 'Exportar'), ...(store.configs.length > 1 ? [h('button', { title: NOTA_TODOS, onClick: () => importAll(rerender) }, 'Importar todos'), h('button', { title: NOTA_TODOS, onClick: () => exportAll(rerender) }, 'Exportar todos')] : [])])),
          h('div', { class: 'cards' }, store.configs.map((c, i) =>
            h('div', { class: 'card cfg-item' + (c.key === store.currentConfig ? ' on' : ''), onClick: (e) => { if (e.target.tagName !== 'BUTTON') window.__switchConfig(c.key); } },
              h('div', {}, h('div', { class: 'cfg-name' }, icon('Keyboard', 16), c.name),
                h('button', { class: 'small-btn', onClick: () => rename(i, c) }, 'Renomear')),
              c.key === store.currentConfig ? h('span', { class: 'pill' }, 'Atual') : null,
            ))),
          store.configs.length > 1 ? h('p', { class: 'muted small' }, NOTA_TODOS) : null,
        ),
        h('div', { class: 'panel center muted soon' }, icon('Keyboard', 28), h('b', {}, 'Em breve'), h('span', {}, 'Mais recursos em breve')),
      ),
    );
    async function rename(i, c) {
      const name = prompt('Novo nome do perfil:', c.name);
      if (!name) return;
      await run('setConfigName', () => kb.setConfigName(i, name.slice(0, 20)));
      c.name = name.slice(0, 20);
      log('Perfil renomeado:', c.name);
      rerender();
    }
  },
};
