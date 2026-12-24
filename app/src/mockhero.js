// AULA HERO simulado, com memória (?demo&aula=hero). Também foi ligado ao hub oficial para conferir os pacotes (24/12/2026).
// `responder(pedido)` devolve os 63 bytes da resposta, ou null quando o teclado fica calado.
export function memoriaHero({ uuid = 0x110000000003, versao = 0x0320, precisao = 10, posicoes = null } = {}) {
  const base = { 1: 0x29, 14: 0x35, 25: 0x2d, 26: 0x2e, 27: 0x2a, 28: 0x2b, 41: 0x31, 42: 0x39, 54: 0x28, 55: 0x20000, 66: 0x200000, 67: 0x10000, 68: 0x80000, 69: 0x40000, 70: 0x2c, 71: 0x400000, 72: 0x0d000000, 73: 0x100000, 74: 0x52, 75: 0x51, 76: 0x50, 77: 0x4f, 98: 0x49, 99: 0x4c, 102: 0x4b, 103: 0x4e, 95: 0x46, 96: 0x47, 97: 0x48, 100: 0x4a, 101: 0x4d, 104: 0x65, 78: 0x53, 79: 0x54, 80: 0x55, 81: 0x56, 82: 0x57, 83: 0x58, 84: 0x63, 85: 0x62, 86: 0x59, 87: 0x5a, 88: 0x5b, 89: 0x5c, 90: 0x5d, 91: 0x5e, 92: 0x5f, 93: 0x60, 94: 0x61 };
  const linha = (de, l) => l.forEach((v, i) => { base[de + i] = v; });
  linha(2, [58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69]); linha(15, [30, 31, 32, 33, 34, 35, 36, 37, 38, 39]);
  linha(29, [20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48]); linha(43, [4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52]); linha(56, [29, 27, 6, 25, 5, 17, 16, 54, 55, 56]);
  const u16 = (b, i) => b[i] << 8 | b[i + 1], par = (v) => [v >> 8 & 255, v & 255], u32 = (v) => [v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255];
  const m = { base, mapa: {}, conf: { 1: [2, 0, 0, 80, 255, 15, 2], 6: [3, 0, 255, 0, 0, 3, 2], 0x11: [0], 0x13: [10], 0x15: [0], 0x17: [4], 0x18: [0], 0x19: [1], 0x21: [0] }, perfil: 0, nomes: {}, curso: {}, rt: {}, morta: {}, tipo: {}, cor: {}, av: {}, macros: [255, 255], apertadas: {}, calib: {}, log: [], uuid };
  const tecla = (p, c) => m.mapa[p]?.[c] ?? (p & 3 ? 0 : base[c] ?? 0);
  const ficha = { 0x93: ['curso', 5, () => [...par(1200 / precisao), 0]], 0x99: ['rt', 8, () => [0, ...par(300 / precisao), ...par(300 / precisao), 0]], 0x96: ['morta', 8, () => [...par(100 / precisao), ...par(100 / precisao), 0, 1]], 0x95: ['tipo', 3, () => [1]], 0x86: ['cor', 5, () => [0, 0, 0]] };
  m.quadro = (cab, d) => { const p = new Uint8Array(63); p.set([...cab.slice(0, 5), d.length, ...d]); p[62] = 255 - (p.slice(0, 62).reduce((a, b) => a + b, 9) & 255); return p; };
  m.responder = (p) => {
    const [cmd, sub, tp, , , tam] = p, d = [...p.slice(6, 6 + tam)], ok = (x = d) => m.quadro(p, x);
    if (255 - (p.slice(0, 62).reduce((a, b) => a + b, 9) & 255) !== p[62]) return null;
    m.log.push([...p]);
    if (cmd === 0x82) return ok({ 1: [...par(Math.floor(uuid / 2 ** 32)), ...u32(uuid >>> 0)], 2: [versao & 255, versao >> 8], 3: [0xfe, 0xff, 0x01, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4: [40, 0x7f], 6: [precisao], 8: [precisao], 0x0a: [68, 20, 0, 0, 0], 0x0d: [0x1f, 16, 0, 8, 0], 0x0f: [0, 0x7f] }[sub] ?? []);
    if (cmd === 0x83) return ok(Array.from({ length: tam / 2 }, (_, i) => { const c = u16(d, i * 2); return [...par(c), ...u32(tecla(sub, c))]; }).flat());
    if (cmd === 3) { m.mapa[sub] ??= {}; for (let i = 0; i + 5 < d.length; i += 6) m.mapa[sub][u16(d, i)] = ((d[i + 2] << 24) | (d[i + 3] << 16) | (d[i + 4] << 8) | d[i + 5]) >>> 0; return ok(); }
    if (cmd === 0x84) return ok(m.conf[sub] ?? [0]);
    if (cmd === 4) { m.conf[sub] = [...p.slice(6, 6 + Math.max(tam, sub === 1 || sub === 6 ? 7 : tam))]; return ok(); }
    if (cmd === 0x90) return ok([m.perfil]);
    if (cmd === 0x10) { m.perfil = d[0]; return ok(); }
    if (cmd === 0x9a) return ok(m.nomes[sub] ?? [255]);
    if (cmd === 0x1a) { m.nomes[sub] = d; return ok(); }
    if (cmd === 0x11) { delete m.mapa[sub]; return ok(); }
    if (cmd === 0x87) return ok([100, 0]);
    if (ficha[cmd]) { const [n, , padrao] = ficha[cmd]; return ok(Array.from({ length: tam / 2 }, (_, i) => { const c = u16(d, i * 2); return [...par(c), ...(m[n][c] ?? padrao())]; }).flat()); }
    if (ficha[cmd | 0x80] && (cmd !== 6 || p[3])) { const [n, t] = ficha[cmd | 0x80]; for (let i = 0; i + t <= d.length; i += t) m[n][u16(d, i)] = d.slice(i + 2, i + t); return ok(); }
    if (cmd === 0x92) { const l = m.av[sub] ??= {}; if (!tam) return ok(Object.keys(l).flatMap((c) => par(+c))); const x = l[u16(d, 0)], r = m.quadro([cmd, sub, x?.tp ?? 0, 1, 0], x?.d ?? d); return r; }
    if (cmd === 0x12) {
      const l = m.av[sub] ??= {}, corpo = [...p.slice(6, 62)], dupla = tp === 4 || tp === 7, cs = dupla ? [u16(corpo, 1), u16(corpo, 3)] : [u16(corpo, 0)];
      const apaga = (c) => { const v = l[c]; if (!v) return; for (const k of v.cs) delete l[k]; };
      cs.forEach(apaga); if (tp) for (const c of cs) l[c] = { tp, cs, d: corpo.slice(0, { 1: 8, 2: 12, 3: 42, 4: Math.max(tam, 6), 5: 3 + corpo[2] * 6, 6: Math.max(6, tam), 7: 5 }[tp]) };
      return ok();
    }
    if (cmd === 5) { if (!p[4]) m.novo = []; m.novo.push(...d); if (p[4] === p[3] - 1) m.macros = m.novo; return ok(); }
    if (cmd === 0x85) return ok(m.macros.slice(sub << 8 | tp, (sub << 8 | tp) + tam));
    if (cmd === 0x94) return sub === 5 ? ok(Array.from({ length: tam / 2 }, (_, i) => [d[i * 2], d[i * 2 + 1], ...par(2900), ...par(1700)]).flat()) : ok();
    if (cmd === 0x98) return sub === 1 ? ok(Array.from({ length: tam / 2 }, (_, i) => { const c = u16(d, i * 2), v = m.apertadas[c] ?? 0; return [...par(c), ...par(Math.round(v * 1000 / precisao)), ...par((v > 1 ? 0x8000 : 0) | (2900 - Math.round(v * 350)))]; }).flat()) : ok();
    return null;
  };
  return m;
}
