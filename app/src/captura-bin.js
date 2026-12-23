// MadCatPAWS: salva o firmware oficial que o hub da Sparklink baixa quando você escolhe uma versão.
// Cole no Console (F12) de https://hub.xsyd.top/keyboard. Só copia o arquivo para Downloads: não grava nada no teclado e não envia nada.
// O botão que aparece no canto da página baixa todas as versões da lista num .zip.
// Saves the official firmware the Sparklink hub downloads when you pick a version. It flashes nothing and sends nothing.
// The button in the corner of the page downloads every version in the list as one .zip.
(() => {
  if (window.madcatCaptura) return console.log('A captura já está ligada. / Capture is already on.');
  window.madcatCaptura = true;
  let versoes = new Map(); // endereço -> nome, só da última lista (a do teclado conectado)
  const vistos = new Set(), nomes = new Map(); // endereço do arquivo -> "versão-data", como na lista do hub
  const diz = (t, cor) => console.log('%c' + t, `font-size:15px;color:${cor}`);
  const crc32 = (d) => { let c = -1; for (const b of d) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return ~c >>> 0; };
  const hex = (n) => n.toString(16).padStart(8, '0');
  // cabeçalho: a5 5a af be, placa, 0x1000, tamanho dos dados, CRC32 dos dados
  // o nome é o da lista (history version): pelo endereço do arquivo; se a lista carregou antes do script, pelo item escolhido na tela
  const caminhos = (u) => { try { const x = new URL(u, location.href); return [x.pathname + x.search, ...(/\.\w+$/.test(x.pathname) ? [x.pathname] : [])]; } catch { return []; } };
  function lista(o, achadas) {
    if (!o || typeof o !== 'object') return;
    if (typeof o.firmware_file === 'string' && o.firmware_file && o.firmware_version) {
      const nome = [o.firmware_version, o.firmware_time].filter(Boolean).join('-');
      for (const c of caminhos(o.firmware_file)) nomes.set(c, nome);
      achadas.set(o.firmware_file, nome);
    }
    Object.values(o).forEach((x) => lista(x, achadas));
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
  // devolve { bin, id, placa } se for um firmware inteiro e íntegro
  function extrair(d) {
    for (let i = 0; i + 0x1000 < d.length && i < 4096; i++) {
      if (d[i] !== 0xa5 || d[i + 1] !== 0x5a || d[i + 2] !== 0xaf || d[i + 3] !== 0xbe) continue;
      const v = new DataView(d.buffer, d.byteOffset + i), fim = 0x1000 + v.getUint32(12, true), crc = v.getUint32(16, true);
      if (v.getUint32(8, true) !== 0x1000 || i + fim > d.length) return null;
      const bin = d.slice(i, i + fim);
      return crc32(bin.subarray(0x1000)) === crc ? { bin, id: hex(crc), placa: hex(v.getUint32(4, true)) } : null;
    }
    return null;
  }
  const limpo = (n) => n.replace(/[\\/:*?"<>|]/g, '_').replace(/\.bin$/i, '');
  function salvar(partes, nome) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(partes));
    a.download = nome;
    document.body.append(a); a.click(); a.remove();
    diz(`✓ Salvo em Downloads / Saved to Downloads: ${nome}`, 'limegreen');
  }
  function bytes(d, urls, tela) {
    const f = extrair(d);
    if (!f || vistos.has(f.id)) return;
    vistos.add(f.id);
    salvar([f.bin], limpo(nomeDe(f.bin, urls, tela) || `firmware_${f.placa}_${f.id}`) + '.bin');
  }
  // .zip sem compressão: [{ nome, bin }]
  function zipar(arqs) {
    const t = new Date(), hora = t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1, dia = t.getFullYear() - 1980 << 9 | t.getMonth() + 1 << 5 | t.getDate();
    const bloco = (...c) => { const b = new Uint8Array(c.reduce((n, [k]) => n + k, 0)), v = new DataView(b.buffer); let p = 0; for (const [k, x] of c) { k === 4 ? v.setUint32(p, x, true) : v.setUint16(p, x, true); p += k; } return b; };
    const corpo = [], indice = []; let pos = 0, tam = 0;
    for (const { nome, bin } of arqs) {
      const n = new TextEncoder().encode(nome), comum = [[2, 20], [2, 0x800], [2, 0], [2, hora], [2, dia], [4, crc32(bin)], [4, bin.length], [4, bin.length], [2, n.length], [2, 0]];
      indice.push(bloco([4, 0x02014b50], [2, 20], ...comum, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]), n);
      corpo.push(bloco([4, 0x04034b50], ...comum), n, bin);
      pos += 30 + n.length + bin.length; tam += 46 + n.length;
    }
    return [...corpo, ...indice, bloco([4, 0x06054b50], [2, 0], [2, 0], [2, arqs.length], [2, arqs.length], [4, tam], [4, pos], [2, 0])];
  }
  async function baixarTodas() {
    const pedidas = [...versoes], arqs = [], falhas = []; let placa = '';
    botao.disabled = true;
    try {
      for (const [url, nome] of pedidas) {
        rotulo(`Baixando / Downloading ${arqs.length + falhas.length + 1} de/of ${pedidas.length}...`);
        try {
          const r = await fetchOriginal(url.replace('https://api.sparklinkplayjoy.com', '')); // o hub baixa pelo próprio endereço dele
          const f = r.ok && extrair(new Uint8Array(await r.arrayBuffer()));
          if (!f) throw 0;
          placa ||= f.placa;
          const n = limpo(nome), igual = arqs.find((x) => x.nome === `${n}.bin`);
          if (igual?.id === f.id) continue;
          arqs.push({ nome: `${n}${igual ? `_${f.id}` : ''}.bin`, bin: f.bin, id: f.id });
        } catch { falhas.push(nome); }
      }
      if (arqs.length) salvar(zipar(arqs), `firmwares_${placa}.zip`);
      if (falhas.length) diz(`✗ Ficaram de fora (não baixaram ou não estão íntegras) / Left out (not downloaded or damaged): ${falhas.join(', ')}`, 'orange');
      rotulo(`${arqs.length} no .zip / in the .zip${falhas.length ? `, ${falhas.length} de fora / left out (F12)` : ''}`);
    } finally { botao.disabled = false; setTimeout(atualizar, 8000); }
  }
  const botao = document.createElement('button'), rotulo = (t) => { botao.textContent = t; };
  const atualizar = () => { if (!botao.disabled) rotulo(versoes.size ? `Baixar as ${versoes.size} versões (.zip) / Download all ${versoes.size} versions` : 'Abra a tela de firmware / Open the firmware screen'); };
  botao.id = 'madcat-todas';
  botao.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;padding:10px 16px;border:0;border-radius:8px;background:#5b3fd6;color:#fff;font:600 14px sans-serif;cursor:pointer';
  botao.onclick = () => { if (versoes.size) baixarTodas(); else diz('Sem lista ainda: saia da tela de firmware e entre de novo. / No list yet: leave the firmware screen and open it again.', 'orange'); };
  function texto(t, urls, tela) {
    if (t.includes('firmware_file')) try { const a = new Map(); lista(JSON.parse(t), a); if (a.size) { versoes = a; atualizar(); } } catch { /* não era a lista */ }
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
  atualizar(); document.body.append(botao);
  diz('● Captura ligada: escolha a versão na lista ou use o botão no canto da página. / Capture on: pick the version in the list or use the button in the corner of the page.', 'deepskyblue');
})();
