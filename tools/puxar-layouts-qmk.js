// MadCatPAWS: junta o desenho de todos os teclados do qmk.top num arquivo só.
// Uso: abra https://qmk.top, aperte F12, aba Console, cole tudo e Enter. No fim baixa "layouts-qmk.json".
// Só lê arquivos públicos do próprio site. Não fala com o teclado e não envia nada.
(async () => {
  const diz = (...a) => console.log('%c[MadCatPAWS]', 'color:#a06cff;font-weight:bold', ...a);
  if (!/(^|\.)qmk\.top$/.test(location.hostname)) return diz('Abra https://qmk.top e cole de novo.');
  const texto = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} em ${u}`); return r.text(); };
  const programa = async (pagina) => { const u = new URL(pagina, location.origin).href, m = (await texto(u)).match(/(?:src|href)="([^"]*index\.[^"]+\.js)"/); if (!m) throw new Error('programa não encontrado em ' + u); const url = new URL(m[1], u).href; return { url, js: await texto(url) }; };
  const literal = (s, i) => { let n = 0, q = null, j = i; for (; j < s.length; j++) { const c = s[j]; if (q) { if (c === '\\') j++; else if (c === q) q = null; } else if (c === '"' || c === "'" || c === '`') q = c; else if (c === '[' || c === '{') n++; else if ((c === ']' || c === '}') && !--n) break; } return s.slice(i, j + 1); };
  const declarado = (s, nome, abre) => { const a = s.search(new RegExp('(?:^|[^\\w$.])' + nome.replace(/\$/g, '\\$') + '=\\' + abre)); return a < 0 ? null : literal(s, s.indexOf(abre, a)); };
  try {
    diz('1/4 lendo os dois programas do site (uns 14 MB)…');
    const novo = (await programa('/')).js, { url: urlV4, js: v4 } = await programa('/v4/');

    diz('2/4 lendo os desenhos…');
    const desenhos = {}; // nome -> [código, x, y, largura, altura, rótulo, botão giratório?]
    const HID = {}; for (const s of [v4, novo]) for (const m of s.matchAll(/hidCode:(-?[\d.e]+),[^{}]*?htmlCode:"([^"]+)"/g)) HID[m[2]] ??= +m[1];
    for (const m of novo.matchAll(/layoutV4([\w$]+):(\[|[\w$]+)/g)) {
      const s = m[2] === '[' ? literal(novo, m.index + m[0].length - 1) : declarado(novo, m[2], '[');
      const l = s ? [...s.matchAll(/\{code:"([^"]*)",value:(\d+),x:([-\d.e]+),y:([-\d.e]+),w:([\d.e]+),h:([\d.e]+)([^{}]*)\}/g)].map((k) => [+k[2], +k[3], +k[4], +k[5], +k[6], k[1], /isKnob/.test(k[7])]) : [];
      if (l.length) desenhos[m[1].toLowerCase()] = l;
    }
    // os que faltam no programa novo estão em arquivos separados do /v4/
    const apelido = {}; for (const m of v4.matchAll(/\[\w+\.(\w+)\]:"(\w+_keymappings_ui_info)"/g)) (apelido[m[2]] ??= []).push(m[1].toLowerCase()); // vários modelos podem usar o mesmo desenho
    const pedacos = [...new Set([...v4.matchAll(/"\.\/([0-9a-f]{8}\.js)"/g)].map((m) => m[1]))], lidos = {};
    const baixar = async (lista, parar = () => false) => { lista = [...lista]; await Promise.all(Array.from({ length: 6 }, async () => { while (lista.length && !parar()) { const f = lista.shift(); try { lidos[f] ??= await texto(new URL(f, urlV4)); } catch { /* sem este arquivo, o desenho dele fica de fora */ } } })); };
    const indice = () => Object.values(lidos).find((x) => (x.match(/_keymappings_ui_info as/g) || []).length > 100);
    await baixar(pedacos, indice);
    if (indice()) await baixar([...indice().matchAll(/from\s*"\.\/([0-9a-f]{8}\.js)"/g)].map((m) => m[1]));
    for (const x of Object.values(lidos)) for (const m of x.matchAll(/([\w$]+) as (\w+_keymappings_ui_info)/g)) {
      const nomes = (apelido[m[2]] || []).filter((n) => !desenhos[n]); if (!nomes.length) continue;
      const s = declarado(x, m[1], '{'); if (!s) continue;
      const l = [...s.matchAll(/(?:"([^"]+)"|([\w$]+)):\{x:([-\d.e]+),y:([-\d.e]+),width:([\d.e]+),height:([\d.e]+),type:"(\w+)"/g)].map((k) => { const c = k[1] || k[2]; return [HID[c.replace(/_\d$/, '')] ?? -1, +k[3], +k[4], +k[5], +k[6], c, k[7] === 'knob']; });
      if (l.length) nomes.forEach((n) => { desenhos[n] = l; });
    }

    diz('3/4 lendo o mapa de fábrica de cada modelo…');
    const mapas = {};
    for (const m of novo.matchAll(/([\w$]+)=Object\.freeze\(Object\.defineProperty\(\{__proto__:null,([A-Za-z]\w*):([\w$]+)\}/g)) {
      const a = novo.lastIndexOf(`class ${m[3]} `, m.index); if (a < 0 || m.index - a > 60000) continue;
      const q = novo.slice(a, m.index).match(/"?defaultMatrix"?\s*[,=:]\s*\[([\d,]+)\]/); if (q) mapas[m[2].toLowerCase()] = q[1].split(',').map(Number);
    }
    const aparelhos = new Map(); // o mesmo número pode aparecer duas vezes: fica o primeiro
    for (const m of v4.matchAll(/id:([\de]+),vid:[\de]+,pid:[\de]+,keyLayout:\w+\.(\w+),name:"([^"]+)"/g)) if (!aparelhos.has(+m[1])) aparelhos.set(+m[1], { desenho: m[2].toLowerCase(), nome: m[3] });

    diz('4/4 casando cada tecla do desenho com o lugar dela no teclado…');
    const bytes = (n) => (n <= 255 ? [0, 0, n, 0] : [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]).join();
    const modelos = {}, semDesenho = [], semMapa = [];
    for (const [id, d] of aparelhos) {
      const g = desenhos[d.desenho], m = mapas[d.nome.toLowerCase()];
      if (!g) { semDesenho.push(id); continue; } if (!m) { semMapa.push(id); continue; }
      const lugares = []; for (let i = 0; i < m.length; i += 4) lugares.push(m.slice(i, i + 4).join());
      const usados = new Set(), l = g.map((k) => { const b = bytes(k[0]), i = lugares.findIndex((x, j) => x === b && !usados.has(j)); if (i >= 0) usados.add(i); return i; });
      modelos[id] = { desenho: d.desenho, lugares: l, sobram: lugares.flatMap((x, j) => (x !== '0,0,0,0' && !usados.has(j) ? [j] : [])) };
    }
    const usadosD = new Set(Object.values(modelos).map((m) => m.desenho)), saida = { formato: 'madcatpaws-layouts-qmk', versao: 1, data: new Date().toISOString(), desenhos: Object.fromEntries(Object.entries(desenhos).filter(([k]) => usadosD.has(k))), modelos, semDesenho, semMapa };
    const n = Object.keys(modelos).length, certos = Object.values(modelos).filter((m) => m.lugares.every((x) => x >= 0)).length, g84 = modelos[2959];
    if (!n) throw new Error('nenhum modelo encontrado: o site deve ter mudado');
    diz(`pronto: ${n} modelos, ${usadosD.size} desenhos, ${certos} com todas as teclas casadas. Sem desenho: ${semDesenho.length}. G84 HE: ${g84 ? g84.lugares.filter((x) => x >= 0).length + ' de ' + g84.lugares.length + ' teclas' : 'não achado'}.`);
    window.madcatLayouts = saida;
    if (window.madcatSemBaixar) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(saida)], { type: 'application/json' })); a.download = 'layouts-qmk.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    diz('baixou "layouts-qmk.json". Envie esse arquivo no chat.');
  } catch (e) { diz('parou:', e?.message || e, '. Copie esta mensagem e envie no chat.'); }
})();
