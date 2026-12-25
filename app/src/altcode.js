// Caracteres especiais por macro, em qualquer família: Alt + 0ddd no teclado numérico. O número é o da tabela Windows-1252, igual em qualquer idioma do Windows.
const ALT = 0xe2, ALTOS = '€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ'; // 0x80 a 0x9f
export function numeroDe(ch) {
  const c = ch.codePointAt(0), a = c ? ALTOS.indexOf(ch) : -1;
  if (a >= 0) return 0x80 + a;
  return (c > 0x20 && c < 0x7f) || (c > 0xa0 && c <= 0xff && c !== 0xad) ? c : 0;
}
const caractereDe = (n) => (n >= 0x80 && n < 0xa0 ? ALTOS[n - 0x80] : String.fromCharCode(n));
// [aperta, tecla HID] de cada ação
const sequencia = (n) => [[1, ALT], ...[...String(n).padStart(4, '0')].flatMap((d) => { const k = d === '0' ? 0x62 : 0x58 + +d; return [[1, k], [0, k]]; }), [0, ALT]];
export function sequenciaDe(ch) {
  const n = numeroDe(ch);
  if (!n) throw comAviso(`O Windows não escreve "${ch}" por este método. Só valem os caracteres da tabela dele, como letras acentuadas, símbolos e moedas.`);
  return sequencia(n);
}
export const comAviso = (aviso) => Object.assign(new Error(aviso), { aviso });
export const semEspaco = (n) => comAviso(`Os ${n} macros do teclado já estão em uso. Limpe um deles em Macro para usar este caractere.`);
// o caractere que uma lista de ações escreve, ou ''. Sai do conteúdo do macro, então não depende do navegador
export function caractereDa(l) {
  if (l?.length !== 10) return '';
  const n = +[1, 3, 5, 7].map((i) => (l[i][1] === 0x62 ? 0 : l[i][1] - 0x58)).join('');
  return n > 0x20 && n < 256 && sequencia(n).every(([a, k], i) => !a === !l[i][0] && k === l[i][1]) && numeroDe(caractereDe(n)) === n ? caractereDe(n) : '';
}
export const GRUPOS = [
  ['Mais usados', 'ºª°§€£¢©®™'], ['Números', '¹²³¼½¾±×÷µ'], ['Pontuação', '–—…•“”‘’«»'], ['Acentos sem espera', '\'"`~^´¨'], ['Letras', 'çÇãÃõÕáéíóúâêôàñ'],
];
const NOMES = { º: 'Ordinal masculino', ª: 'Ordinal feminino', '°': 'Grau', '§': 'Parágrafo', '–': 'Meia-risca', '—': 'Travessão', '´': 'Acento agudo', '`': 'Crase', '^': 'Circunflexo', '¨': 'Trema', '·': 'Ponto médio', µ: 'Micro' };
export const nomeCaractere = (ch) => NOMES[ch] ?? `Caractere ${ch}`;
