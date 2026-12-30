// Família antiga (v1): os modelos de que conhecemos o firmware (oficiais 1.1.1 dos dois e 1.1.4 do WIN 68 lidos, com o firmware MadCatPAWS). O WIN 68 HE MAX roda o mesmo programa do WIN 60, com outro mapa, outros sensores e 68 LEDs.
// fabrica = teclas de fábrica por camada, fileiras 1 a 5, por coluna; o que faltar é △ (1). fabricaMac = o conjunto Mac, só no firmware original. ledInverso = as fileiras de LED ímpares vão da direita para a esquerda
const N = [41, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 45, 46, 42], Q = [43, 20, 26, 8, 21, 23, 28, 24, 12, 18, 19, 47, 48, 49], A = [57, 4, 22, 7, 9, 10, 11, 13, 14, 15, 51, 52, 0, 40], Z = [225, 0, 29, 27, 6, 25, 5, 17, 16, 54, 55, 56, 229];
const base68 = (win, alt) => [[...N, 73], [...Q, 76], [...A, 75], [...Z, 82, 78], [224, win, alt, 0, 0, 0, 44, 0, 0, 230, 0xf001, 228, 80, 81, 79]], v = (n) => Array(n).fill(1);
const fn68 = [...v(10), 71, 74, 77, 1, 0xf311], meio68 = [1, 0xf101, 0xf102, ...v(7), 70, 72, 1, 1, 0xf310], shift68 = [...v(13), 0xf312, 1], pe68 = (trava) => [1, trava, ...v(4), 0xf100, ...v(4), 0xf002, 0xf315, 0xf313, 0xf314];
export const MODELOS_V1 = {
  167909634: { nome: 'WIN 60 HE MAX', leds: 61, ledInverso: 1, exe: 'WIN60_HE_MAX_V1.1.1.exe', fabrica: [
    [N, Q, A, Z, [224, 227, 226, 0, 0, 0, 44, 0, 0, 230, 101, 228, 0xf001]],
    [[53, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 0xf317], [0xf310, 0x1183, 82, 0x10ea, 0x10e9, 0x10e2, 0x10b6, 0x10b5, 0x10cd, 0x118a, 0x1223, 0x1194, 0x1192, 0xf311], [1, 80, 81, 79, 0xf312, 0xf324, 1, 0xf313, 1, 1, 74, 73, 1, 1], [1, 1, 0xf101, 0xf102, 1, 1, 1, 1, 77, 75, 78, 76, 1], [1, 0xf309, 0xf314, 1, 1, 1, 0xf100, 1, 1, 0xf315, 1, 1, 1]]] },
  100800769: { nome: 'WIN 68 HE MAX', leds: 68, ledInverso: 0, exe: 'WIN68_HE_MAX_V1.1.1.exe',
  // predefinições (feitas para a fileira de baixo do MK60): coluna de lá -> coluna daqui. A Fn2 fica na tecla Fn, e voltar, tocar e avançar vão para as setas
  pe: { 0: 0, 1: 1, 2: 2, 6: 6, 10: 9, 12: 11, 13: 10 }, peFn2: { 10: 12, 11: 13, 12: 14 },
  fabrica: [
    base68(227, 226),
    [[53, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 1, 0xf317], fn68, meio68, shift68, pe68(0xf309)],
    [[1, 0x1194, 0x1223, 0x118a, 0x1183, 0x10b6, 0x10b5, 0x10cd, 0x10b7, 0x10e9, 0x10ea, 0x10e2, 0x1192, 1, 1]]],
  fabricaMac: [ // F11 não existe na Fn1 do Mac e o F12 fica no lugar dela: é assim no firmware da AULA
    base68(226, 227),
    [[53, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 69, 1, 1, 0xf317], fn68, meio68, shift68, pe68(1)],
    [[1, 0x1070, 0x106f, 0x6152, 0x681b, 1, 1, 0x10b6, 0x10cd, 0x10b5, 0x10e2, 0x10ea, 0x10e9, 1, 1]]] },
};
// a 1.1.4 só muda uma tecla de fábrica: Fn1 + Caps escolhe a cor dos efeitos (0xF344)
const com114 = (m) => { const f = (c) => c.map((x, i) => (i === 1 ? x.map((l, k) => (k === 2 ? [0xf344, ...l.slice(1)] : l)) : x)); return { ...m, fabrica: f(m.fabrica), ...(m.fabricaMac ? { fabricaMac: f(m.fabricaMac) } : {}) }; };
const M114 = Object.fromEntries(Object.entries(MODELOS_V1).map(([k, m]) => [k, com114(m)]));
export const modeloV1 = (t) => (t.info?.versao?.includes('1.1.4') ? M114 : MODELOS_V1)[t.info?.placa] ?? null;
// o nosso firmware só existe sobre a 1.1.1 e, desde a v18, sobre a 1.1.4 destes modelos: nenhum outro teclado recebe comando nosso. A 1.1.4 oficial recusa o comando 60, como a 1.1.1 (conferido no simulador)
export const temPatchV1 = (t) => !!modeloV1(t) && /1\.1\.[14]\b/.test(t.info.versao);
