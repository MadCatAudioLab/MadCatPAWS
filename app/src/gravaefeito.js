// Grava as cores que os LEDs estão mostrando, venham do teclado ou de um programa no computador (ex.: EchoRGB, comando 05 05).
// Não lê arquivo nenhum do programa: só pergunta ao teclado, com o 05 03, o que está aceso. Pedido do Victor, 25/12/2026.
import { store } from './store.js';
import { run } from './ui.js';

export const LINHAS = 6, COLUNAS = 15, PACOTES = 8; // 05 03 devolve 21 colunas por linha, 15 LEDs por pacote; os LEDs das teclas acabam na coluna 14

// um quadro: B G R de cada LED, linha a linha. Os 8 pedidos vão juntos e cada resposta entra pelo número do pacote dela
export function lerQuadro(dev, ms = 120) {
  return new Promise((ok, falha) => {
    const q = new Uint8Array(LINHAS * COLUNAS * 3), falta = new Set(Array.from({ length: PACOTES }, (_, i) => i));
    const fim = (f, v) => { clearTimeout(t); dev.removeEventListener('inputreport', ouvir); f(v); };
    const ouvir = (e) => {
      const r = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
      if (r[0] !== 5 || r[1] !== 3 || r[2] !== 0 || !falta.delete(r[3])) return;
      for (let i = 0; i < 15; i++) {
        const n = r[3] * 15 + i, linha = Math.floor(n / 21), col = n % 21;
        if (linha < LINHAS && col < COLUNAS) for (let k = 0; k < 3; k++) q[(linha * COLUNAS + col) * 3 + k] = r[4 + i * 4 + k];
      }
      if (!falta.size) fim(ok, q);
    };
    const t = setTimeout(() => fim(ok, null), ms);
    dev.addEventListener('inputreport', ouvir);
    for (const i of falta) { const p = new Uint8Array(64); p.set([5, 3, 0, i]); dev.sendReport(0, p).catch((e) => fim(falha, e)); }
  });
}
const daGrade = (g) => { const q = new Uint8Array(LINHAS * COLUNAS * 3); for (let l = 0; l < LINHAS; l++) for (let c = 0; c < COLUNAS; c++) { const x = g[l]?.[c]; if (x) q.set([x.B, x.G, x.R], (l * COLUNAS + c) * 3); } return q; };
export const paraGrade = (q) => Array.from({ length: LINHAS }, (_, l) => Array.from({ length: 21 }, (_, c) => { const i = (l * COLUNAS + c) * 3; return c < COLUNAS ? { B: q[i], G: q[i + 1], R: q[i + 2], isCustom: false } : null; }));

// grava por até `segundos`; aviso(quadro, segundos passados) a cada quadro; pronto(g) = true encerra antes. Ocupa a fila de comandos: nada mais fala com o teclado enquanto isso
export const gravarEfeito = (segundos, aviso, pronto) => run('gravar efeito', async () => {
  const dev = store.kb.deviceBase?.hidService?.device, quadros = [], t = []; let leituras = 0, perdidas = 0, seguidas = 0;
  const ini = performance.now();
  while (performance.now() - ini < segundos * 1000 && !pronto({ duracao: performance.now() - ini, t, quadros })) {
    const agora = performance.now() - ini;
    let q;
    if (dev) q = await lerQuadro(dev);
    else { const g = await store.kb.getLightingCustom(); if (!Array.isArray(g)) throw g; q = daGrade(g); await new Promise((r) => setTimeout(r, 8)); } // teclado simulado
    if (!q) { perdidas++; if (++seguidas > 15) throw new Error('o teclado parou de informar as cores'); continue; }
    seguidas = 0; leituras++;
    const ant = quadros.at(-1);
    if (!ant || q.some((v, i) => v !== ant[i])) { quadros.push(q); t.push(Math.round(agora)); } // só o que mudou
    aviso(q, agora / 1000);
  }
  return { duracao: Math.round(performance.now() - ini), leituras, perdidas, t, quadros };
});
