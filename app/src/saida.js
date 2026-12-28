// Por onde saem os perfis exportados, nas quatro telas: um arquivo sozinho ou, em Exportar todos, um .zip com um por perfil. Importar todos lê esse .zip de volta (pedidos do Victor).
import { h, log } from './ui.js';
import { crc32 } from './gravador.js';

let caixa = null; // enquanto exporta todos: { arquivos, avisos }; enquanto importa todos: { perfil, avisos }; null = um perfil só
export const juntando = () => !!caixa?.arquivos;
const limpo = (s) => String(s).replace(/[^\p{L}\p{N} ._-]/gu, '').trim();

function baixar(blob, nome) {
  const a = h('a', { href: URL.createObjectURL(blob), download: nome });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export function entregar(texto, nome) {
  if (caixa) return void caixa.arquivos.push(texto);
  baixar(new Blob([texto], { type: 'application/json' }), nome); log('Perfil exportado.');
}
// aviso que não impede o resto: nos botões de todos, um de cada, só no fim
export const avisar = (texto) => (caixa ? void caixa.avisos.add(caixa.perfil ? `${caixa.perfil}:\n\n${texto}` : texto) : alert(texto));

// .zip sem compressão: [[nome, texto]]
export function zipar(arqs, t = new Date()) {
  const hora = t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1, dia = t.getFullYear() - 1980 << 9 | t.getMonth() + 1 << 5 | t.getDate(), cod = new TextEncoder();
  const bloco = (...c) => { const b = new Uint8Array(c.reduce((n, [k]) => n + k, 0)), v = new DataView(b.buffer); let p = 0; for (const [k, x] of c) { if (k === 4) v.setUint32(p, x, true); else v.setUint16(p, x, true); p += k; } return b; };
  const corpo = [], indice = []; let pos = 0, tam = 0;
  for (const [nome, texto] of arqs) {
    const n = cod.encode(nome), bin = cod.encode(texto), comum = [[2, 20], [2, 0x800], [2, 0], [2, hora], [2, dia], [4, crc32(bin)], [4, bin.length], [4, bin.length], [2, n.length], [2, 0]];
    indice.push(bloco([4, 0x02014b50], [2, 20], ...comum, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]), n);
    corpo.push(bloco([4, 0x04034b50], ...comum), n, bin); pos += 30 + n.length + bin.length; tam += 46 + n.length;
  }
  return new Blob([...corpo, ...indice, bloco([4, 0x06054b50], [2, 0], [2, 0], [2, arqs.length], [2, arqs.length], [4, tam], [4, pos], [2, 0])], { type: 'application/zip' });
}

// nomes: os dos perfis, na ordem. cada(i) põe o perfil i no teclado, lê e exporta; voltar() devolve o perfil de antes, mesmo se falhar.
// Faltou um perfil, nada é baixado: um .zip incompleto pareceria um backup inteiro
export async function exportarTodos({ teclado, nomes, cada, voltar }) {
  if (caixa) throw new Error('já está exportando');
  const c = caixa = { arquivos: [], avisos: new Set() };
  try {
    try {
      for (let i = 0; i < nomes.length; i++) { await cada(i); if (c.arquivos.length !== i + 1) throw new Error(`o perfil ${i + 1} não foi lido`); }
    } finally { await voltar(); }
  } finally { caixa = null; }
  baixar(zipar(c.arquivos.map((x, i) => [`${i + 1} - ${limpo(nomes[i]) || 'perfil'}.json`, x])), `${limpo(teclado) || 'teclado'} - ${nomes.length} perfis.zip`);
  log(`Todos os perfis exportados: ${nomes.length}.`);
  for (const a of c.avisos) alert(a);
}

// ---- importar todos ----
async function descompactar(buf) { // [[nome, bytes]] dos .json; aceita também o .zip refeito pelo Windows, com compressão
  const v = new DataView(buf), b = new Uint8Array(buf); let f = b.length - 22;
  while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--;
  if (f < 0) throw new Error('não é um .zip');
  const out = []; let p = v.getUint32(f + 16, true);
  for (let k = v.getUint16(f + 10, true); k > 0; k--) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('.zip estragado');
    const modo = v.getUint16(p + 10, true), crc = v.getUint32(p + 16, true), tam = v.getUint32(p + 20, true), n = v.getUint16(p + 28, true), onde = v.getUint32(p + 42, true), nome = new TextDecoder().decode(b.subarray(p + 46, p + 46 + n));
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    if (!/\.json$/i.test(nome) || nome.startsWith('__MACOSX')) continue;
    const ini = onde + 30 + v.getUint16(onde + 26, true) + v.getUint16(onde + 28, true), cru = b.slice(ini, ini + tam);
    if (modo !== 0 && modo !== 8) throw new Error('.zip com compressão desconhecida');
    const bin = modo ? new Uint8Array(await new Response(new Blob([cru]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : cru;
    if (crc32(bin) !== crc) throw new Error(`${nome}: arquivo estragado`);
    out.push([nome.split('/').pop(), bin]);
  }
  return out;
}
// escolhe o .zip (ou vários .json), confere TODOS os arquivos e pergunta; ainda não mexe no teclado. conferir(j) -> texto do erro ou nada.
// O número no começo do nome diz o perfil; sem ele em todos os arquivos, vale a ordem dos nomes. -> [{ i, nome, j }] ou null
export async function abrirTodos({ nomes, conferir }) {
  const arqs = await new Promise((ok) => { const i = h('input', { type: 'file', multiple: true, accept: '.zip,.json,application/zip,application/json', onChange: () => ok([...i.files]) }); i.addEventListener('cancel', () => ok([])); i.click(); });
  if (!arqs.length) return null;
  let l = [];
  try { for (const a of arqs) { const b = await a.arrayBuffer(); if (/\.zip$/i.test(a.name)) l.push(...await descompactar(b)); else l.push([a.name, new Uint8Array(b)]); } } catch (e) { log('Importar todos:', String(e?.message || e)); alert('Não foi possível ler o arquivo .zip. Nada foi mudado no teclado.'); return null; }
  if (!l.length) { alert('Não há nenhum perfil neste arquivo.'); return null; }
  if (l.length > nomes.length) { alert(`Há ${l.length} perfis no arquivo e este teclado tem ${nomes.length}. Nada foi mudado no teclado.`); return null; }
  l.sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
  const num = l.map(([n]) => +(/^(\d+) - /.exec(n)?.[1] ?? 0) - 1), vale = num.every((n) => n >= 0 && n < nomes.length) && new Set(num).size === l.length, lista = [];
  for (const [k, [nome, bin]] of l.entries()) {
    let j, erro; try { j = JSON.parse(new TextDecoder().decode(bin)); } catch { erro = 'Este arquivo não é um JSON válido.'; }
    erro ??= conferir(j);
    if (erro) { alert(`${nome}:\n\n${erro}\n\nNada foi mudado no teclado.`); return null; }
    lista.push({ i: vale ? num[k] : k, nome, j });
  }
  return confirm(`Substituir tudo destes perfis?\n\n${lista.map((x) => `${x.i + 1}. ${nomes[x.i]} ← ${x.nome}`).join('\n')}`) ? lista : null;
}
// cada(i, j) põe o perfil i no teclado e grava; voltar() devolve o de antes. Parou: avisa em qual perfil e não segue. -> deu certo
export async function importarTodos({ lista, nomes, cada, voltar }) {
  if (caixa) throw new Error('já está importando ou exportando');
  const c = caixa = { perfil: '', avisos: new Set() }; let onde = '', certo = true;
  const falhou = (e) => { certo = false; log('Importação interrompida:', String(e?.message || e)); };
  try {
    for (const { i, j } of lista) { onde = c.perfil = nomes[i]; await cada(i, j); await new Promise((r) => setTimeout(r, 1500)); } // o teclado salva um pouco depois da última mudança
    onde = '';
  } catch (e) { falhou(e); }
  try { await voltar(); } catch (e) { falhou(e); }
  caixa = null;
  for (const a of c.avisos) alert(a);
  if (certo) log(`Todos os perfis importados: ${lista.length}.`);
  else alert(onde ? `A importação parou no perfil "${onde}", que pode estar incompleto. Os anteriores foram importados e os seguintes não mudaram. Veja o log (clique na versão, embaixo do menu) e importe de novo.` : 'Os perfis foram importados, mas o teclado não voltou ao perfil de antes. Troque de perfil pelo app.');
  return certo;
}
export const NOTA_TODOS = 'Exportar todos baixa um .zip com um arquivo por perfil. Importar todos lê esse .zip e põe cada arquivo no perfil de mesmo número. Os nomes dos perfis no teclado não mudam.';
export const FALHA_TODOS = 'Não foi possível exportar todos os perfis, então nenhum arquivo foi baixado. Copie o log e envie para vermos.';
