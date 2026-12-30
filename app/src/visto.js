// O que o app leu ou gravou por último no perfil atual. Serve só para saber se um aviso de "mesmo perfil" foi o padrão de fábrica pela tecla
// ou apenas a tecla do perfil atual apertada de novo (os dois chegam iguais). Nada aqui manda comando que muda o teclado.
const LUZ = ['open', 'mode', 'luminance', 'speed', 'direction', 'selectStaticColor'];
let tipo; // LED simples ou duplo: a leitura da luz precisa do mesmo tipo que a tela usou
let base = null, paleta = null, pintadas = 0, sumiu = -1e9; const curso = new Map();
export const esquecer = () => { base = paleta = null; pintadas = 0; curso.clear(); };
const daTecla = (a) => !a?.area || a.area === 'Keyboard';
const conta = (f) => { const n = f.flat().filter((c) => c?.isCustom).length; if (!n && pintadas) sumiu = performance.now(); pintadas = n; };
export const avisoDeLuz = (d) => { if (base && daTecla(d)) base = { ...base, ...d }; };
export function ver(nome, [a, t], r) {
  if (/etLightingBase$/.test(nome) && daTecla(a)) tipo = t;
  if (nome === 'setLightingBase') { if (daTecla(a)) base = { ...base, ...a.data }; }
  else if (nome === 'setLightingPalette') { if (daTecla(a)) paleta = a.data.staticColors; }
  else if (nome === 'setPerformance') curso.set(`${a.row}-${a.col}`, { ...a });
  else if (r instanceof Promise && /^get(LightingBase|LightingPalette|LightingCustom|Performance)$/.test(nome)) r.then((v) => {
    if (nome === 'getLightingCustom') { if (Array.isArray(v)) conta(v); }
    else if (nome === 'getPerformance') { if (v && !v.error) curso.set(`${a.row}-${a.col}`, v); }
    else if (daTecla(a)) { if (nome === 'getLightingBase') base = v; else paleta = v?.staticColors; }
  }, () => {});
}
const cores = (p) => JSON.stringify(p?.map(({ R, G, B }) => [R, G, B]));
const outro = (x, y) => (typeof x === 'number' && typeof y === 'number' ? Math.abs(x - y) > 0.011 : x !== y); // o teclado arredonda o curso
// kb = o SDK direto, sem passar pelo registro. quando = hora do aviso
export async function mudouPorFora(kb, quando) {
  if (sumiu > quando - 1500) return true; // as teclas pintadas apagaram junto com o aviso
  const b = base, p = paleta;
  if (b) { const n = await kb.getLightingBase({ area: 'Keyboard', config: 'Base' }, tipo); if (LUZ.some((k) => b[k] !== undefined && n?.[k] !== undefined && b[k] !== n[k])) return true; }
  if (p) { const n = await kb.getLightingPalette({ area: 'Keyboard', config: 'Palette' }); if (n?.staticColors && cores(n.staticColors) !== cores(p)) return true; }
  for (const [id, v] of [...curso]) {
    const [row, col] = id.split('-').map(Number), n = await kb.getPerformance({ row, col });
    if (n && !n.error && Object.keys(v).some((k) => k !== 'calibrate' && k in n && typeof v[k] !== 'object' && outro(v[k], n[k]))) return true;
  }
  return false;
}
