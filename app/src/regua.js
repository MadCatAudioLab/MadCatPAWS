// Travel Test, como no hub oficial: barra vertical com régua de 0 a 4 mm. Cinza = apertada, sem acionar; a cor forte do tema = acionada.
import { h } from './ui.js';

const MM = 84, Y0 = 10, X = 60, L = 44; // px por mm, topo, esquerda e largura da barra

export function regua() {
  let tiques = '';
  for (let i = 0; i <= 40; i++) {
    const y = Y0 + i * MM / 10, meio = i % 5 === 0, c = `style="stroke:${meio ? 'var(--muted)' : 'var(--forte)'}"`;
    tiques += `<path d="M${X - (meio ? 26 : 20)} ${y}h${meio ? 16 : 10}" ${c}/><path d="M${X + L + 10} ${y}h${meio ? 60 : 10}" ${c}/>` + (meio ? `<text x="${X + L + 78}" y="${y + 4.5}">${(i / 10).toFixed(2)} mm</text>` : '');
  }
  const el = h('div', { class: 'rg' });
  el.innerHTML = `<svg viewBox="0 0 250 ${4 * MM + 2 * Y0}" role="img" aria-label="Curso da tecla, de 0 a 4 milímetros">
    <clipPath id="rg-c"><rect x="${X}" y="${Y0}" width="${L}" height="${4 * MM}" rx="7"/></clipPath>
    <g clip-path="url(#rg-c)"><rect x="${X}" y="${Y0}" width="${L}" height="${4 * MM}" style="fill:var(--chip);stroke:var(--line)"/><rect x="${X}" y="${Y0}" width="${L}" height="${4 * MM}" class="rg-cheio"/></g>
    <g style="fill:var(--muted)" font-size="13">${tiques}</g></svg>`;
  const cheio = el.querySelector('.rg-cheio');
  let alvo = 0, pos = 0, quadro = 0;
  const pintar = () => cheio.setAttribute('transform', `translate(0 ${((Math.min(4, pos) - 4) * MM).toFixed(1)})`);
  function passo() { // suaviza entre uma leitura e outra
    pos += (alvo - pos) * 0.65;
    if (Math.abs(alvo - pos) < 0.005) pos = alvo;
    pintar();
    quadro = pos === alvo ? 0 : requestAnimationFrame(passo);
  }
  pintar();
  return {
    el,
    mostrar(mm, acionada) {
      el.classList.toggle('acionada', !!acionada);
      alvo = mm;
      if (!quadro && alvo !== pos) quadro = requestAnimationFrame(passo);
    },
  };
}
