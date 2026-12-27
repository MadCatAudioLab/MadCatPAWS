// Gravação simulada na família antiga (?demo&v1&gravador). Confere assinatura, ordem e endereços; as mesmas regras foram vistas no firmware 1.1.1 até o reinício. O modo de gravação responde como o WIN 68 HE MAX de verdade da captura de 27/12/2026 (nome "Spark IAP Device", "Boot V1.0.0", o 11 respondido duas vezes); os erros são suposição.
// ?falha= assina (recusa a assinatura) · bloco (recusa um) · mudo (para de responder) · cabo (cai no meio) · crc · sumiu (não volta) · permissao · outra (em gravação, informa outra placa)
// ?recuperar: começa já no modo de gravação
import { assinar, crcV1 } from './v1gravador.js';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
export function gravacaoV1(hid, novo, avisa) {
  const u = new URLSearchParams(location.search), falha = u.get('falha');
  const est = { boot: u.has('recuperar'), valido: true, mem: new Uint8Array(0x1a000).fill(0xee), blocos: 0, falhou: false, senha: null, livre: 0, permitido: true, comandos: [] };
  let parte = null; const serie = [...new TextEncoder().encode('SIMULADO00000001')];
  const uma = (n, quando = true) => falha === n && !est.falhou && quando && (est.falhou = true);
  async function trocar(boot, some) {
    await espera(40); const v = hid.dev; hid.dev = null; v.vivo = false; v.opened = false; avisa('disconnect', v);
    if (falha === 'permissao') est.permitido = false;
    await espera(900); est.boot = boot; est.senha = null; est.livre = 0; if (!some) { hid.dev = novo(); avisa('connect', hid.dev); }
  }
  const abre = (t) => { const ok = est.livre === t; est.livre = 0; return ok; };
  // devolve os dados da resposta, null = calado, undefined = não é comando de gravação
  function responder(p) {
    if (parte) {
      parte.b.set(p, parte.n); parte.n += 64; if (parte.n < 256) return null;
      const b = parte.b, o = b[4] | (b[5] << 8) | (b[6] << 16), n = b[8] | (b[9] << 8); parte = null; est.blocos++;
      if (uma('cabo', est.blocos === 200)) { trocar(true); return null; }
      if (uma('mudo', est.blocos === 200)) return null;
      if (!est.boot || est.livre !== 6 || uma('bloco', est.blocos === 200)) return [12, [5]];
      est.mem.set(b.subarray(10, 10 + n), o); return [12, [0, ...b.slice(4, 10)]];
    }
    const cmd = p[2], q = p.slice(4, 4 + p[1]);
    if (cmd < 8 || cmd > 14) return undefined;
    est.comandos.push(cmd);
    if (cmd === 12) { parte = { b: new Uint8Array(256), n: 64 }; parte.b.set(p); return null; }
    if (cmd === 8) {
      const t = q[0], base = [...q.slice(19, 35)], certa = assinar(base, t).every((x, i) => x === q[2 + i]), daVez = (t === 2 ? serie : est.senha)?.every((x, i) => x === base[i]);
      if (!certa || !daVez || uma('assina')) return [8, [6]];
      if (t !== 2) est.livre = t;
      est.senha = t === 2 ? serie.map((_, i) => (i * 37 + est.comandos.length * 11) & 255) : null;
      return [8, [0, t, 16, ...(est.senha ?? serie), 255, 255]];
    }
    if (cmd === 9) { if (!abre(3)) return [9, [5]]; est.valido = false; if (est.boot) est.mem.fill(255); return [9, [0, 255, 255, 255]]; }
    if (cmd === 10) { if (!abre(4)) return [10, [5]]; trocar(true); return [10, [0, 255, 255]]; }
    const n = q[4] | (q[5] << 8) | (q[6] << 16), crc = crcV1(est.mem.subarray(0, n)) ^ (cmd === 14 && uma('crc') ? 1 : 0);
    const conta = [0, ...q.slice(0, 8), crc & 255, crc >> 8, 255, 255];
    if (cmd === 14) return [14, conta];
    if (cmd === 11) { if (!abre(5) || (q[8] | (q[9] << 8)) !== crc) return [11, [5]]; est.valido = true; trocar(false, falha === 'sumiu'); return [11, conta, 2]; }
    return [cmd, [5]];
  }
  return { est, responder, outra: () => falha === 'outra' && est.boot };
}
