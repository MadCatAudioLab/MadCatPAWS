// Travel Test: switch magnético em corte (desenho próprio) que desce junto com a tecla, com régua em mm.
import { h } from './ui.js';

const MM = 32, Y0 = 16, TOPO = 190, FUNDO = 352, X = 140; // px por mm, topo da tecla solta, caixa do switch, centro
const mix = (hex, to, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + to * t).toString(16).padStart(2, '0')).join('');
const br = (v) => Number(v).toFixed(2).replace('.', ',');

export function switchVivo() {
  const box = h('div', { class: 'sv-art' });
  let tiques = '';
  for (let i = 0; i <= 40; i++) {
    const y = Y0 + i * MM / 10, meio = i % 5 === 0;
    tiques += `<path d="M290 ${y}h${meio ? 18 : 9}" stroke="${meio ? '#7c8090' : '#3d3d48'}"/>` + (meio ? `<text x="316" y="${y + 4}" fill="#8b8f9c" font-size="12">${br(i / 10)}</text>` : '');
  }
  const tampa = `M${X - 84} ${TOPO}h168l20 66H${X - 104}z`;
  box.innerHTML = `<svg viewBox="0 0 430 372" role="img" aria-label="Switch em corte: a haste desce com a tecla">
    <defs>
      <linearGradient id="sv-cap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#454552"/><stop offset=".3" stop-color="#32323c"/><stop offset="1" stop-color="#1f1f26"/></linearGradient>
      <linearGradient id="sv-barra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6bff" stop-opacity=".35"/><stop offset="1" stop-color="#2f6bff"/></linearGradient>
      <linearGradient id="sv-som" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".25" stop-color="#fff" stop-opacity=".25"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>
    </defs>
    <path d="M${X - 108} 256h216v${FUNDO - 268}q0 12-12 12H${X - 96}q-12 0-12-12z" fill="#1a1a21" stroke="#4a4a57" stroke-width="1.5"/>
    <path d="M${X - 78} 256h156v${FUNDO - 266}H${X - 78}z" fill="#0c0c10"/>
    <path d="${tampa}" class="sv-tampa"/>
    <path class="sv-mola" fill="none" stroke="#aeb4c2" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="${X - 6}" y="300" width="12" height="${FUNDO - 308}" rx="4" fill="#3a3a46"/>
    <g class="sv-haste">
      <rect x="${X - 27}" y="70" width="54" height="136" class="sv-cor"/><rect x="${X - 27}" y="70" width="54" height="136" fill="url(#sv-som)"/>
      <path d="M${X - 62} 200h124v26q0 6-6 6H${X - 56}q-6 0-6-6z" class="sv-cor"/><path d="M${X - 62} 200h124v26q0 6-6 6H${X - 56}q-6 0-6-6z" fill="url(#sv-som)"/>
      <rect x="${X + 32}" y="206" width="20" height="10" rx="2" fill="#d8483f"/><rect x="${X + 32}" y="216" width="20" height="10" rx="2" fill="#c9ced8"/>
    </g>
    <path d="${tampa}" fill="#fff" fill-opacity=".05" stroke="#7c8090" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M${X - 72} ${TOPO + 8}h10l-14 50h-10z" fill="#fff" opacity=".12"/>
    <rect x="${X - 128}" y="${FUNDO}" width="256" height="10" rx="2" fill="#123524" stroke="#1f5a3d"/>
    <rect x="${X + 30}" y="${FUNDO - 9}" width="24" height="10" rx="2" class="sv-sensor"/>
    <g class="sv-cap">
      <path d="M${X - 70} ${Y0}h140q8 0 10 8l12 42q2 8-6 8H${X - 86}q-8 0-6-8l12-42q2-8 10-8z" fill="url(#sv-cap)" stroke="#62626f" stroke-width="1.5"/>
      <text x="${X}" y="${Y0 + 36}" text-anchor="middle" fill="#fff" font-size="20" font-weight="600" class="sv-nome"></text>
    </g>
    <rect x="272" y="${Y0}" width="12" height="${4 * MM}" rx="6" fill="#08080a"/>
    <rect x="272" y="${Y0}" width="12" height="0" rx="6" fill="url(#sv-barra)" class="sv-barra"/>
    ${tiques}
    <g class="sv-aciona"><path d="M${X + 96} ${Y0}H352" stroke="#ff8a4c" stroke-width="1.5" stroke-dasharray="5 4"/><text x="356" y="${Y0 + 4}" fill="#ff8a4c" font-size="12" font-weight="600">aciona</text></g>
    <path class="sv-seta" d="M${X + 82} ${Y0}H284" stroke="#8fb0ff" stroke-width="2"/>
  </svg>`;
  const q = (c) => box.querySelector('.' + c), mover = (c, y) => q(c).setAttribute('transform', `translate(0 ${y})`);
  const nome = h('b', { class: 'sv-tecla' }, 'Aperte uma tecla'), mm = h('span', { class: 'sv-mm' }, '0,00'), selo = h('span', { class: 'sv-selo' }, 'Solta');
  const max = h('b', {}, '–'), pto = h('b', {}, '–');
  const el = h('div', { class: 'sv' }, box, h('div', { class: 'sv-info' }, h('div', { class: 'sv-topo' }, nome, selo), h('div', { class: 'sv-num' }, mm, h('span', { class: 'muted' }, 'mm')),
    h('div', { class: 'sv-linhas' }, h('span', {}, 'Mais fundo'), max, h('span', { class: 'sv-lar' }, 'Ponto de acionamento'), pto)));

  let alvo = 0, pos = 0, quadro = 0;
  function pintar() {
    const d = Math.min(4, pos) * MM;
    for (const c of ['sv-haste', 'sv-cap', 'sv-seta']) mover(c, d);
    q('sv-barra').setAttribute('height', d);
    const a = 234 + d, b = FUNDO - 10, n = 5, p = [`M${X - 22} ${a}`]; // mola: encolhe entre a haste e o fundo
    for (let i = 1; i <= n * 2; i++) p.push(`L${X + (i % 2 ? 22 : -22)} ${(a + (b - a) * i / (n * 2)).toFixed(1)}`);
    q('sv-mola').setAttribute('d', p.join(''));
    mm.textContent = br(pos);
  }
  function passo() { // suaviza entre uma leitura e outra
    pos += (alvo - pos) * 0.65;
    if (Math.abs(alvo - pos) < 0.005) pos = alvo;
    pintar();
    quadro = pos === alvo ? 0 : requestAnimationFrame(passo);
  }
  pintar();
  return {
    el,
    cor(c = '#8b8f9c') {
      box.style.setProperty('--sv-c', mix(c, 0, 0.12)); box.style.setProperty('--sv-t', mix(c, 255, 0.2));
    },
    // tecla = { nome, mm, max, ponto (mm), apertada }
    mostrar(t) {
      nome.textContent = q('sv-nome').textContent = t.nome;
      selo.textContent = t.apertada ? 'Acionada' : 'Solta'; el.classList.toggle('acionada', !!t.apertada);
      max.textContent = `${br(t.max)} mm`; pto.textContent = t.ponto == null ? '–' : `${br(t.ponto)} mm`;
      q('sv-aciona').style.display = t.ponto == null ? 'none' : ''; mover('sv-aciona', Math.min(4, t.ponto || 0) * MM);
      alvo = t.mm;
      if (!quadro && alvo !== pos) quadro = requestAnimationFrame(passo);
    },
    limpar() { alvo = pos = 0; el.classList.remove('acionada'); nome.textContent = 'Aperte uma tecla'; q('sv-nome').textContent = ''; selo.textContent = 'Solta'; max.textContent = pto.textContent = '–'; q('sv-aciona').style.display = 'none'; pintar(); },
  };
}
