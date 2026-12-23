// Travel Test: barra vertical com régua de 0 a 4 mm dos dois lados; enche de cima para baixo com a tecla (como no hub oficial).
import { h } from './ui.js';

const MM = 80, Y0 = 12, X = 130, L = 40; // px por mm, topo, esquerda e largura da barra
const br = (v) => Number(v).toFixed(2).replace('.', ',');

export function regua() {
  let tiques = '';
  for (let i = 0; i <= 40; i++) {
    const y = Y0 + i * MM / 10, meio = i % 5 === 0, c = `stroke="${meio ? '#8b8f9c' : '#44444f'}"`, w = meio ? 16 : 9;
    tiques += `<path d="M${X - 10 - w} ${y}h${w}" ${c}/><path d="M${X + L + 10} ${y}h${meio ? 46 : 9}" ${c}/>` + (meio ? `<text x="${X + L + 64}" y="${y + 4.5}">${br(i / 10)} mm</text>` : '');
  }
  const box = h('div', { class: 'rg-art' });
  box.innerHTML = `<svg viewBox="0 0 330 ${4 * MM + 2 * Y0}" role="img" aria-label="Régua do curso da tecla, de 0 a 4 milímetros">
    <defs><linearGradient id="rg-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6bff" stop-opacity=".45"/><stop offset="1" stop-color="#2f6bff"/></linearGradient>
      <clipPath id="rg-c"><rect x="${X}" y="${Y0}" width="${L}" height="${4 * MM}" rx="7"/></clipPath></defs>
    <rect x="${X}" y="${Y0}" width="${L}" height="${4 * MM}" rx="7" fill="#d5dae4"/>
    <g clip-path="url(#rg-c)"><rect x="${X}" y="${Y0}" width="${L}" height="${4 * MM}" fill="url(#rg-g)" class="rg-cheio"/></g>
    <g fill="#a5a9b6" font-size="13">${tiques}</g>
    <g class="rg-ponto"><path d="M${X - 34} ${Y0}h${L + 44}" stroke="#ff8a4c" stroke-width="2" stroke-dasharray="6 4"/><text x="${X - 40}" y="${Y0 + 4}" text-anchor="end" fill="#ff8a4c" font-size="13" font-weight="600">aciona</text></g>
  </svg>`;
  const cheio = box.querySelector('.rg-cheio'), linha = box.querySelector('.rg-ponto');
  const nome = h('b', { class: 'rg-tecla' }), selo = h('span', { class: 'rg-selo' }), mm = h('span', { class: 'rg-mm' }), max = h('b'), pto = h('b');
  const el = h('div', { class: 'rg' }, box, h('div', { class: 'rg-info' }, h('div', { class: 'rg-topo' }, nome, selo), h('div', { class: 'rg-num' }, mm, h('span', { class: 'muted' }, 'mm')),
    h('div', { class: 'rg-linhas' }, h('span', {}, 'Mais fundo'), max, h('span', { class: 'rg-lar' }, 'Ponto de acionamento'), pto)));
  let alvo = 0, pos = 0, quadro = 0;
  function pintar() { cheio.setAttribute('transform', `translate(0 ${((Math.min(4, pos) - 4) * MM).toFixed(1)})`); mm.textContent = br(pos); }
  function passo() { // suaviza entre uma leitura e outra
    pos += (alvo - pos) * 0.65;
    if (Math.abs(alvo - pos) < 0.005) pos = alvo;
    pintar();
    quadro = pos === alvo ? 0 : requestAnimationFrame(passo);
  }
  const api = {
    el,
    // tecla = { nome, mm, max, ponto (mm), apertada }
    mostrar(t) {
      nome.textContent = t.nome; selo.textContent = t.apertada ? 'Acionada' : 'Solta'; el.classList.toggle('acionada', !!t.apertada);
      max.textContent = `${br(t.max)} mm`; pto.textContent = t.ponto == null ? '–' : `${br(t.ponto)} mm`;
      linha.style.display = t.ponto == null ? 'none' : ''; linha.setAttribute('transform', `translate(0 ${Math.min(4, t.ponto || 0) * MM})`);
      alvo = t.mm;
      if (!quadro && alvo !== pos) quadro = requestAnimationFrame(passo);
    },
    limpar() { alvo = pos = 0; el.classList.remove('acionada'); nome.textContent = 'Aperte uma tecla'; selo.textContent = 'Solta'; max.textContent = pto.textContent = '–'; linha.style.display = 'none'; pintar(); },
  };
  api.limpar();
  return api;
}
