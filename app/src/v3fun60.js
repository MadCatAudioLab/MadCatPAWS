// MonsGeek FUN60 Ultra (2307 v306) e FUN60 Pro (2304 v309): mapas de fábrica lidos do firmware oficial no simulador. Usados pela demo e por Restaurar (firmware MadCatPAWS).
// FUN60 Ultra: fileiras como na memória do teclado (a 0 fica vazia). FUN_FN: fileira, coluna e os 4 bytes, no Windows; FUN_MAC troca o que muda no Mac
const FUN = [[], [41, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42], [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49], [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 0, 40], [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229], [224, 0, 227, 226, 0, 0, 44, 0, 0, 230, -1, 101, 228]];
const FUN_FN = { 1: [0, 0, 53, 0], 17: [10, 3, 0, 0], 20: [14, 0, 0, 0], 26: [14, 0, 1, 0], 28: [3, 0, 146, 1], 32: [14, 0, 2, 0], 33: [8, 0, 4, 0], 38: [14, 0, 5, 0], 39: [8, 0, 4, 1], 41: [10, 8, 0, 0], 44: [14, 0, 6, 0], 45: [8, 0, 4, 2], 50: [0, 0, 73, 0], 51: [8, 0, 4, 3], 52: [3, 0, 226, 0], 57: [10, 12, 0, 0], 58: [3, 0, 234, 0], 59: [10, 11, 0, 0], 62: [0, 0, 70, 0], 63: [13, 3, 1, 0], 64: [3, 0, 233, 0], 68: [13, 2, 2, 0], 69: [13, 3, 2, 0], 70: [13, 5, 0, 0], 74: [13, 2, 1, 0], 79: [0, 0, 76, 0], 80: [13, 5, 1, 0], 81: [13, 1, 0, 0] };
for (let i = 1; i <= 12; i++) FUN_FN[i * 6 + 1] = [0, 0, 57 + i, 0]; // Fn + números = F1 a F12
const FUN_MAC = { ...FUN_FN, 7: [3, 0, 112, 0], 13: [3, 0, 111, 0], 17: null, 19: [0, 0, 224, 82], 25: [18, 0, 227, 44], 43: [3, 0, 182, 0], 49: [3, 0, 205, 0], 55: [3, 0, 181, 0], 61: [3, 0, 226, 0], 67: [3, 0, 234, 0], 73: [3, 0, 233, 0] };
const cheio = (f) => Array.from({ length: 128 }, (_, i) => f[i] ?? [0, 0, 0, 0]);
export const FABRICA = Array.from({ length: 128 }, (_, i) => { const u = FUN[i % 6][Math.floor(i / 6)] ?? 0; return u === -1 ? [10, 1, 0, 0] : [0, 0, u, 0]; });
export const FABRICA_FN = [FUN_FN, FUN_FN, FUN_MAC, FUN_MAC].map(cheio); // Windows Fn1 e Fn2, Mac Fn1 e Fn2
// FUN60 Pro (2304 v309, só com cabo): a fileira de baixo muda de lugar e a Fn não traz as teclas de conexão. O resto é igual ao Ultra
const PRO = FABRICA.map((x) => [...x]); Object.assign(PRO, { 59: [0, 0, 0, 0], 65: [0, 0, 230, 0], 71: [10, 1, 0, 0], 77: [0, 0, 101, 0], 83: [0, 0, 228, 0] });
const PRO_FN = FABRICA_FN.map((f) => { const m = f.map((x) => [...x]); for (const k of [20, 26, 32, 38, 41, 44, 59]) m[k] = [0, 0, 0, 0]; m[56] = [10, 5, 3, 0]; m[65] = [10, 11, 0, 0]; return m; });
// firmware MadCatPAWS: a Fn1 é a de fábrica sem "trocar Fn1/Fn2" (Fn + R-Alt); a Fn2 e a Fn3 vêm vazias. Ordem de sfDe (v3.js)
export const camadasPatch = (id, semMac = false) => { const f = FABRICAS[id][1], fn1 = (m) => m.map((v) => (v[0] === 10 && (v[1] === 11 || (semMac && v[1] === 5)) ? [0, 0, 0, 0] : [...v])), nada = () => cheio({}); return [fn1(f[0]), nada(), fn1(f[2]), nada(), nada(), nada()]; };
export const FABRICAS = { 2307: [FABRICA, FABRICA_FN], 2304: [PRO, PRO_FN] };
