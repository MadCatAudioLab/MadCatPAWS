// A indicação de perfil (B) no desenho do teclado, por cima da iluminação (A). O `05 03` só devolve a A, copiada antes de a B ser pintada: enquanto a B
// toca primeiro, ele repete o quadro zero da A, parado. Aqui a B é refeita com o ajuste lido do teclado e a hora da troca, na mesma conta do firmware (indica.c).
import { hexToRgb } from './ui.js';
import { brilhoEfeito } from './previas.js';
import { quadroEm, duracaoPadrao } from './padraoluz.js';

const ENTRA = 400, SEM = { a: 1, b: 0, cores: null, some: false, parte: null };

// O que vale t ms depois de entrar no perfil (t = Infinity: já estava nele). v = ajuste (lerAviso), padrao = B capturada.
// a = quanto a iluminação aparece; b = quanto a indicação cobre; some = o fundo das teclas dela apaga (intervalo das piscadas)
export function momento(v, padrao, t) {
  if (!v?.ligado || v.versao < 7 || (v.cap && !padrao)) return SEM;
  const entrou = Number.isFinite(t), sobe = v.suave * 10, cai = v.fade * 100, pisca = !v.cap && !v.efeito, on = v.on * 10, off = v.off * 10, per = on + off;
  if (pisca && !per) return SEM;
  const vel = Math.max(5, v.velCap), d = v.cap ? duracaoPadrao(padrao) * 50 / vel : v.manter ? 0 : pisca ? v.n * per - off + (v.fica ? 0 : cai) : v.dur * 100;
  let a = 1;
  if (v.antes && entrou) {
    let fim = d || v.espera * 100 || 2000, entra = ENTRA;
    // da v20 em diante a iluminação sobe enquanto a indicação some, sem pausa no escuro; antes, só depois que ela acabava
    if (v.versao >= 20 && d) { entra = Math.min(fim, Math.max(Math.min(ENTRA, d / 2), pisca && v.fica ? 0 : pisca ? cai : Math.min(cai, d / 2))); fim -= entra; }
    a = Math.min(1, Math.max(0, (t - fim) / entra)) ** 2;
  }
  if (!entrou && !v.manter && !(pisca && v.fica)) return SEM; // só toca ao entrar
  const x = entrou ? t : 1e7 + performance.now(); // já estava no perfil: a hora certa não se sabe, mas anda
  let k = 1, some = false;
  if (!pisca) {
    if (d && x >= d) return { ...SEM, a };
    const c = d ? Math.min(cai, d / 2) : 0;
    if (x < sobe) k = x / sobe; else if (d && d - x < c) k = (d - x) / c;
  } else if (!v.manter && x >= v.n * per - off) {
    const r = x - (v.n * per - off);
    if (!v.fica) { if (r >= cai) return { ...SEM, a }; k = 1 - r / cai; }
  } else {
    const y = x % per, s = Math.min(sobe, on), c = Math.min(cai, off);
    if (y < on) { if (y < s) { some = x >= per; k = y / s; } } else { some = true; k = y - on < c ? 1 - (y - on) / c : 0; }
  }
  return { a, b: k * k, some, x };
}

// frame = grade lida do teclado ([linha][coluna]); dona = LEDs da tecla do perfil. Devolve a grade com a indicação por cima, ou null se ela não muda nada
export function comIndicacao(frame, v, padrao, t, dona, apagada = false) {
  const m = momento(v, padrao, t);
  if (m.a === 1 && !m.b && !m.some) return null;
  const cor = new Map(); // LED (linha * 15 + coluna) -> [r, g, b]
  if (m.b || m.some) {
    if (v.cap) quadroEm(padrao, m.x * Math.max(5, v.velCap) / 50).forEach((c, i) => c && cor.set(i, c));
    else {
      const poe = (hex, x) => { const { R, G, B } = hexToRgb(hex), l = v.efeito > 1 ? brilhoEfeito(v.efeito, x, m.x * v.vel / 80) : 1; cor.set(x, [R * l, G * l, B * l]); };
      v.cores[0].teclas.forEach((x) => poe(v.cores[0].cor, x));
      if (v.tambem || !v.cores.some((g) => g.teclas.size)) dona.forEach((x) => poe(v.cores[0].cor, x));
      v.cores.slice(1).forEach((g) => g.teclas.forEach((x) => poe(g.cor, x)));
    }
  }
  return frame.map((l, r) => l?.map((c, i) => {
    const q = i < 15 ? cor.get(r * 15 + i) : null, f = c && !apagada ? [c.R, c.G, c.B].map((z) => z * m.a) : [0, 0, 0];
    // onde a indicação está, o fundo é a iluminação inteira assim que ela começa a entrar, como no firmware
    const [R, G, B] = q ? f.map((z, n) => Math.round((m.some || !m.a ? 0 : z / m.a) * (1 - m.b) + q[n] * m.b)) : f.map(Math.round);
    return c || q ? { R, G, B } : c;
  }));
}
