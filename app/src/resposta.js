// Teste de resposta no teclado de verdade, fora do menu: ?resposta na URL. Só lê o teclado. Serve para comparar dois firmwares no mesmo computador.
// 1. Perguntas: tempo de ida e volta de milhares de leituras, uma por vez. Firmware mais lento = tempo maior.
// 2. Toques: do instante em que a tecla passa do ponto de acionamento (curso lido do teclado) até a letra chegar ao navegador.
import { store } from './store.js';
import { h, run, log } from './ui.js';

const N = 5000, TOQUES = 40, SALVO = 'resposta-resultados';
const ms = (v) => v.toFixed(2).replace('.', ',') + ' ms';
const quantil = (l, q) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const ler = () => { try { return JSON.parse(localStorage.getItem(SALVO)) || []; } catch { return []; } };

export function telaResposta(patch) {
  const nome = patch ? `${store.info.appVersion} + MadCatPAWS v${patch}` : `${store.info.appVersion} oficial`;
  let res = ler(), ocupado = false;
  const aviso = h('p', {}, ''), tabela = h('div', {});
  const linha = (r) => `${r.nome} | ${r.hora} | perguntas: metade até ${ms(r.p50)}, média ${ms(r.media)}, 99% até ${ms(r.p99)}${r.toque == null ? '' : ` | toque até a letra: ${ms(r.toque)} (${r.n} toques, metade entre ${ms(r.t25)} e ${ms(r.t75)})`}`;
  const mostrar = () => tabela.replaceChildren(...res.map((r) => h('p', { class: 'small' }, linha(r))));
  const guardar = () => { try { localStorage.setItem(SALVO, JSON.stringify(res)); } catch {} mostrar(); };

  async function perguntas() {
    const t = [];
    for (let i = 0; i < N + 200; i++) {
      const a = performance.now();
      await store.kb.getRoute({ row: 2 });
      if (i >= 200) t.push(performance.now() - a);
      if (i % 500 === 0) aviso.textContent = `1 de 2: perguntando ao teclado… ${Math.round(i / (N + 200) * 100)}%. Não digite agora.`;
    }
    return { p50: quantil(t, 0.5), media: media(t), p99: quantil(t, 0.99) };
  }
  async function toques() {
    let row = -1, col = -1;
    store.layers[0].forEach((l, r) => l.forEach((c, k) => { if (c === 44 && row < 0) { row = r; col = k; } })); // barra de espaço
    if (row < 0) return {};
    const p = await store.kb.getPerformance({ row, col }), ponto = (p.mode === 1 ? p.rtFirstTouch : p.normalPress) * 1000;
    const dif = []; let tecla = 0, antes = null, passou = 0, livre = true;
    const ouvir = (e) => { if (e.code !== 'Space') return; e.preventDefault(); if (!e.repeat) tecla = e.timeStamp; };
    addEventListener('keydown', ouvir, true);
    const fim = performance.now() + 120000;
    try {
      while (dif.length < TOQUES && performance.now() < fim && store.dev) {
        const a = performance.now(), d = (await store.kb.getRoute({ row })).data[col] || 0, q = { t: (a + performance.now()) / 2, d };
        if (d < 100) livre = true;
        if (antes && livre && antes.d < ponto && d >= ponto) { passou = antes.t + (q.t - antes.t) * (ponto - antes.d) / (d - antes.d); livre = false; } // instante estimado entre duas leituras
        antes = q;
        if (passou && tecla && Math.abs(tecla - passou) < 60) { dif.push(tecla - passou); passou = tecla = 0; }
        if (passou && performance.now() - passou > 100) passou = 0;
        aviso.textContent = `2 de 2: toque na barra de espaço ${TOQUES} vezes, no seu ritmo, até o fundo. ${dif.length} de ${TOQUES}`;
      }
    } finally { removeEventListener('keydown', ouvir, true); }
    return dif.length < 10 ? {} : { toque: quantil(dif, 0.5), t25: quantil(dif, 0.25), t75: quantil(dif, 0.75), n: dif.length };
  }
  const comecar = async () => {
    if (ocupado) return; ocupado = true; document.activeElement?.blur();
    try {
      const r = await run('teste de resposta', async () => ({ ...(await perguntas()), ...(await toques()) }));
      res.push({ nome, hora: new Date().toLocaleTimeString('pt-BR'), ...r }); guardar(); log('Teste de resposta: ' + linha(res.at(-1)));
      aviso.textContent = 'Pronto. Repita mais duas vezes neste mesmo firmware, para ver quanto varia.';
    } catch (e) { aviso.textContent = 'O teste parou: ' + (e?.message || e); }
    ocupado = false;
  };
  mostrar();
  return h('div', { class: 'card', style: { maxWidth: '900px', margin: '24px auto' } }, h('h3', {}, 'Teste de resposta'), h('p', {}, 'Firmware no teclado: ', h('b', {}, nome)),
    h('p', { class: 'small' }, 'Feche o EchoRGB e as outras abas do MadCatPAWS. Use a mesma porta USB nos dois firmwares.'),
    h('button', { class: 'primary', onClick: comecar }, 'Começar'), aviso, h('h3', {}, 'Resultados'), tabela,
    h('button', { onClick: async () => { await navigator.clipboard.writeText(res.map(linha).join('\n')); aviso.textContent = 'Copiado.'; } }, 'Copiar resultados'), ' ',
    h('button', { onClick: () => { res = []; guardar(); } }, 'Limpar'));
}
