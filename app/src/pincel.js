// Pintar o ícone vazio e o △ por várias teclas, como a cor na Iluminação (Victor, 29/12/2026: só esses dois).
// Sem tecla escolhida, um clique no ícone o deixa ligado; daí, apertar numa tecla do desenho e passar pelas outras aplica em todas. Outro clique, Esc ou outra função desligam.
import { h } from './ui.js';

let atual = null; // { chave, dado }
export const pincelLigado = () => atual?.dado ?? null;
// marca o botão do ícone ligado; se ele saiu da tela, desliga. Chamar depois de redesenhar a lista
export function marcarPincel() {
  let achou = false;
  document.querySelectorAll('[data-pincel]').forEach((b) => { const on = b.dataset.pincel === atual?.chave; achou ||= on; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  if (!achou) atual = null;
  document.body.classList.toggle('com-pincel', !!atual);
}
export function usarPincel(chave, dado) { chave = String(chave); atual = atual?.chave === chave ? null : { chave, dado }; marcarPincel(); }
export function soltarPincel() { if (atual) { atual = null; marcarPincel(); } }
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') soltarPincel(); });
export const notaPincel = () => h('p', { class: 'muted small center nota-pincel' }, 'Vazio e △ em várias teclas: sem tecla selecionada, clique num deles e passe com o botão do mouse apertado pelas teclas do desenho. Esc desliga.');
