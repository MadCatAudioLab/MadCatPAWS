// Terceira família: exportar e importar o perfil ativo num JSON nosso. Leva teclas, Fn, funções avançadas, acionamento, luz, cores e macros.
import { h, log } from './ui.js';
import { COR_SERVICO, COL, LUGARES, montarMacro } from './v3.js';

const TIPO = 'madcatpaws-v3', COLUNAS = ['curso', 'soltura', 'pressionar', 'soltar', 'inicio', 'tempo', 'morta', 'modo', 'par', 'topo', 'switches'], OPCIONAIS = ['topo', 'switches'];
export async function exportarV3(t, d, nome) {
  try {
    const macros = {}; for (let i = 0; i < 50; i++) { const m = await t.lerMacro(i); if (m.acoes.length) macros[i] = m; }
    const j = { formato: TIPO, versao: 1, modelo: t.info.id, nome, tipo: t.sub, firmware: t.info.versao, base: d.base, fn: d.fn, sub: d.sub ?? null, colunas: d.col ? Object.fromEntries(COLUNAS.filter((c) => d.col[COL[c]]).map((c) => [c, d.col[COL[c]]])) : null, acoes: d.col ? d.col[COL.acoes] : null, luz: d.luz, cores: d.cores, macros };
    const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(j)], { type: 'application/json' })), download: `${(nome || 'teclado').replace(/[^\w -]/g, '')} perfil ${(d.perfil ?? 0) + 1}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); log('Perfil exportado.');
  } catch (e) { log('Exportação interrompida:', String(e?.message || e)); alert('Não foi possível exportar o perfil. Copie o log e envie para vermos.'); }
}
// confere o arquivo inteiro antes de mexer no teclado
function conferir(j, t) {
  if (j?.formato !== TIPO || j.versao !== 1) return 'Este arquivo não é um perfil de teclado do qmk.top exportado por este app.';
  if (j.modelo !== t.info.id || j.tipo !== t.sub) return `Este arquivo é de outro teclado (${j.nome || 'modelo desconhecido'}).`;
  const n = (v, max = 255) => Number.isInteger(v) && v >= 0 && v <= max, quatro = (v) => Array.isArray(v) && v.length === 4 && v.every((x) => n(x)), mapa = (m) => Array.isArray(m) && m.length === 128 && m.every(quatro);
  const macro = ([i, m]) => { try { montarMacro(m); return n(+i, 49) && n(m.vezes, 65535) && m.acoes.every((a) => n(a.espera, 65535) && (a.mouse ? a.mouse.every((x) => Number.isInteger(x) && Math.abs(x) <= 128) : n(a.tecla))); } catch { return false; } };
  const ok = mapa(j.base) && (!j.fn || mapa(j.fn)) && (!j.luz || (n(j.luz.modo, 25) && n(j.luz.brilho, 8) && n(j.luz.velocidade, 4) && n(j.luz.opcao, 15) && n(j.luz.cor, 15) && ['R', 'G', 'B'].every((c) => n(j.luz.rgb?.[c]))))
    && Object.entries(j.cores ?? {}).every(([k, c]) => n(+k, 125) && ['R', 'G', 'B'].every((x) => n(c[x]))) && Object.entries(j.macros ?? {}).every(macro)
    && (!j.colunas || (t.magnetico && Array.isArray(j.sub) && j.sub.length === 4 && j.sub.slice(1).every(mapa) && Array.isArray(j.acoes) && j.acoes.slice(0, LUGARES).every(quatro) && COLUNAS.every((c) => (OPCIONAIS.includes(c) && !j.colunas[c]) || Array.isArray(j.colunas[c]) && j.colunas[c].length >= LUGARES && j.colunas[c].every((v) => n(v, 65535)))));
  return ok ? null : 'O arquivo está incompleto ou foi alterado.';
}
export async function importarV3(t, d) {
  const arq = await new Promise((ok) => { const i = h('input', { type: 'file', accept: '.json,application/json', onChange: () => ok(i.files[0]) }); i.addEventListener('cancel', () => ok(null)); i.click(); });
  if (!arq) return null;
  let j; try { j = JSON.parse(await arq.text()); } catch { alert('Este arquivo não é um JSON válido.'); return null; }
  const erro = conferir(j, t);
  if (erro) { alert(erro); return null; }
  if (!confirm(`Substituir tudo do perfil ${(d.perfil ?? 0) + 1} pelo arquivo "${arq.name}"? Os macros valem para o teclado todo e também mudam.`)) return null;
  return { cores: j.cores, rgb: j.luz?.rgb && !['R', 'G', 'B'].every((c) => j.luz.rgb[c] === COR_SERVICO[c]) ? j.luz.rgb : null, aplicar: async (passo) => { // só o que está diferente
    const muda = async (de, para, op) => { for (let k = 0; k < LUGARES; k++) if (de && para && de[k].some((x, i) => x !== para[k][i])) await t.gravarTecla(d.perfil, k, para[k], op); };
    passo('macros'); for (const [i, m] of Object.entries(j.macros ?? {})) await t.gravarMacro(+i, m);
    passo('teclas'); await muda(d.base, j.base); await muda(d.fn, j.fn, { fn: true });
    if (j.colunas && d.col) {
      for (let s = 1; s < 4; s++) await muda(d.sub[s], j.sub[s], { sub: s });
      passo('acionamento'); const l = [];
      for (let k = 0; k < LUGARES; k++) { if (j.acoes[k].some((x, i) => x !== d.col[COL.acoes][k][i])) l.push([COL.acoes, k, j.acoes[k]]); for (const c of COLUNAS) if (j.colunas[c] && d.col[COL[c]] && j.colunas[c][k] !== d.col[COL[c]][k]) l.push([COL[c], k, j.colunas[c][k]]); }
      if (l.length) await t.gravarColunas(l);
    }
    passo('luz'); if (Object.keys(j.cores ?? {}).length) await t.mandarCores(j.cores); if (j.luz) await t.mudarLuz(j.luz);
    passo('pronto');
  } };
}
