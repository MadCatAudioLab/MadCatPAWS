// AULA WIN 60 SE e WIN60 V2 simulados, com memória (?demo&aula=win60se, =win60v2). O WIN60 V2 tem número de placa inventado: serve para testar a recusa.
export function memoriaPhoton({ v2 = false, versao = [0, 1, 0, 1] } = {}) {
  const R = 5, C = 14, u = (v) => [v >> 8 & 255, v & 255], m = { sw: { 1: 0, 2: 0, 6: 3, 7: 0, 8: 0 }, nomes: {}, luz: [1, 1, 0, 60, 50], flags: 2, sono: 10, pal: [[255, 0, 0], [0, 255, 0]], perfis: [], cal: Array.from({ length: R }, () => Array(C).fill(1)), curso: {}, desc: [] };
  const F = [[41, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42], [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49], [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 0, 40], v2 ? [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 82, 229] : [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 0, 229], v2 ? [224, 227, 226, 0, 0, 0, 44, 0, 0, 230, -1, 80, 81, 79] : [224, 227, 226, 0, 0, 0, 44, 0, 0, 0, 230, 101, 228, -1]], cod = (h) => (h < 0 ? 0xf101 : h ? 0x1000 + h : 0);
  const perfil = () => (m.perfis[m.sw[7]] ??= { mapa: [0, 1, 2, 3].map((l) => F.map((f) => f.map((h) => (l ? (h ? 1 : 0) : cod(h))))), av: {}, perf: {}, mac: {} }), perf = (r, c) => (perfil().perf[`${r}-${c}`] ??= [0, 0, 0, ...u(1500), ...u(0), ...u(0), 0, 0, 0, 0, ...u(1500), ...u(300), ...u(300), 0, 0, 0, 0, 0].slice(0, 24));
  m.perfil = perfil; m.perf = perf;
  m.responder = (p) => {
    p = [...p]; const [, c, s, a, b, d, e] = p, r = [...p], por = (o, l) => { r.splice(o, l.length, ...l); return r.slice(0, 64); };
    if (c === 1 && s === 1) { r.fill(0, 3); por(3, v2 ? [2, 4, 1, 5, 0x40, 0, 0, 0] : [2, 4, 1, 4, 0x40, 0, 0, 0]); return por(43, [1, ...versao, 3, R, C, 4, 4, 1]); }
    if (c === 1 && s === 5) { if (a) m.nomes[b] = p.slice(5, 37); return por(5, [b, ...(m.nomes[b] ?? Array(32).fill(0))]); }
    if (c === 3 && s === 1) return por(5, perfil().mapa[a][b].flatMap(u));
    if (c === 4 && s === 1) { const k = `${a}-${b}-${d}`, P = perfil(); if (e) { if (p[7] === 0) { delete P.av[k]; P.mapa[a][b][d] = a ? 1 : cod(F[b][d]); } else if (p[7] === 0x40) { delete P.av[k]; P.mapa[a][b][d] = p[8] << 8 | p[9]; } else { P.av[k] = p.slice(7, 40); if ([0xea, 0xe2].includes(p[7])) { const o = `${a}-${p[10]}-${p[11]}`; P.av[o] = [p[7], p[10], p[11], p[8], p[9], p[14], p[15], p[12], p[13], ...p.slice(16, 40)]; } } } r.fill(0, 7); return por(7, P.av[k] ?? [0x40, ...u(P.mapa[a][b][d])]); }
    if (c === 4 && s === 2) { const P = perfil(), M = (P.mac[d === undefined ? 0 : d] ??= { h: [0, 0, 0, 0, 0], p: {} }); if (!a && !b) return por(5, [1, 16, 1, 0]); if (b === 1) { if (a) M.h = p.slice(6, 11); return por(6, M.h); } if (b === 2) { if (a) M.p[e] = p.slice(7, 63); return por(7, M.p[e] ?? Array(56).fill(0)); } }
    if (c === 4 && s === 3) { if (d) { perfil().perf[`${a}-${b}`] = p.slice(6, 30); return por(5, [1]); } r.fill(0, 5); return por(5, [0, ...perf(a, b)]); }
    if (c === 4 && [4, 8, 10].includes(s)) return por(6, Array.from({ length: C }, (_, k) => u(s === 8 ? Math.round((m.curso[`${a}-${k}`] ?? 0) * 1000) : 2000)).flat());
    if (c === 4 && s === 9) return por(6, m.cal[a]);
    if (c === 5 && s === 1) return por(3, [1, 0, 1, R, C, 20]);
    if (c === 5 && s === 2) return por(5, F[b].map((x) => (x ? 2 : 0)));
    if (c === 6 && s === 1) { if (b) { m.flags = p[8]; m.sono = p[9] << 8 | p[10]; } return por(5, [0, 0, 0, m.flags, ...u(m.sono)]); }
    if (c === 6 && s === 2) { if (b) m.luz = p.slice(5, 10); return por(5, m.luz); }
    if (c === 6 && s === 3) { if (b) m.pal = Array.from({ length: p[7] }, (_, i) => p.slice(8 + i * 3, 11 + i * 3)); return por(5, [0, 1, m.pal.length, ...m.pal.flat()]); }
    if (c === 7 && s === 1) { if (a) { m.sw[b] = d; if (b === 1 && d) m.cal = m.cal.map((l) => l.map(() => 0)); } return por(5, [m.sw[b] ?? 0]); }
    m.desc.push(p.slice(0, 14)); return null;
  };
  return m;
}
