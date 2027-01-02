// Terceira família: exportar e importar um perfil num JSON nosso. Leva teclas, Fn, funções avançadas, acionamento, luz, cores e macros.
import { vagaValida } from './v3switches.js';
import { h, log } from './ui.js';
import { entregar } from './saida.js';
import { COL, LUGARES, montarMacro } from './v3.js';
import { avisoValido, imagemDe, luzPropria, temAviso, temLuzPropria } from './v3luz.js';
import { REGISTROS, VAZIO, gravarOps, regValido } from './v3opcoes.js';

const TIPO = 'madcatpaws-v3', COLUNAS = ['curso', 'soltura', 'pressionar', 'soltar', 'inicio', 'tempo', 'morta', 'modo', 'par', 'topo', 'switches'], OPCIONAIS = ['topo', 'switches'];
// quem chama trata a falha (mudar, em telav3.js)
export async function exportarV3(t, d, nome, perfil, passo) {
  passo('Macros');
  const macros = {}; for (let i = 0; i < 50; i++) { const m = await t.lerMacro(i); if (m.acoes.length) macros[i] = m; }
  const j = { formato: TIPO, versao: 2, modelo: t.info.id, nome, perfil, tipo: t.sub, firmware: t.info.versao, base: d.base, fn: d.fn, sub: d.sub ?? null, colunas: d.col ? Object.fromEntries(COLUNAS.filter((c) => d.col[COL[c]]).map((c) => [c, d.col[COL[c]]])) : null, acoes: d.col ? d.col[COL.acoes] : null, luz: d.luz, cores: d.cores, macros };
  if (t.paws) { // FUN60 com o patch: Fn1, Fn2 e Fn3, no Windows e no Mac, na ordem de sfDe (v3.js)
    passo('Camadas Fn'); j.paws = { camadas: 3, fns: [] };
    for (let sf = 0; sf < 6; sf++) j.paws.fns.push(t.semMac && ![0, 1, 4].includes(sf) ? j.paws.fns[sf === 5 ? 4 : sf - 2].map((v) => [...v]) : await t.mapaFn(d.perfil, sf > 3 ? 2 : sf & 1, sf > 3 ? sf & 1 : sf >> 1)); // sem o conjunto Mac, o arquivo leva as mesmas camadas nos dois
    if (d.caps) j.paws.caps = d.caps;
    if (t.temMouse) j.paws.mouse = await t.lerMouse();
    if (d.vagas) j.paws.switches = d.vagas;
    if (d.ops) j.paws.opcoes = Object.fromEntries(d.ops.map((r, k) => [k, r]).filter(([, r]) => r.some(Boolean))); // SOCD, tap/hold e sticky keys
    if (temLuzPropria(t)) j.paws.luzPropria = luzPropria(t, d.perfil);
    if (temAviso(t)) j.paws.aviso = await t.lerAviso(d.perfil); // o aviso de quando este perfil entra
  }
  entregar(JSON.stringify(j), `${`${nome || 'teclado'} ${perfil}`.replace(/[^\p{L}\p{N} ._-]/gu, '')}.json`);
}
// confere o arquivo inteiro antes de mexer no teclado
function conferir(j, t) {
  if (j?.formato !== TIPO || ![1, 2].includes(j.versao)) return 'Este arquivo não é um perfil de teclado do qmk.top exportado por este app.';
  if (j.modelo !== t.info.id || j.tipo !== t.sub) return `Este arquivo é de outro teclado (${j.nome || 'modelo desconhecido'}).`;
  const n = (v, max = 255) => Number.isInteger(v) && v >= 0 && v <= max, quatro = (v) => Array.isArray(v) && v.length === 4 && v.every((x) => n(x)), mapa = (m) => Array.isArray(m) && m.length === 128 && m.every(quatro);
  const macro = ([i, m]) => { try { montarMacro(m); return n(+i, 49) && n(m.vezes, 65535) && m.acoes.every((a) => n(a.espera, 65535) && (a.mouse ? a.mouse.every((x) => Number.isInteger(x) && Math.abs(x) <= 128) : n(a.tecla))); } catch { return false; } };
  const ok = mapa(j.base) && (!j.fn || mapa(j.fn)) && (!j.paws || (j.paws.camadas === 3 && Array.isArray(j.paws.fns) && j.paws.fns.length === 6 && j.paws.fns.every(mapa) && (j.paws.caps === undefined || (quatro(j.paws.caps) && j.paws.caps[0] <= 1)) && (j.paws.mouse === undefined || (n(j.paws.mouse?.dpi, 10000) && j.paws.mouse.dpi >= 10 && n(j.paws.mouse.roda, 100) && j.paws.mouse.roda >= 1)) && Object.entries(j.paws.opcoes ?? {}).every(([k, r]) => n(+k, REGISTROS - 1) && regValido(r)) && (j.paws.switches === undefined || (Array.isArray(j.paws.switches) && j.paws.switches.length === 2 && j.paws.switches.every(vagaValida))) && [undefined, true, false].includes(j.paws.luzPropria) && (j.paws.aviso === undefined || avisoValido(j.paws.aviso)))) && (!j.luz || (n(j.luz.modo, 25) && n(j.luz.brilho, 8) && n(j.luz.velocidade, 4) && n(j.luz.opcao, 15) && n(j.luz.cor, 15) && ['R', 'G', 'B'].every((c) => n(j.luz.rgb?.[c]))))
    && Object.entries(j.cores ?? {}).every(([k, c]) => n(+k, 125) && ['R', 'G', 'B'].every((x) => n(c[x]))) && Object.entries(j.macros ?? {}).every(macro)
    && (!j.colunas || (t.magnetico && Array.isArray(j.sub) && j.sub.length === 4 && j.sub.slice(1).every(mapa) && Array.isArray(j.acoes) && j.acoes.slice(0, LUGARES).every(quatro) && COLUNAS.every((c) => (OPCIONAIS.includes(c) && !j.colunas[c]) || Array.isArray(j.colunas[c]) && j.colunas[c].length >= LUGARES && j.colunas[c].every((v) => n(v, 65535) || (['pressionar', 'soltar'].includes(c) && n(v * 2, 65535))))));
  return ok ? null : 'O arquivo está incompleto ou foi alterado.';
}
// arquivos das versões 0.9.17 a 0.9.20 (firmware v1 a v3): 0a 01 1 era a Fn1 e 0a 01 2 a Fn2; não havia Fn3
function converter(j) {
  if (typeof j?.paws?.propria !== 'boolean' || !Array.isArray(j.paws.fns) || j.paws.fns.length !== 4) return;
  const troca = (m) => { if (Array.isArray(m)) m.forEach((v, k) => { if (Array.isArray(v) && v[0] === 10 && v[1] === 1 && v[2]) m[k] = [10, 1, v[2] - 1, v[3]]; }); };
  for (const m of [j.base, j.fn, ...(j.sub ?? []), ...j.paws.fns]) troca(m);
  delete j.paws.propria; j.paws.camadas = 3; for (let i = 0; i < 2; i++) j.paws.fns.push(Array.from({ length: 128 }, () => [0, 0, 0, 0]));
}
export const MACROS_VELHOS = 'Este arquivo é de uma versão anterior do app, que podia trocar os macros 2 a 50. Eles não serão importados; o resto do perfil, sim.';
// acerta o que vem de versões antigas e confere; não mexe no teclado. -> { erro, extras }
export function prepararV3(j, t) {
  // até a 0.3.99, os macros 2 a 50 de um gen2 podiam sair trocados no arquivo (ver macro() em v3.js) ou como lixo de memória vazia, e o arquivo era recusado: só o primeiro vale
  const velho = j?.versao === 1 && j.tipo === 'gen2' && j.macros && typeof j.macros === 'object', extras = velho && Object.keys(j.macros).some((i) => i !== '0' && !lixo(j.macros[i]));
  if (velho) j.macros = j.macros[0] && !lixo(j.macros[0]) ? { 0: j.macros[0] } : {};
  converter(j);
  return { erro: conferir(j, t), extras };
}
const lixo = (m) => !m?.acoes?.length || m.acoes.every((x) => x?.tecla === 255);
// escolhe, confere e pergunta; ainda não mexe no teclado
export async function abrirV3(t, perfil) {
  const arq = await new Promise((ok) => { const i = h('input', { type: 'file', accept: '.json,application/json', onChange: () => ok(i.files[0]) }); i.addEventListener('cancel', () => ok(null)); i.click(); });
  if (!arq) return null;
  let j; try { j = JSON.parse(await arq.text()); } catch { alert('Este arquivo não é um JSON válido.'); return null; }
  const { erro, extras } = prepararV3(j, t);
  if (erro) { alert(erro); return null; }
  if (extras) alert(MACROS_VELHOS);
  if (!confirm(`Substituir tudo do perfil "${perfil}" pelo arquivo "${arq.name}"? Os macros valem para o teclado todo e também mudam.`)) return null;
  return j;
}
// d = o perfil ativo, já lido; grava só o que está diferente
export async function aplicarV3(t, d, j, passo) {
  const muda = async (de, para, op) => { for (let k = 0; k < LUGARES; k++) if (de && para && de[k].some((x, i) => x !== para[k][i])) await t.gravarTecla(d.perfil, k, para[k], op); };
  passo('Macros'); for (const [i, m] of Object.entries(j.macros ?? {})) await t.gravarMacro(+i, m);
  passo('Teclas'); await muda(d.base, j.base); if (t.paws) { if (j.paws) await t.gravarCamadas(d.perfil, j.paws.fns); else if (j.fn) for (let k = 0; k < LUGARES; k++) if (d.fns[0][k].some((x, i) => x !== j.fn[k][i])) await t.gravarTeclaFn(d.perfil, k, j.fn[k], { fn: 0 }); } else if (t.fnEstraga) log('Camada Fn não importada: neste modelo, no modo Mac, ela apagaria macros.'); else await muda(d.fn, j.paws ? j.paws.fns[(t.fnSistema & 1) * 2 + (t.fnPerfil & 1)] : j.fn, { fn: true }); // sem o patch, só a Fn em uso
  if (j.colunas && d.col) {
    for (let s = 1; s < 4; s++) await muda(d.sub[s], j.sub[s], { sub: s });
    passo('Performance'); const l = [];
    if (d.vagas && j.paws?.switches) for (const i of [0, 1]) if (JSON.stringify(j.paws.switches[i]) !== JSON.stringify(d.vagas[i]) && j.paws.switches[i]) d.vagas[i] = await t.gravarVaga(i, j.paws.switches[i]);
    if (j.colunas.switches && !d.vagas) j.colunas.switches = j.colunas.switches.map((n) => (n > 5 ? 0 : n)); // 6 e 7 só existem no nosso firmware
    for (let k = 0; k < LUGARES; k++) { if (j.acoes[k].some((x, i) => x !== d.col[COL.acoes][k][i])) l.push([COL.acoes, k, j.acoes[k]]); for (const c of COLUNAS) if (j.colunas[c] && d.col[COL[c]] && j.colunas[c][k] !== d.col[COL[c]][k]) l.push([COL[c], k, j.colunas[c][k]]); }
    if (l.length) await t.gravarColunas(l);
    if (d.ops) await gravarOps(t, d, d.ops.map((_, k) => [k, j.paws?.opcoes?.[k] ?? VAZIO])); else if (Object.keys(j.paws?.opcoes ?? {}).length) log('Opções de SOCD, tap/hold e sticky keys não importadas: precisam do firmware MadCatPAWS.');
  }
  passo('Iluminação');
  if (temLuzPropria(t) && !luzPropria(t, d.perfil)) await t.usarLuzPropria(d.perfil, true); // a luz é sempre só do perfil; o campo luzPropria de arquivos antigos não conta
  if (temAviso(t) && j.paws?.aviso) await t.gravarAviso(d.perfil, j.paws.aviso);
  if (t.temMouse && j.paws?.mouse) await t.gravarMouse(j.paws.mouse);
  if (d.caps && j.paws?.caps) await t.gravarCaps(d.perfil, j.paws.caps);
  if (Object.keys(j.cores ?? {}).length) await t.mandarCores(j.cores, imagemDe(t, d.perfil)); if (j.luz) await t.mudarLuz(j.luz);
}
