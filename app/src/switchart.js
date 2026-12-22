// ilustração própria e genérica de um switch magnético, pintada com a cor de cada modelo
const mix = (hex, to, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + to * t).toString(16).padStart(2, '0')).join('');

export function switchArt(color) {
  const c = color || '#8b8f9c', light = mix(c, 255, 0.45), dark = mix(c, 0, 0.45);
  const box = document.createElement('span');
  box.className = 'sw-art';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<svg viewBox="0 0 64 64" width="52" height="52">
    <ellipse cx="32" cy="59" rx="21" ry="3" fill="#000" opacity=".45"/>
    <path d="M27 5h10v6h4v11H23V11h4z" fill="${c}" stroke="${dark}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M29 7h2v13h-2z" fill="${light}" opacity=".8"/>
    <path d="M18 20h28l6 17H12z" fill="${light}" fill-opacity=".38" stroke="${light}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M25 22h14v14H25z" fill="${c}" opacity=".75"/>
    <path d="M20 23h3l-4 11h-3z" fill="#fff" opacity=".35"/>
    <rect x="9" y="37" width="46" height="5" rx="1.5" fill="${dark}" stroke="${light}" stroke-opacity=".35"/>
    <path d="M13 42h38l-3 12H16z" fill="${mix(c, 0, 0.62)}" stroke="${light}" stroke-opacity=".35" stroke-linejoin="round"/>
    <rect x="28" y="44" width="8" height="8" rx="1.5" fill="#c9ced8"/><path d="M28 48h8v2.5a1.5 1.5 0 0 1-1.5 1.5h-5a1.5 1.5 0 0 1-1.5-1.5z" fill="#d8483f"/>
  </svg>`;
  return box;
}
