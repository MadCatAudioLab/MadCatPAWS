// Quarta família (MADLIONS / FGG): exportar e importar a configuração num JSON nosso. O teclado guarda uma só.
import { h, log } from './ui.js';
import { CAMADAS, LINHAS, VAGAS } from './fgg.js';

const TIPO = 'madcatpaws-fgg';
export function exportarFgg(t, d) {
  if (d.incompleto) return alert('O teclado não respondeu a uma parte das perguntas, e o arquivo ficaria incompleto. Reconecte e tente de novo.');
  const { camadas, curso, rt, luz, cores, opcoes, morta, jogo, fundo, pares, toques, dks, macros } = d;
  const j = { formato: TIPO, versao: 1, modelo: t.nome, tipo: t.tipo, colunas: t.cols, passo: t.passo, firmware: t.versao, camadas, curso, rt, luz, cores, opcoes, morta, jogo, fundo, pares, toques, dks, macros };
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(j)], { type: 'application/json' })), download: `${t.nome}.json` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); log('Perfil exportado.');
}

const n = (v, max) => Number.isInteger(v) && v >= 0 && v <= max, cor = (c) => c && ['R', 'G', 'B'].every((x) => n(c[x], 255)), lista = (l, tam, f) => Array.isArray(l) && l.length === tam && l.every(f), mm = (v) => typeof v === 'number' && v >= 0 && v <= 2;
export function conferirFgg(j, t, d) { // confere tudo antes de mexer no teclado
  if (j?.formato !== TIPO || j.versao !== 1) return 'Este arquivo não é uma configuração de teclado MADLIONS exportada por este app.';
  if (j.tipo !== t.tipo || j.colunas !== t.cols || j.passo !== t.passo) return `Este arquivo é de outro teclado (${j.modelo || 'modelo desconhecido'}).`;
  const tot = LINHAS * t.cols, max = Math.round(d.limites.max * t.passo), vaga = (l, f) => l == null || (l && typeof l === 'object' && Object.entries(l).every(([k, x]) => n(+k, 2 * VAGAS - 1) && f(x)));
  const ok = lista(j.camadas, CAMADAS, (c) => lista(c, tot, (v) => n(v, 65535))) && lista(j.curso, tot, (v) => n(v, max)) && lista(j.rt, tot, (r) => r && typeof r.liga === 'boolean' && n(r.soltar, max) && n(r.apertar, max))
    && (t.semLuz || (cor(j.luz?.cor) && [j.luz.efeito, j.luz.veloc, j.luz.brilho].every((v) => n(v, 255)) && lista(j.cores, tot, cor)))
    && j.opcoes && ['area', 'wasd', 'mac', 'win', 'nkro'].every((k) => n(j.opcoes[k], 255)) && mm(j.morta?.topo) && mm(j.morta?.fundo) && n(j.jogo, 255) && n(j.fundo, 255)
    && lista(j.pares, VAGAS, (p) => p && n(p.modo, 9) && n(p.a, tot - 1) && n(p.b, tot - 1) && n(p.ponto, max) && n(p.gap, 255) && n(p.rt, 255) && n(p.camada, 3))
    && vaga(j.toques, (x) => x && n(x.tocar, 65535) && n(x.segurar, 65535) && n(x.tempo, 65535)) && vaga(j.dks, (l) => lista(l, 4, (x) => x && n(x.fases, 65535) && n(x.tecla, 65535)))
    && lista(j.macros, d.macros.length, (m) => Array.isArray(m) && m.every((v) => n(v, 255) && v > 0));
  return ok ? null : 'O arquivo está incompleto ou foi alterado.';
}
export async function abrirFgg(t, d) {
  const arq = await new Promise((ok) => { const i = h('input', { type: 'file', accept: '.json,application/json', onChange: () => ok(i.files[0]) }); i.addEventListener('cancel', () => ok(null)); i.click(); });
  if (!arq) return null;
  let j; try { j = JSON.parse(await arq.text()); } catch { alert('Este arquivo não é um JSON válido.'); return null; }
  const erro = conferirFgg(j, t, d); if (erro) { alert(erro); return null; }
  return confirm(`Substituir tudo o que está no teclado pelo arquivo "${arq.name}"?`) ? j : null;
}
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// só grava o que está diferente. As funções avançadas vão antes das teclas que as chamam
export async function aplicarFgg(t, d, j, passo) {
  passo('macros'); if (!igual(d.macros, j.macros)) await t.mudarMacros(j.macros);
  passo('teclas avançadas');
  for (const [i, x] of Object.entries(j.toques ?? {})) if (!igual(d.toques[i], x)) await t.mudarToque(+i, x);
  for (const [i, x] of Object.entries(j.dks ?? {})) if (!igual(d.dks[i], x)) await t.mudarDks(+i, x);
  for (let i = 0; i < VAGAS; i++) if (!igual(d.pares[i], j.pares[i]) && (d.pares[i].modo || j.pares[i].modo)) await t.mudarPar(i, j.pares[i]);
  passo('teclas'); for (let c = 0; c < CAMADAS; c++) for (let i = 0; i < j.camadas[c].length; i++) if (d.camadas[c][i] !== j.camadas[c][i]) await t.gravarTecla(c, i, j.camadas[c][i]);
  passo('acionamento');
  const c = j.curso.map((v, i) => [i, v]).filter(([i, v]) => d.curso[i] !== v), r = j.rt.map((v, i) => [i, v]).filter(([i, v]) => !igual(d.rt[i], v));
  if (c.length) await t.mudarCurso(c); if (r.length) await t.mudarRt(r);
  if (c.length || r.length) await t.salvarCurso();
  passo('ajustes');
  if (!igual(d.morta, j.morta)) await t.mudarMorta(j.morta); if (d.jogo !== j.jogo) await t.mudarJogo(j.jogo); if (d.fundo !== j.fundo) await t.mudarFundo(j.fundo);
  if (!t.semLuz) { passo('luz'); await t.mudarLuz(j.luz); await t.pintar(j.cores.map((x, i) => [i, x]).filter(([i, x]) => !igual(d.cores[i], x))); await t.salvarLuz(); }
  if (!igual(d.opcoes, j.opcoes)) await t.mudarOpcoes(j.opcoes);
  passo('pronto');
}
