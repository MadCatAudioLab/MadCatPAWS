// Família antiga (v1): desenho do teclado. O teclado informa linha, coluna e código de cada tecla, mas não a largura; as larguras saem do padrão ANSI e da conta de quanto falta para fechar a fileira.
// Nada aqui depende do modelo: 60% (15 de largura), 64 e 68 teclas (com setas e a coluna da direita) seguem a mesma regra. Teclado maior que isso fica no padrão, sem a conta.
export const COLS = 21, ROWS = 6;
const LARGURA = { 42: 5, 43: 3, 49: 3, 57: 4, 40: 6, 225: 6, 229: 8, 44: 9, 224: 2, 226: 2, 227: 2, 228: 2, 230: 2, 231: 2, 101: 2, 1: 2 }; // código da tecla -> código de largura (RATIO, em store.js)
const UNIDADES = { 1: 1, 2: 1.25, 3: 1.5, 4: 1.75, 5: 2, 6: 2.25, 7: 2.5, 8: 2.75, 9: 6.25 };
const RSHIFT = 229, LSHIFT = 225, ESPACO = 44, BACKSPACE = 42, SETAS = [79, 80, 81, 82], LADO = [73, 74, 75, 76, 77, 78, ...SETAS];
const codigo = (u) => +(Object.keys(UNIDADES).find((k) => Math.abs(UNIDADES[k] - u) < 0.01) ?? 0);

export function formato(posicoes) {
  const estilos = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({ row: 0, col: 0, ratio: 0 })));
  const fileiras = new Map();
  for (const p of [...posicoes].sort((a, b) => a.linha - b.linha || a.coluna - b.coluna)) if (estilos[p.linha]?.[p.coluna]) fileiras.set(p.linha, [...(fileiras.get(p.linha) ?? []), { ...p, r: LARGURA[p.tecla] ?? 1, vao: 0 }]);
  const soma = (l) => l.reduce((s, k) => s + UNIDADES[k.r] + k.vao, 0), tem = (l, c) => l.find((k) => k.tecla === c);
  // a fileira dos números diz a largura do teclado: só ela não depende de nenhuma medida incerta
  const numeros = [...fileiras.values()].find((l) => tem(l, BACKSPACE)), total = numeros ? soma(numeros) : 0;
  if (total === 15 || total === 16) for (const l of fileiras.values()) {
    const shift = tem(l, RSHIFT), i = l.findIndex((k) => k.tecla === ESPACO);
    if (shift) for (const esq of [6, 5]) { // o R-Shift fecha a fileira; se a medida não existir, o L-Shift é o de 2 (teclados de 64 teclas)
      const e = tem(l, LSHIFT), antes = e?.r; if (e && antes === 6) e.r = esq;
      const r = codigo(total - soma(l) + UNIDADES[shift.r]);
      if (r && r < 9) { shift.r = r; break; }
      if (e) e.r = antes;
    }
    if (i >= 0) { // à direita do espaço: medidas iguais, se fecharem; senão as setas têm 1 e encostam na borda
      const dir = l.slice(i + 1), falta = total - soma(l.slice(0, i + 1)), setas = dir.filter((k) => SETAS.includes(k.tecla)), outras = dir.filter((k) => !setas.includes(k)), igual = codigo(falta / dir.length), m = outras.length;
      if (dir.length && igual && igual < 6) dir.forEach((k) => { k.r = igual; });
      else if (setas.length && m) {
        const livre = falta - setas.length, u = livre - m * 1.25 >= 0 && livre - m * 1.25 <= 0.5 ? 1.25 : codigo(livre / m) ? livre / m : livre >= m ? 1 : 0;
        if (u) { setas.forEach((k) => { k.r = 1; }); outras.forEach((k) => { k.r = codigo(u); }); setas[0].vao = livre - m * u; }
      }
    }
    const fim = l.at(-1), sobra = total - soma(l); // coluna da direita sempre na borda
    if (sobra > 0 && sobra <= 2 && LADO.includes(fim.tecla)) fim.vao += sobra;
  }
  for (const [linha, l] of fileiras) { let x = 0; for (const k of l) { x += k.vao; estilos[linha][k.coluna] = { row: linha, col: x, ratio: k.r }; x += UNIDADES[k.r]; } }
  return estilos;
}
