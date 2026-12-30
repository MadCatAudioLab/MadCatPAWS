// Família antiga (v1): exportar e importar o perfil ativo num JSON nosso. Não é o formato do site oficial, que é cifrado.
import { h, log } from './ui.js';
import { avisar, entregar, juntando } from './saida.js';
import { AV, CAMPO } from './v1.js';
import { MACROS, copiaMacro, listaMacros, macroValido } from './v1macros.js';
import { AJUSTES, TEM } from './v1paws.js';
import { aplicarSwitches, cabeNoTeclado, switchesNoArquivo } from './v1switches.js';

const TIPO = 'madcatpaws-v1', PERF = ['curso', 'pressionar', 'soltar', 'mortaPressionar', 'mortaSoltar'];
const nomeTipo = (m) => Object.keys(AV).find((n) => AV[n] === (m & 15));

async function avancadas(t, d) {
  const out = [], vistas = new Set();
  for (const { tecla } of d.posicoes) {
    const tipo = nomeTipo(d.modo[tecla] ?? 0);
    if (!tipo || vistas.has(tecla)) continue;
    const dados = tipo === 'MACRO' ? copiaMacro(t, d, tecla) : await t.lerAvancada(tecla, tipo);
    dados?.par?.forEach((k) => vistas.add(k));
    out.push({ tecla, tipo, dados });
  }
  return out;
}

export async function exportarV1(t, d) {
  try {
    const adv = await avancadas(t, d), sem = adv.filter((x) => !x.dados).length, l = await t.luz();
    const j = { formato: TIPO, versao: 1, placa: t.info.placa, nome: d.nome, firmware: t.info.versao, cursoGeral: d.cursoGeral?.curso ?? null, camadas: d.camadas, modo: d.modo,
      ...Object.fromEntries(PERF.map((c) => [c, d[c]])), avancadas: adv.filter((x) => x.dados), luz: { ligada: l.ligada, brilho: l.brilho, modo: l.modo, velocidade: l.velocidade, fixa: l.fixa, ...(l.dinamica != null ? { dinamica: l.dinamica } : {}), cores: l.cores }, ...(d.quantoDeCor ? { quantoDeCor: d.quantoDeCor } : {}), cores: d.cores, macros: listaMacros(t, d), ...switchesNoArquivo(d), ...(d.paws ? { paws: d.paws } : {}) };
    entregar(JSON.stringify(j, null, 1), `${(d.nome || 'teclado').replace(/[^\w -]/g, '')} perfil ${(d.perfil ?? 0) + 1}.json`);
    if (sem) avisar('O perfil foi exportado sem os macros gravados fora deste navegador, porque o teclado não devolve o conteúdo deles.');
  } catch (e) { if (juntando()) throw e; log('Exportação interrompida:', String(e?.message || e)); alert('Não foi possível exportar o perfil. Copie o log e envie para vermos.'); }
}

// confere o arquivo inteiro antes de mexer no teclado
export function conferirV1(j, t, d) {
  const n = (v, max) => Number.isInteger(v) && v >= 0 && v <= max, teclas = new Set(d.posicoes.map((p) => p.tecla));
  if (j?.formato !== TIPO || j.versao !== 1) return 'Este arquivo não é um perfil de teclado da família antiga exportado por este app.';
  if (j.placa !== t.info.placa) return `Este arquivo é de outro teclado (${j.nome || 'modelo desconhecido'}).`;
  const mapa = (m, max) => m && typeof m === 'object' && Object.entries(m).every(([k, v]) => teclas.has(+k) && n(v, max));
  const cor = (c) => c && ['R', 'G', 'B'].every((x) => n(c[x], 255));
  const ok = Array.isArray(j.camadas) && j.camadas.length === 4 && j.camadas.every((c) => mapa(c, 65535)) && mapa(j.modo, 255) && PERF.every((c) => mapa(j[c], 65535))
    && Array.isArray(j.avancadas) && j.avancadas.every((x) => teclas.has(x.tecla) && AV[x.tipo] && x.dados && (!x.dados.par || x.dados.par.every((k) => teclas.has(k))))
    && j.luz?.cores?.length === 7 && j.luz.cores.every(cor) && [j.luz.brilho, j.luz.modo, j.luz.velocidade, j.luz.fixa].every((v) => n(v, 255)) && (j.luz.dinamica == null || n(j.luz.dinamica, 7)) && (!j.quantoDeCor || (j.quantoDeCor.length === 3 && j.quantoDeCor.every((v) => n(v, 100)))) && Object.entries(j.cores ?? {}).every(([k, c]) => teclas.has(+k) && cor(c));
  if (ok && j.paws && !Object.entries(j.paws).every(([i, b]) => AJUSTES.includes(+i) && Array.isArray(b) && b.length === 4 && b.every((v) => n(v, 255)))) return 'O arquivo está incompleto ou foi alterado.';
  if (ok && j.switches) {
    const { ids, de, livre } = j.switches;
    if (!Array.isArray(ids) || !ids.length || ids.length > 8 || !mapa(de, ids.length - 1) || (livre && !(n(livre.axisRangeMax, 5000) && livre.axisRangeMax >= 1000 && n(livre.axisCoefficient, 65535) && livre.axisCoefficient >= 1000))) return 'O arquivo está incompleto ou foi alterado.';
  }
  if (ok && j.macros && !(Array.isArray(j.macros) && j.macros.every((m) => m === null || macroValido(m)))) return 'O arquivo está incompleto ou foi alterado.';
  return ok ? null : 'O arquivo está incompleto ou foi alterado.';
}

export async function importarV1(t, d) {
  const arq = await new Promise((ok) => { const i = h('input', { type: 'file', accept: '.json,application/json', onChange: () => ok(i.files[0]) }); i.addEventListener('cancel', () => ok(null)); i.click(); });
  if (!arq) return null;
  let j; try { j = JSON.parse(await arq.text()); } catch { alert('Este arquivo não é um JSON válido.'); return null; }
  const erro = conferirV1(j, t, d);
  if (erro) { alert(erro); return null; }
  if (!confirm(`Substituir tudo do perfil ${(d.perfil ?? 0) + 1} pelo arquivo "${arq.name}"? ${cabeNoTeclado(j, d) ? 'O curso geral, a luz e os switches também mudam.' : 'O curso geral e a luz também mudam.'}`)) return null;
  return { aplicar: (passo) => aplicarV1(t, d, j, passo) };
}

export async function aplicarV1(t, d, j, passo) {
  if (!(t.paws?.funcoes & TEM.rtNormal)) j = { ...j, modo: Object.fromEntries(Object.entries(j.modo).map(([k, v]) => [k, v >> 4 === 3 ? (v & 15) | 0x20 : v])) }; // Rapid Trigger normal num teclado que não o tem: entra o contínuo
  const muda = async (atual, novo, campo) => { for (const [k, v] of Object.entries(novo)) if (atual[k] !== v) await t.gravar(+k, campo, v); }; // só o que está diferente
  passo('teclas avançadas antigas');
  for (const { tecla } of d.posicoes) if ((d.modo[tecla] ?? 0) & 15) await t.gravar(tecla, CAMPO.modo, d.modo[tecla] & 0xf0);
  passo('teclas'); for (let c = 0; c < 4; c++) await muda(d.camadas[c], j.camadas[c], c);
  passo('switches'); await aplicarSwitches(t, d, j);
  passo('acionamento');
  if (j.cursoGeral && j.cursoGeral !== d.cursoGeral?.curso) await t.mudarCursoGeral(j.cursoGeral);
  for (const c of PERF) await muda(await t.campo(Object.keys(j[c]).map(Number), CAMPO[c]).then(Object.fromEntries), j[c], CAMPO[c]);
  await muda(Object.fromEntries(Object.entries(d.modo).map(([k, v]) => [k, v & 0xf0])), Object.fromEntries(Object.entries(j.modo).map(([k, v]) => [k, v & 0xf0])), CAMPO.modo);
  const precisa = (x) => x.tipo === 'MT' && (x.dados.duplo || x.dados.outra || x.dados.teclas.some((c) => c >> 12 === 15));
  const fora = t.paws ? [] : j.avancadas.filter(precisa);
  if (fora.length || (j.paws && !t.paws && Object.values(j.paws).some((b) => b.some(Boolean)))) avisar('Este perfil usa funções do firmware modificado, que este teclado não tem. Elas ficaram de fora.');
  const demais = j.avancadas.filter((x) => x.tipo === 'MACRO').slice(MACROS); // o limite é por perfil
  if (demais.length) { fora.push(...demais); avisar(`O arquivo tem mais de ${MACROS} teclas com macro. As que passaram disso ficaram de fora.`); }
  listaMacros(t, d, Array.from({ length: MACROS }, (_, i) => j.macros?.[i] ?? null)); // a lista do perfil também é substituída; os macros das teclas entram ao abrir a tela
  passo('teclas avançadas'); for (const { tecla, tipo, dados } of j.avancadas.filter((x) => !fora.includes(x))) { await t.gravarAvancada(tecla, tipo, dados); if (tipo === 'MACRO') copiaMacro(t, d, tecla, dados); }
  passo('luz');
  if (Object.keys(j.cores ?? {}).length) await t.pintar(Object.keys(j.cores).map(Number), new Map(Object.entries(j.cores).map(([k, v]) => [+k, v])));
  await t.mudarLuz(j.luz);
  if (j.quantoDeCor && d.quantoDeCor) await t.quantoDeCor(j.quantoDeCor);
  if (t.paws && j.paws) { passo('funções MadCat'); for (const [i, b] of Object.entries(j.paws)) if (d.paws[i]?.some((v, k) => v !== b[k])) await t.mudarAjuste(+i, b);
    for (const i of Object.keys(d.paws)) if (!j.paws[i] && +i > 0x95 && d.paws[i].some(Boolean)) await t.mudarAjuste(+i, [0, 0, 0, 0]); } // arquivo de antes da v5: a opção do fundo volta a desligada
  passo('pronto');
}
