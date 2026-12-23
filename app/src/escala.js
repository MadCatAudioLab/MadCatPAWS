// Ajusta o tamanho do app à janela, para as telas caberem sem rolar em qualquer resolução e escala do Windows.
// É só visual (zoom da página inteira); nada disso passa pelo teclado. O CSS usa --z para corrigir vh e vw.
const ALTURA = 1064, LARGURA = 1400; // o que as telas pedem em tamanho natural (Iluminação é a mais alta)
const MIN = 0.75, MAX = 1.5; // MIN é tamanho físico (já com a escala do Windows): abaixo disso não se lê, melhor rolar
const CHAVE = 'ajustar-janela';

export const ajustaJanela = () => { try { return localStorage.getItem(CHAVE) !== '0'; } catch { return true; } };
export function mudarAjuste(v) { try { localStorage.setItem(CHAVE, v ? '1' : '0'); } catch {} aplicar(v); }

export let escala = 1; // para quem posiciona algo por coordenadas do mouse
function aplicar(ligado = ajustaJanela()) {
  const cabe = Math.min(innerHeight / ALTURA, innerWidth / LARGURA);
  escala = ligado ? Math.min(MAX, Math.max(MIN / Math.max(1, devicePixelRatio || 1), cabe)) : 1;
  escala = Math.round(escala * 100) / 100;
  document.documentElement.style.zoom = escala;
  document.documentElement.style.setProperty('--z', escala);
}
aplicar();
addEventListener('resize', () => aplicar());
