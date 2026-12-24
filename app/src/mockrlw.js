// AULA WIN 60 HE e WIN 68 HE (Standard) simulados, com memória (?demo&aula=win60, =win68). Também foi ligado ao hub oficial (24/12/2026).
export function memoriaRlw({ win68 = false } = {}) {
  const T = 132, m = { base: Array(T * 4).fill(0), fn: Array(T * 4).fill(0), cor: [Array(396).fill(0), Array(396).fill(0)], sw: Array(T).fill(1), dz: Array.from({ length: T * 2 }, () => 2), tg: {}, av: {}, mac: {}, luz: [0, 4, 2, 255, 0, 0, 0, 0, 0, 0, 0, 0], lat: [4, 3, 2, 255, 0, 0, 0, 0, 0, 0, 0, 1], prcs: Array(80).fill(0), liga: 0, taxa: 8, trava: Array(8).fill(0), teste: 0, calib: 0, slot: 0 };
  const q = (c, s, pag, d, n = d.length) => { const r = Array(63).fill(0); r.splice(0, 5, c, s, pag >> 8, pag & 255, n); r.splice(5, d.length, ...d); return r; };
  const paginas = (c, s, l, t) => Array.from({ length: Math.ceil(l.length / t) }, (_, i) => q(c, s, i, l.slice(i * t, i * t + t)));
  const texto = (i, t) => q(13, 0, i, [...new TextEncoder().encode(t)]);
  const poe = (l, p, t) => l.splice((p[2] << 8 | p[3]) * t, p[4], ...p.slice(5, 5 + p[4]));
  m.responder = (p) => {
    p = [...p]; const [c, s] = p, ok = () => q(c, s, 0, [], 0);
    if (c === 1) return q(1, 0, 0, [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0x7f, 0, 1, 1, 0], 17);
    if (c === 13) return (m.n13 = !m.n13) ? texto(1, 'Apr 15 2026,11:20:35') : texto(0, `W669,34,KB,SI,${win68 ? 'SI2828KZHEARGB' : 'SI2825KZHEARGB'},V3.17.08`);
    if (c === 10) return q(10, 0, 0, [2, 1, 3, 9, 4, 0, 14, 15, 6, 7, 11, 12, 8, 16, 0xa5, 0x5a, 4, 4]);
    if (c === 2) return q(2, 0, 0, [0xa5, 0x5a, 4, 4]);
    if (c === 7 || c === 8) { const k = c === 7 ? 'luz' : 'lat'; if (s === 1) return q(c, 0, 0, m[k]); m[k] = p.slice(5, 17); return ok(); }
    if (c === 9) { if (s === 0x20) return q(9, m.slot, 0, []); if (s & 0x80) return paginas(9, s, m.cor[s & 1], 54); poe(m.cor[s & 1], p, 54); m.slot = s & 1; return ok(); }
    if (c === 14) return q(14, 0, 0, [2, 0x22, 14, 10, 2, 2, 0x22, 0x12, 0x1e, 0x3e, 14, 0x2e, 0x3e, 0x20, 0x20, 0x20, 0, 0, 0, 0, 0, 0]);
    if (c === 20 && !s && p[4] === 1 && !p[5]) { m.trava = p.slice(12, 20); return ok(); }
    if (c === 23) return ok();
    if (c === 24) { if (s & 0x80) return paginas(24, s, s === 0x82 ? m.fn : m.base, 56); poe(s === 2 ? m.fn : m.base, p, 56); return ok(); }
    if (c === 25) { const n = s & 15; if (s & 0x80) return paginas(25, s, m.mac[n] ?? Array(256).fill(255), 58); poe(m.mac[n] ??= Array(256).fill(255), p, 58); return ok(); }
    if (c === 33) {
      if (p[5] === 9) { if (p[6]) { m.taxa = p[7]; return null; } return q(33, 0, 0, [9, m.taxa]); }
      if (p[5] === 4) return q(33, 0, 0, [4, 0x54, 1, 1, 1, 8]);
      if (p[5] === 5) { const t = m.tg[p[6] * 22 + p[7]] ?? [0, 170, 1, 1]; return q(33, 0, 0, [5, t[0], t[1] & 255, t[1] & 255, t[2] & 255, t[3] & 255, t[1] >> 8, t[1] >> 8, t[2] >> 8, t[3] >> 8, p[6], p[7]]); }
      if ([2, 3].includes(p[5])) { m.teste = p[5] === 2 ? 1 : 0; return ok(); }
      if ([8, 15, 16].includes(p[5])) { m.calib = p[5] === 15 || (p[5] === 8 && !p[6]) ? 1 : 0; return ok(); }
      if ([0, 12, 13].includes(p[5])) { for (let i = 0; i < T; i++) if (p[6 + i % 22] >> Math.floor(i / 22) & 1) m.tg[i] = [p[5], p[28] | p[32] << 8, p[30] | p[34] << 8, p[31] | p[35] << 8]; return ok(); }
      return null;
    }
    if (c === 34) { if (s === 0x80) return Array.from({ length: 40 }, (_, i) => q(34, 0x80, i, (m.av[i] ?? Array(40).fill(0)).slice(0, 40), 40)); m.av[s] = p.slice(5, 45); return ok(); }
    if (c === 36) { if (s === 2) return q(36, 2, 0, [m.liga, 0, 0, 0, 0xfa, 0xe5]); if (s === 1) return paginas(36, 1, m.prcs, 40); if (s === 3) { m.liga = p[5]; return ok(); } if (!s) { poe(m.prcs, p, 40); return ok(); } }
    if (c === 37) { if (!s) return q(37, 0, 0, [0, 4, 1, 2, 3, 5]); if (s === 2) return paginas(37, 2, m.sw, 58); if (s === 1) { poe(m.sw, p, 58); return ok(); } }
    if (c === 38) { if (!s) return paginas(38, 0, m.dz, 58); if (s === 1) { poe(m.dz, p, 58); return ok(); } }
    return null;
  };
  m.move = (i, mm) => { const v = Math.round(mm * 100); return q(33, 0, 0, [1, Math.floor(i / 22), i % 22, v & 255, v >> 8]); };
  m.pronta = (l) => { const k = Array(22).fill(0); for (const i of l) k[i % 22] |= 1 << Math.floor(i / 22); return q(33, 0, 0, [8, 1, ...k]); };
  return m;
}
