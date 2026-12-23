// MadCatPAWS: salva o firmware oficial que o hub da Sparklink baixa quando você escolhe uma versão.
// Cole no Console (F12) de https://hub.xsyd.top/keyboard. Só copia o arquivo para Downloads: não grava nada no teclado e não envia nada.
// Saves the official firmware the Sparklink hub downloads when you pick a version. It flashes nothing and sends nothing.
(() => {
  if (window.madcatCaptura) return console.log('A captura já está ligada. / Capture is already on.');
  window.madcatCaptura = true;
  const vistos = new Set(), nomes = new Map(); // endereço do arquivo -> "versão-data", como na lista do hub
  const diz = (t, cor) => console.log('%c' + t, `font-size:15px;color:${cor}`);
  const crc32 = (d) => { let c = -1; for (const b of d) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return ~c >>> 0; };
  const hex = (n) => n.toString(16).padStart(8, '0');
  // cabeçalho: a5 5a af be, placa, 0x1000, tamanho dos dados, CRC32 dos dados
  // o nome é o da lista (history version): pelo endereço do arquivo; se a lista carregou antes do script, pelo item escolhido na tela
  const caminhos = (u) => { try { const x = new URL(u, location.href); return [x.pathname + x.search, ...(/\.\w+$/.test(x.pathname) ? [x.pathname] : [])]; } catch { return []; } };
  function lista(o) {
    if (!o || typeof o !== 'object') return;
    if (typeof o.firmware_file === 'string' && o.firmware_version) for (const c of caminhos(o.firmware_file)) nomes.set(c, [o.firmware_version, o.firmware_time].filter(Boolean).join('-'));
    Object.values(o).forEach(lista);
  }
  const naTela = () => document.querySelector('.history-version-container input')?.value.trim() || '';
  const numero = (t) => /\d+(\.\d+){2,}/.exec(t)?.[0];
  function nomeDe(bin, urls, tela) {
    const doSite = urls.flatMap(caminhos).map((c) => nomes.get(c)).find(Boolean);
    if (doSite) return doSite;
    const t = new TextDecoder('latin1').decode(bin), v = /App Ver[^\0]*\0+V(\d+\.\d+\.\d+\.\d+)\0/.exec(t)?.[1];
    // o hub também baixa sozinho a versão mais nova: o item da tela não vale se o arquivo disser outra versão
    if (numero(tela) && (!v || v === numero(tela))) return tela;
    const d = /([A-Z][a-z]{2}) ([ \d]\d) (20\d\d)\0+\d\d:\d\d:\d\d/.exec(t);
    const mes = d ? 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(d[1]) / 3 + 1 : 0;
    return v ? `v${v}${d ? `-${d[3]}${String(mes).padStart(2, '0')}${d[2].trim().padStart(2, '0')}` : ''}` : '';
  }
  function bytes(d, urls, tela) {
    for (let i = 0; i + 0x1000 < d.length && i < 4096; i++) {
      if (d[i] !== 0xa5 || d[i + 1] !== 0x5a || d[i + 2] !== 0xaf || d[i + 3] !== 0xbe) continue;
      const v = new DataView(d.buffer, d.byteOffset + i), fim = 0x1000 + v.getUint32(12, true), crc = v.getUint32(16, true);
      if (v.getUint32(8, true) !== 0x1000 || i + fim > d.length) return;
      const bin = d.slice(i, i + fim), id = hex(crc);
      if (crc32(bin.subarray(0x1000)) !== crc || vistos.has(id)) return;
      vistos.add(id);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([bin]));
      a.download = (nomeDe(bin, urls, tela) || `firmware_${hex(v.getUint32(4, true))}_${id}`).replace(/[\\/:*?"<>|]/g, '_').replace(/\.bin$/i, '') + '.bin';
      document.body.append(a); a.click(); a.remove();
      diz(`✓ Salvo em Downloads / Saved to Downloads: ${a.download} (${bin.length} bytes)`, 'limegreen');
      return;
    }
  }
  function texto(t, urls, tela) {
    if (t.includes('firmware_file')) try { lista(JSON.parse(t)); } catch { /* não era a lista */ }
    const m = /pVqvv[A-Za-z0-9+/]{5000,}={0,2}/.exec(t); // o mesmo cabeçalho em base64
    if (m) bytes(Uint8Array.from(atob(m[0]), (c) => c.charCodeAt(0)), urls, tela);
  }
  async function ver(r, urls, tela) {
    if (r instanceof Blob) r = await r.arrayBuffer();
    if (r instanceof ArrayBuffer) { bytes(new Uint8Array(r), urls, tela); texto(new TextDecoder().decode(r), urls, tela); }
    else if (typeof r === 'string') { if (r.length > 50000) bytes(Uint8Array.from(r, (c) => c.charCodeAt(0) & 255), urls, tela); texto(r, urls, tela); }
    else if (r && typeof r === 'object') texto(JSON.stringify(r), urls, tela);
  }
  const fetchOriginal = window.fetch, { open: abrir, send: enviar } = XMLHttpRequest.prototype, pedidos = new WeakMap();
  window.fetch = async (...a) => { const tela = naTela(), r = await fetchOriginal(...a); r.clone().arrayBuffer().then((b) => ver(b, [String(a[0]?.url ?? a[0]), r.url], tela)).catch(() => {}); return r; };
  XMLHttpRequest.prototype.open = function (...a) { pedidos.set(this, String(a[1])); return abrir.apply(this, a); };
  XMLHttpRequest.prototype.send = function (...a) { const tela = naTela(); this.addEventListener('load', () => { ver(this.response, [pedidos.get(this), this.responseURL], tela).catch(() => {}); }); return enviar.apply(this, a); };
  diz('● Captura ligada: escolha a versão na lista. / Capture on: pick the version in the list.', 'deepskyblue');
})();
