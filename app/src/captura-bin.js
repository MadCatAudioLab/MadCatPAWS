// MadCatPAWS: baixa num .zip todas as versões oficiais de firmware que o hub da Sparklink lista para o seu teclado.
// Cole no Console (F12) de https://hub.xsyd.top/keyboard, abra a tela de firmware e o .zip baixa sozinho. Só salva o .zip em Downloads: não grava nada no teclado e não envia nada.
// Downloads, as one .zip, every official firmware version the Sparklink hub lists for your keyboard.
// Paste it in the Console, open the firmware screen and the .zip downloads by itself. It flashes nothing and sends nothing.
(() => {
  if (window.madcatCaptura) return console.log('O script já está ligado. / The script is already on.');
  window.madcatCaptura = true;
  let versoes = new Map(); // endereço do arquivo -> "versão-data", como na lista do hub; só da última lista (a do teclado conectado)
  const feitas = new Set(); // listas já baixadas: o hub pede a lista de novo toda vez que a tela abre
  const daLista = () => [...versoes.keys()].sort().join('\n');
  const diz = (t, cor) => console.log('%c' + t, `font-size:15px;color:${cor}`);
  const crc32 = (d) => { let c = -1; for (const b of d) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return ~c >>> 0; };
  const hex = (n) => n.toString(16).padStart(8, '0');
  function lista(o, achadas) {
    if (!o || typeof o !== 'object') return;
    if (typeof o.firmware_file === 'string' && o.firmware_file && o.firmware_version) achadas.set(o.firmware_file, [o.firmware_version, o.firmware_time].filter(Boolean).join('-'));
    Object.values(o).forEach((x) => lista(x, achadas));
  }
  // cabeçalho: a5 5a af be, placa, 0x1000, tamanho dos dados, CRC32 dos dados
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
    const pedidas = [...versoes], pedida = daLista(), arqs = [], falhas = []; let placa = '';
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
      if (arqs.length) { salvar(zipar(arqs), `firmwares_${placa}.zip`); feitas.add(pedida); }
      if (falhas.length) diz(`✗ Ficaram de fora (não baixaram ou não estão íntegras) / Left out (not downloaded or damaged): ${falhas.join(', ')}`, 'orange');
      rotulo(`${arqs.length} no .zip / in the .zip${falhas.length ? `, ${falhas.length} de fora / left out (F12)` : ''}`);
    } finally {
      botao.disabled = false; setTimeout(atualizar, 8000);
      if (daLista() !== pedida) automatico(); // trocou de teclado no meio
    }
  }
  const automatico = () => { if (versoes.size && !botao.disabled && !feitas.has(daLista())) baixarTodas(); };
  const botao = document.createElement('button'), rotulo = (t) => { botao.textContent = t; };
  const atualizar = () => { if (!botao.disabled) rotulo(versoes.size ? `Baixar as ${versoes.size} versões ${feitas.has(daLista()) ? 'de novo (.zip) / again' : '(.zip) / Download all'}` : 'Abra a tela de firmware / Open the firmware screen'); };
  botao.id = 'madcat-todas';
  botao.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;padding:10px 16px;border:0;border-radius:8px;background:#5b3fd6;color:#fff;font:600 14px sans-serif;cursor:pointer';
  botao.onclick = () => { if (versoes.size) baixarTodas(); else diz('Sem lista ainda: saia da tela de firmware e entre de novo. / No list yet: leave the firmware screen and open it again.', 'orange'); };
  // o hub já pede a lista ao abrir a tela de firmware: aqui só se lê a resposta
  function texto(t) {
    if (!t.includes('firmware_file')) return;
    try { const a = new Map(); lista(JSON.parse(t), a); if (a.size) { versoes = a; atualizar(); automatico(); } } catch { /* não era a lista */ }
  }
  async function ver(r) {
    if (r instanceof Blob) r = await r.arrayBuffer();
    if (r instanceof ArrayBuffer) texto(new TextDecoder().decode(r));
    else if (typeof r === 'string') texto(r);
    else if (r && typeof r === 'object') texto(JSON.stringify(r));
  }
  const fetchOriginal = window.fetch, enviar = XMLHttpRequest.prototype.send;
  window.fetch = async (...a) => { const r = await fetchOriginal(...a); r.clone().arrayBuffer().then(ver).catch(() => {}); return r; };
  XMLHttpRequest.prototype.send = function (...a) { this.addEventListener('load', () => { ver(this.response).catch(() => {}); }); return enviar.apply(this, a); };
  atualizar(); document.body.append(botao);
  diz('● Pronto: abra a tela de firmware e o .zip baixa sozinho. / Ready: open the firmware screen and the .zip downloads by itself.', 'deepskyblue');
})();
