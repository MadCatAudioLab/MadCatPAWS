// MadCatPAWS: salva o firmware oficial que o hub da Sparklink baixa quando você escolhe uma versão.
// Cole no Console (F12) de https://hub.xsyd.top/keyboard. Só copia o arquivo para Downloads: não grava nada no teclado e não envia nada.
// Saves the official firmware the Sparklink hub downloads when you pick a version. It flashes nothing and sends nothing.
(() => {
  if (window.madcatCaptura) return console.log('A captura já está ligada. / Capture is already on.');
  window.madcatCaptura = true;
  const NOMES = { '722563f7': 'mk60_2.0.5.0_oficial', 'bd0b792d': 'mk60_2.0.9.0_oficial' }, vistos = new Set();
  const diz = (t, cor) => console.log('%c' + t, `font-size:15px;color:${cor}`);
  const crc32 = (d) => { let c = -1; for (const b of d) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return ~c >>> 0; };
  const hex = (n) => n.toString(16).padStart(8, '0');
  // cabeçalho: a5 5a af be, placa, 0x1000, tamanho dos dados, CRC32 dos dados
  function bytes(d) {
    for (let i = 0; i + 0x1000 < d.length && i < 4096; i++) {
      if (d[i] !== 0xa5 || d[i + 1] !== 0x5a || d[i + 2] !== 0xaf || d[i + 3] !== 0xbe) continue;
      const v = new DataView(d.buffer, d.byteOffset + i), fim = 0x1000 + v.getUint32(12, true), crc = v.getUint32(16, true);
      if (v.getUint32(8, true) !== 0x1000 || i + fim > d.length) return;
      const bin = d.slice(i, i + fim), id = hex(crc);
      if (crc32(bin.subarray(0x1000)) !== crc || vistos.has(id)) return;
      vistos.add(id);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([bin]));
      a.download = (NOMES[id] || `firmware_${hex(v.getUint32(4, true))}_${id}`) + '.bin';
      document.body.append(a); a.click(); a.remove();
      diz(`✓ Salvo em Downloads / Saved to Downloads: ${a.download} (${bin.length} bytes)`, 'limegreen');
      return;
    }
  }
  function texto(t) {
    const m = /pVqvv[A-Za-z0-9+/]{5000,}={0,2}/.exec(t); // o mesmo cabeçalho em base64
    if (m) bytes(Uint8Array.from(atob(m[0]), (c) => c.charCodeAt(0)));
  }
  async function ver(r) {
    if (r instanceof Blob) r = await r.arrayBuffer();
    if (r instanceof ArrayBuffer) { bytes(new Uint8Array(r)); texto(new TextDecoder('latin1').decode(r)); }
    else if (typeof r === 'string') { if (r.length > 50000) bytes(Uint8Array.from(r, (c) => c.charCodeAt(0) & 255)); texto(r); }
    else if (r && typeof r === 'object') texto(JSON.stringify(r));
  }
  const fetchOriginal = window.fetch, enviar = XMLHttpRequest.prototype.send;
  window.fetch = async (...a) => { const r = await fetchOriginal(...a); r.clone().arrayBuffer().then(ver).catch(() => {}); return r; };
  XMLHttpRequest.prototype.send = function (...a) { this.addEventListener('load', () => { ver(this.response).catch(() => {}); }); return enviar.apply(this, a); };
  diz('● Captura ligada: escolha a versão na lista. / Capture on: pick the version in the list.', 'deepskyblue');
})();
