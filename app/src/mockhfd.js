// AULA MINI 60/68 HE e F75 HE simulados, com memória (?demo&aula=mini60, =mini68, =f75). Mesmos blocos que foram ligados ao hub oficial (24/12/2026).
export function memoriaHfd({ vid = 0x0c45, pid = 0x80b2, switches = 0 } = {}) {
  const T = { 0x10: 56, 0x11: 56, 0x12: 512, 0x13: 16, 0x14: 512, 0x15: 1024, 0x16: 512, 0x17: 1024, 0x18: 1024 }, m = { b: {}, vivo: false, calib: false, log: [] };
  for (const [c, n] of Object.entries(T)) m.b[c] = Array(n).fill(0);
  m.b[0x10].splice(4, 6, vid & 255, vid >> 8, pid & 255, pid >> 8, 0x05, 1); m.b[0x11].splice(0, 18, 0, 1, 0, 10, 0, 6, 0, 0, 10, 10, 0, 1, 0, 0, 1, 0, 0, 1);
  m.b[0x13].splice(0, 16, 1, 255, 0, 0, 255, 0, 0, 0, 0, 4, 3, 0, 0, 0, 0xaa, 0x55);
  for (let k = 0; k < 128; k++) { m.b[0x17].splice(k * 8, 8, switches, 0, 120, 0, 0, 0, 0, 0); m.b[0x14].splice(k * 4, 4, k, 0, 0, 0); }
  m.responder = (p) => {
    const [aa, c, n, lo, hi] = p, end = lo | hi << 8; if (aa !== 0xaa) return null; const r = Array(64).fill(0); r.splice(0, 8, 0x55, ...p.slice(1, 8));
    if (T[c]) { r.splice(8, n, ...Array.from({ length: n }, (_, i) => m.b[c][end + i] ?? 0)); return r; }
    if (T[c - 16]) { m.b[c - 16].splice(end, n, ...p.slice(8, 8 + n)); r.splice(8, n, ...p.slice(8, 8 + n)); return r; }
    if (c === 0x66) m.vivo = true; else if (c === 0x67) m.vivo = false; else if (c === 0x64) m.calib = true; else if (c === 0x65) m.calib = false; else if (c === 0x0f && n === 5) { m.limpou = true; return []; } else return null;
    return r;
  };
  // movimento de uma tecla, em mm
  m.move = (k, mm, ok = false) => { const v = Math.round(mm * 100), r = Array(64).fill(0); r.splice(0, 14, 0x55, 0xfb, k, ok ? 1 : 0, 0, 12, 0, 6, 0, 8, v & 255, v >> 8, 0x54, 1); return r; };
  return m;
}
