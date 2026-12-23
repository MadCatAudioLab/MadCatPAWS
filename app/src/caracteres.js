// Caracteres secundários: o teclado envia tecla + Shift; o desenho que sai depende do idioma do teclado no Windows.
import { combine, keyName } from './keyboard.js';

const S = 2, C = (t, k, m = 0) => [t, m ? combine(m, k) : k];
const NUM = [0x1e, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27], num = (s) => [...s].map((t, i) => C(t, NUM[i], S));
export const IDIOMAS = {
  us: { nome: 'Inglês (US)', lista: [...num('!@#$%^&*()'), C('-', 0x2d), C('_', 0x2d, S), C('=', 0x2e), C('+', 0x2e, S), C('[', 0x2f), C(']', 0x30), C('{', 0x2f, S), C('}', 0x30, S),
    C('\\', 0x31), C('|', 0x31, S), C(';', 0x33), C(':', 0x33, S), C("'", 0x34), C('"', 0x34, S), C('`', 0x35), C('~', 0x35, S), C(',', 0x36), C('<', 0x36, S), C('.', 0x37), C('>', 0x37, S), C('/', 0x38), C('?', 0x38, S)] },
  br: { nome: 'Português (ABNT2)', lista: [...num('!@#$%¨&*()'), C('-', 0x2d), C('_', 0x2d, S), C('=', 0x2e), C('+', 0x2e, S), C('[', 0x30), C(']', 0x31), C('{', 0x30, S), C('}', 0x31, S),
    C('\\', 0x64), C('|', 0x64, S), C('ç', 0x33), C('Ç', 0x33, S), C(';', 0x38), C(':', 0x38, S), C("'", 0x35), C('"', 0x35, S), C('´', 0x2f), C('`', 0x2f, S), C('~', 0x34), C('^', 0x34, S), C(',', 0x36), C('<', 0x36, S), C('.', 0x37), C('>', 0x37, S), C('/', 0x87), C('?', 0x87, S)] },
};
let atual = 'us';
try { if (IDIOMAS[localStorage.getItem('idioma-teclado')]) atual = localStorage.getItem('idioma-teclado'); } catch {}
export const idioma = () => atual;
export const mudarIdioma = (i) => { atual = i; try { localStorage.setItem('idioma-teclado', i); } catch {} };
// nome para mostrar: o caractere, quando o código leva Shift
export const nomeSaida = (c) => IDIOMAS[atual].lista.find(([, k]) => k === c)?.[0] || keyName(c);
