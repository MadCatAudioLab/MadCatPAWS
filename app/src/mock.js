// teclado simulado (abrir o site com ?demo) — só para ver a interface sem hardware
const ROWS60 = [
  [[41,1],[30,1],[31,1],[32,1],[33,1],[34,1],[35,1],[36,1],[37,1],[38,1],[39,1],[45,1],[46,1],[42,2]],
  [[43,1.5],[20,1],[26,1],[8,1],[21,1],[23,1],[28,1],[24,1],[12,1],[18,1],[19,1],[47,1],[48,1],[49,1.5]],
  [[57,1.75],[4,1],[22,1],[7,1],[9,1],[10,1],[11,1],[13,1],[14,1],[15,1],[51,1],[52,1],[40,2.25]],
  [[225,2.25],[29,1],[27,1],[6,1],[25,1],[5,1],[17,1],[16,1],[54,1],[55,1],[56,1],[229,2.75]],
  [[224,1.25],[227,1.25],[226,1.25],[44,6.25],[230,1.25],[61697,1.25],[101,1.25],[228,1.25]],
];
// ?demo&vgn: VGN Flash Extreme, como no relato de 26/12/2026 (21 efeitos, um LED por tecla, nomes de perfil em chinês). [código, largura, vão antes]
const VGN = new URLSearchParams(location.search).has('vgn');
const ROWS_VGN = [
  [[41,1],[58,1,.25],[59,1],[60,1],[61,1],[62,1,.25],[63,1],[64,1],[65,1],[66,1,.25],[67,1],[68,1],[69,1],[70,1,.25],[76,1]],
  [[53,1],...ROWS60[0].slice(1),[73,1]],
  [...ROWS60[1],[75,1]],
  [...ROWS60[2],[78,1]],
  [...ROWS60[3].slice(0,-1),[229,1.75],[82,1]],
  [[224,1.25],[227,1.25],[226,1.25],[44,6.25],[230,1.25],[61697,1.25],[80,1,.5],[81,1],[79,1]],
];
// colunas como no MK60 de verdade: há lugares sem tecla na memória
const COLUNAS = { 3: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13], 4: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13], 5: [0, 1, 2, 6, 10, 11, 12, 13] }, naLinha = (r, c) => (VGN || !COLUNAS[r] ? c : COLUNAS[r].indexOf(c));
const KNOB = +(new URLSearchParams(location.search).get('knob') ?? 0); // ?demo&knob=1 (até 3): knob, como o teclado o informa; quantos lugares ele usa é suposição
const W2R = { 1: 1, 1.25: 2, 1.5: 3, 1.75: 4, 2: 5, 2.25: 6, 2.5: 7, 2.75: 8, 6.25: 9 };
// ?lat=N: responde em N ms (padrão 5). Abaixo de 5 ms o setTimeout do navegador é impreciso: espera pelo relógio.
const LAT = Number(new URLSearchParams(location.search).get('lat') ?? 5);
const wait = (v) => new Promise((r) => {
  if (LAT >= 5) return setTimeout(() => r(structuredClone(v)), LAT);
  const fim = performance.now() + LAT, c = new MessageChannel();
  c.port1.onmessage = () => { if (performance.now() < fim) c.port2.postMessage(0); else { c.port1.close(); r(structuredClone(v)); } };
  c.port2.postMessage(0);
});

export function createMock(hid) {
  const styles = [], codes = [];
  for (let r = 0; r < 6; r++) {
    const row = (VGN ? ROWS_VGN[r] : ROWS60[r - 1]) || []; // no MK60 as fileiras são 1 a 5
    let x = 0;
    styles.push(Array.from({ length: 21 }, (_, c) => {
      const k = row[naLinha(r, c)];
      if (!k) return { row: 0, col: 0, ratio: 0, type: 'key' };
      x += k[2] ?? 0;
      const s = { row: r, col: x, ratio: W2R[k[1]], type: 'key' };
      x += k[1];
      return s;
    }));
    if (r === 0 && KNOB) for (let c = 14; c < 14 + KNOB; c++) styles[0][c] = { row: VGN ? 0 : 1, col: 15.25, ratio: 12, type: 'knob' };
    codes.push(Array.from({ length: 21 }, (_, c) => row[naLinha(r, c)]?.[0] ?? (r === 0 && c >= 14 && c < 14 + KNOB ? [0x20e2, 0x20e9, 0x20ea][c - 14] : 0)));
  }
  const layers = [codes, codes.map((r) => r.map(() => 1)), codes.map((r, i) => r.map((_, c) => (i === (VGN ? 0 : 1) && c >= 1 && c <= 4 ? 0xf204 + c : 1))), codes.map((r) => r.map(() => 1))];
  const fabrica = structuredClone(layers);
  const perf = {}, adv = {}, macros = {}; let caiu = false;
  const MODES = ['NONE', 'DKS', 'MPT', 'MT', 'TGL', 'END', 'SOCD', 'RS'];
  const setAdv = (m) => ({ row, col, data }) => {
    if (!m) delete adv[`${row}-${col}`];
    else adv[`${row}-${col}`] = { row, col, mode: m, data: m === 2 ? { ...data, dbs: data.dbs.map((v) => v * 1000) } : structuredClone(data) };
    if (m === 7) adv[`${data.row2}-${data.col2}`] = { row: data.row2, col: data.col2, mode: 7, data: { ...data, row2: row, col2: col, kcs: [...data.kcs].reverse() } };
    return wait({});
  };
  const wave = (row) => Array.from({ length: 21 }, (_, c) => Math.max(0, Math.round(3400 * Math.sin(Date.now() / 700 + row + c * 0.7) - 1700)));
  const base = { area: 'Keyboard', open: 'Open', mode: 1, luminance: 60, speed: 20, direction: 'Forward', selectStaticColor: 0 };
  // ?demo&deco=1x38x5,2x10x8 simula luzes decorativas: linhas x colunas x efeitos
  const deco = (new URLSearchParams(location.search).get('deco') || '').split(',').filter(Boolean).map((t, i) => {
    const [rows, cols, count = 5] = t.split('x').map(Number);
    return { rows, cols, count, base: { area: `Decorate${i + 1}`, open: 'Close', mode: 0, luminance: 80, speed: 80, direction: 'Forward', selectStaticColor: 0 }, leds: Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ R: 0, G: 0, B: 0, isCustom: false }))) };
  });
  const baseDe = (a) => (a?.startsWith('Decorate') ? deco[a.slice(8) - 1].base : base);
  // ?demo&paws simula o firmware modificado (cores do Caps e da Fn); só ?demo, o original
  const outro = new URLSearchParams(location.search).has('outro'); // outro modelo, para testar as travas
  const paws = new URLSearchParams(location.search).has('paws');
  const ae64 = new URLSearchParams(location.search).has('ae64'); // ?demo&paws&ae64: AE64 Pro com o patch completo; &funcoes=1 simula um porte que só tem tap/hold (o índice 30 diz o que existe)
  const pawsCores = [[255, 255, 255], [0, 255, 255], [255, 255, 0], [255, 0, 0], [255, 0, 255], [255, 255, 255], [0, 255, 0], [0, 0, 0]].map((c) => [...c, 255]);
  const pawsAviso = Object.fromEntries(Array.from({ length: 21 }, (_, i) => [i + 9, i < 4 ? [0, 0, 255, 255] : i < 8 ? [1, 50, 25, 0] : [0, 0, 0, 0]])), pawsEfeito = {};
  let pawsMouse = [32, 3, 15, 0]; // 800 DPI, roda 15, constante
  let calDesde = 0;
  const calTeclas = codes.flatMap((r, i) => r.map((v, c) => (v ? `${i}-${c}` : null)).filter(Boolean)), calTempo = () => (Date.now() - calDesde) / 1000;
  const calFundo = (r, c) => { const t = calTempo(), f = t % 1; return calDesde && calTeclas[Math.floor(t)] === `${r}-${c}` ? Math.round(3400 * Math.min(1, Math.max(0, f < 0.3 ? 0 : f < 0.4 ? (f - 0.3) * 10 : f < 0.8 ? 1 : (0.9 - f) * 10))) : 0; };
  const demoFundo = (r, c) => { const t = Date.now() / 2000, f = t % 1; return calTeclas[(Math.floor(t) * 7) % calTeclas.length] === `${r}-${c}` ? Math.round(3400 * (r === 2 ? Math.max(0, Math.min(1, f * 4, (0.95 - f) * 4)) * (0.7 + 0.3 * Math.sin(f * 25)) : Math.max(0, Math.sin(f * Math.PI * 1.2)))) : 0; };
  const demoSobe = (r) => r === 2 && Math.cos(((Date.now() / 2000) % 1) * 25) > 0;
  const FW = Number(new URLSearchParams(location.search).get('fw') ?? 18), pawsOrdem = {}; let pawsCiclo = 7;
  const ouvintes = {}; let trocou = -1e9;
  window.__teclaReset = () => { fabrica.forEach((l, i) => { layers[i] = structuredClone(l); }); for (const o of [perf, adv, macros]) for (const k in o) delete o[k]; custom.flat().forEach((c) => Object.assign(c, { R: 255, G: 255, B: 255, isCustom: false })); perfil = 'Config1'; (ouvintes.switchConfig || []).forEach((f) => f({ key: 'Config1' })); }; // padrão de fábrica pela tecla
  window.__teclaPerfil = (k) => { perfil = k; trocou = performance.now(); (ouvintes.switchConfig || []).forEach((f) => f({ key: k })); }; // trocar de perfil pela tecla do teclado
  const pawsSticky = {}; // por perfil: 800 ms, nada selecionado
  const pawsZona = {}; let perfil = 'Config1'; // a zona é salva por perfil, padrão 1 (sul)
  const custom = codes.map((r) => r.map(() => ({ R: 255, G: 255, B: 255, isCustom: false })));
  const palette = { staticColors: ['#ffffff', '#ff6600', '#ff0000', '#00ff00', '#ffff00', '#0000ff', '#ff00ff', '#ffffff'].map((h) => ({ R: parseInt(h.slice(1, 3), 16), G: parseInt(h.slice(3, 5), 16), B: parseInt(h.slice(5, 7), 16) })) };
  return {
    getDevices: async () => [{ id: 'demo', productName: VGN ? 'VGN Flash Keyboard' : ae64 ? 'AE64 Pro' : outro ? 'Outro modelo' : 'Teclado demo (60%)', vendorId: 0x1ca6, productId: VGN ? 0x0103 : ae64 ? 0x300a : outro ? 0x0a24 : 0x1504 }],
    init: async () => ({}),
    closeDevice: async () => {},
    getDevicesInfo: () => caiu ? (caiu = false, Promise.reject(new Error('sem resposta'))) : wait({ runModeVersion: hid?.est.gravando ? 255 : 0, type: 1, subType: 0, boardId: VGN ? 0x10003 : ae64 ? 0x0030000a : outro ? 0x00990001 : 1376260, appVersion: '2.0.5.0', pcbVersion: '1-0-0-0', sn: '5481880675170515542348' }),
    getConfigList: () => wait({ total: 4, list: ['Config1', 'Config2', 'Config3', 'Config4'] }),
    getConfigName: (i) => wait((VGN ? ['配置一', '配置二', '配置三', '配置四'] : ['ColemakDH', 'Valorant', 'Qwerty', 'Empty'])[i]),
    getConfig: () => wait({ key: 'Config1', value: 0 }),
    setConfig: (k) => { perfil = k; trocou = -1e9; return wait({ key: k }); },
    setConfigName: () => wait({}),
    getKeyLayoutStyle: ({ row }) => wait({ keyLayoutStyle: styles[row] }),
    getKeyLayout: ({ layer, row }) => wait({ layer, row, keyboardLayout: layers[layer][row] }),
    setKeyCode: ({ layer, row, col, keycode }) => { layers[layer][row][col] = keycode; return wait({}); },
    getSystemType: () => wait({ key: 'WIN' }), setSystemType: (k) => wait({ key: k }),
    // ?reset=recusa (o firmware não aceita) · cai (não responde e some por uma leitura)
    GFSRestore: () => {
      const jeito = new URLSearchParams(location.search).get('reset');
      if (jeito === 'recusa') return wait({ value: 255 });
      fabrica.forEach((l, i) => { layers[i] = structuredClone(l); });
      for (const o of [perf, adv, macros]) for (const k in o) delete o[k];
      if (jeito === 'cai') { caiu = true; return Promise.reject(new Error('sem resposta')); }
      return wait({ key: 'All', value: 0 });
    },
    getRtPrecision: () => wait({ min: +(new URLSearchParams(location.search).get('passo') ?? 0.001) }),
    getPerformance: ({ row, col }) => wait((perf[`${row}-${col}`] ||= VGN ? { mode: 0, normalPress: 2, normalRelease: 2, rtFirstTouch: 0.5, rtPress: 0.3, rtRelease: 0.3, pressDeadStroke: 0.2, releaseDeadStroke: 0.2, axis: 0, calibrate: 0, axisV2Id: 8337, axisRangeMax: 3400, axisCoefficient: 17536 } : { mode: row === 2 ? 1 : 0, normalPress: 1.8, normalRelease: 1.8, rtFirstTouch: 0.5, rtPress: 0.3, rtRelease: 0.3, pressDeadStroke: 0.1, releaseDeadStroke: 0.1, axis: 0, calibrate: 0, axisV2Id: 12336, axisRangeMax: 3500, axisCoefficient: 22000 })),
    setPerformance: (p) => { perf[`${p.row}-${p.col}`] = p; return wait(p); },
    getLightingArea: () => wait({ total: 1 + deco.length, areas: [{ index: 0, count: VGN ? 21 : 20, rows: 6, cols: 21 }, ...deco.map((d, i) => ({ index: i + 1, count: d.count, rows: d.rows, cols: d.cols }))] }),
    getDoubleLighting: () => wait({ doubleLighting: new URLSearchParams(location.search).has('simples') || VGN ? 0 : 1 }),
    getLightingBase: (p) => wait(baseDe(p.area)), setLightingBase: (p) => { (window.__luz ||= []).push(p); return wait(Object.assign(baseDe(p.area), p.data)); },
    // apagada, responde "nada pintado", como o MK60
    getDecorate1Custom: ({ area }) => { const d = deco[area.slice(8) - 1]; return wait(d.base.open === 'Close' ? d.leds.map((r) => r.map(() => ({ R: 0, G: 0, B: 0, isCustom: false }))) : d.leds); },
    setDecorate1Custom: async (p) => { (window.__deco ||= []).push(structuredClone(p)); deco[p.area.slice(8) - 1].leds = structuredClone(p.data); return [wait({})]; },
    getLightingPalette: () => wait(palette), setLightingPalette: (p) => wait(p.data),
    getLightingColorCorrection: () => wait({ R: 100, G: 100, B: 100 }), setLightingColorCorrection: (p) => wait(p.data),
    deviceBase: { sendData: (p) => {
      if (p[0] === 6) { // tap/hold da v10: guarda os 16 bytes como o teclado
        const id = `${p[2]}-${p[3]}`, r = new Uint8Array(64); r.set(p.slice(0, 4));
        const y = adv[id];
        if (p[1] === 2 && p[4] === 6 && y?.mode === 6) { y.data.fundo = p[14] === 0xa6; r.set(p.slice(4, 21), 4); return wait(r); } // SOCD da v17
        if (p[1] === 1 && y?.mode === 6) { const d = y.data; r.set([6, d.row2, d.col2, ...d.kcs.flatMap((c) => [c & 255, c >> 8]), d.delay & 255, d.delay >> 8, d.socdMode, paws && d.fundo ? 0xa6 : 0], 4); return wait(r); }
        if (p[1] === 2) {
          if (!paws || p[16] !== 0xa5) { r[4] = 0xff; return wait(r); }
          adv[id] = { row: p[2], col: p[3], mode: 3, cru: [...p.slice(5, 21)], data: { kcs: [p[5] | (p[6] << 8), p[7] | (p[8] << 8)], time: p[9] | (p[10] << 8) } };
        }
        const x = adv[id]; r[4] = p[1] === 2 ? 0 : x?.mode ?? 0; if (x?.cru) r.set(x.cru, 5);
        return wait(r);
      }
      const r = new Uint8Array(64); r.set(p.slice(0, 6));
      if (paws && p[6] < 8) { if (!p[7]) pawsCores[p[6]] = [...p.slice(2, 6)]; r.set(pawsCores[p[6]], 2); r[6] = p[6]; r[7] = 0x4d; }
      if (paws && p[6] === 8) { if (!p[7] && p[2] >= 1 && p[2] <= 3) { pawsZona[perfil] = p[2]; pawsEfeito[perfil] = p[3]; } r[2] = pawsZona[perfil] ?? 1; r[3] = pawsEfeito[perfil] ?? 0; r[6] = 8; r[7] = 0x4d; }
      if (paws && p[6] === 30 && p[7]) { r[2] = Number(new URLSearchParams(location.search).get('fw') ?? (ae64 ? 10 : 18)); if (!ae64 && FW >= 16) r[4] = FW >= 17 ? 3 : 1; r[3] = Number(new URLSearchParams(location.search).get('funcoes') ?? (ae64 ? 15 : FW >= 15 ? 255 : FW >= 14 ? 127 : Number(new URLSearchParams(location.search).get('fw')) === 13 ? 63 : 31)); r[6] = 30; r[7] = 0x4d; }
      if (paws && p[6] >= 9 && p[6] <= 29) { if (!p[7]) pawsAviso[p[6]] = [...p.slice(2, 6)]; r.set(pawsAviso[p[6]], 2); r[6] = p[6]; r[7] = 0x4d; }
      if (paws && p[6] >= 31 && p[6] <= 43) { const e = (pawsAviso[perfil] ||= {}); if (!p[7]) e[p[6]] = [...p.slice(2, 6)]; r.set(e[p[6]] ?? [0, 0, 0, 0], 2); r[6] = p[6]; r[7] = 0x4d; }
      if (paws && p[6] === 44) { if (!p[7]) pawsMouse = [...p.slice(2, 6)]; r.set(pawsMouse, 2); r[6] = 44; r[7] = 0x4d; }
      if (paws && p[6] === 46) { // padrão capturado, como a v13
        const m = (window.__padrao ||= {})[perfil] ||= { b: new Uint8Array(8192).fill(255), on: false, modo: -1 }, tem = m.b[0] === 0x50, o = p[4] | (p[5] << 8), n = p[3]; let ok = true; r[6] = 46;
        if (p[7]) { const v14 = FW >= 14, sim = tem && m.on && m.modo === base.mode; r[2] = tem | (m.on << 1) | ((sim && (!v14 || base.open !== 'Close')) << 2) | ((sim && v14) << 3) | (FW >= 15 ? ((String.fromCharCode(...m.b.slice(8184, 8188)) === 'PEF2') << 4) | (!!m.segue << 5) : 0); }
        else if (p[2] === 0) { m.b.fill(255); m.on = false; } else if (p[2] === 3) m.on = false; else if (p[2] === 2) { ok = tem; if (tem) { m.on = true; m.segue = p[3] & 1; m.modo = base.mode; } }
        else if (!n || n > 56 || n & 7 || o & 7 || o + n > 8192 || (p[2] === 1 && m.on)) ok = false; else { if (p[2] === 1) for (let i = 0; i < n; i++) m.b[o + i] &= p[8 + i]; r.set(m.b.slice(o, o + n), 8); }
        if (ok) r[7] = 0x4d; else r[2] = 0xff;
      }
      if (paws && FW >= 15 && p[6] === 47) { if (!p[7]) pawsOrdem[perfil] = [p[2], p[3], p[4], 0]; r.set(pawsOrdem[perfil] ?? [0, 0, 0, 0], 2); r[6] = 47; r[7] = 0x4d; }
      if (paws && !ae64 && FW >= 16 && p[6] === 48) { const ok = p[7] || (p[2] >= 1 && p[2] <= 7); if (!p[7] && ok) pawsCiclo = p[2]; r.set([ok ? pawsCiclo : 255, 0, 0, 0], 2); r[6] = 48; r[7] = ok ? 0x4d : 0; }
      if (paws && p[6] === 45) { if (!p[7]) pawsSticky[perfil] = [...p.slice(2, 6)]; r.set(pawsSticky[perfil] ?? [32, 3, 0, 0], 2); r[6] = 45; r[7] = 0x4d; }
      return wait(r);
    } },
    on: (ev, f) => { (ouvintes[ev] ||= []).push(f); },
    getLightingCustom: () => wait(custom.map((r, l) => r.map((c, i) => {
      if (window.__padrao?.[perfil]?.on) { // como a v17: o padrão salvo vem marcado como pintura e, com a indicação primeiro, fica no quadro zero até ela acabar
        const o = pawsOrdem[perfil], e = pawsAviso[perfil]?.[31], fim = o?.[0] ? (e?.[1] || o[1] || 20) * 100 : 0, t = Math.max(0, performance.now() - trocou - fim);
        return { R: 255, G: Math.round(110 + 100 * Math.sin(t / 300 + i * 0.6 + l)), B: 0, isCustom: true };
      }
      if (window.__externo ?? new URLSearchParams(location.search).has('externo')) { const v = Math.sin(Date.now() / 300 + i * 0.6 + l); return { R: 255, G: Math.round(110 + 100 * v), B: 0, isCustom: true }; } // programa no computador (05 05): vem marcado como pintura, também com o RGB desligado
      if (base.open === 'Close') return { R: 0, G: 0, B: 0, isCustom: false }; // igual ao MK60
      if (c.isCustom) return { ...c };
      const t = Date.now() / 600 + i * 0.42, ch = (o) => Math.round(127 + 127 * Math.sin(t + o)); // arco-íris em movimento
      return { R: ch(0), G: ch(2.1), B: ch(4.2), isCustom: false };
    }))), setLightingCustom: ({ data }) => { data.forEach((r, i) => r.forEach((c, j) => { if (custom[i]?.[j]) custom[i][j] = { ...c }; })); return wait({}); },
    getMacroSpaceInfo: () => wait({ macroCount: 16, macroNumber: 960 }),
    getMacroMode: ({ macroId }) => wait({ macroId, mode: 0, valid: false, actNum: 0, repNum: 1, ...macros[macroId]?.head }),
    getMacroData: ({ macroId, offset }) => wait({ macros: macros[macroId]?.data?.slice(offset * 15, offset * 15 + 15) ?? [] }),
    // como o firmware: ignora ações de macro sem tamanho e esvazia o macro que não cabe nas 960 (medido no MK60 2.0.9.0)
    setMacroData: ({ macroId, offset, actions }) => { const m = macros[macroId]; if (m?.head?.valid) m.data.splice(offset * 15, 15, ...actions); return wait({}); },
    setMacroMode: ({ macroId, ...head }) => { const usadas = Object.entries(macros).reduce((t, [i, m]) => t + (+i === macroId ? 0 : m.head.actNum), 0), cabe = head.valid && usadas + head.actNum <= 960; macros[macroId] = cabe ? { head: { ...head, valid: true }, data: Array.from({ length: head.actNum }, (_, i) => macros[macroId]?.data[i] ?? { status: 0, delay: 0, keyCode: 0 }) } : { head: { valid: false, actNum: 0, mode: 0, repNum: 0 }, data: [] }; return wait({}); },
    getAxisList: () => wait({ total: 0, list: [] }),
    getDefaultKeyLayout: ({ system, fn, row }) => wait(new URLSearchParams(location.search).has('semfabrica') ? { system, fn, row, keyCodes: Array(21).fill(0) } : { system, fn, row, keyCodes: [...fabrica[fn][row]] }),
    getHigherKey: ({ row, col }) => { const { cru, ...z } = adv[`${row}-${col}`] ?? { row, col, mode: 0 }, x = structuredClone(z); if (x.mode === 6) delete x.data.fundo; return wait(x); },
    ...Object.fromEntries(MODES.map((n, i) => [`setHigherKey${n}`, setAdv(i)])),
    setHigherKeySOCD: ({ row, col, row2, col2, kcs, delay, socdMode }) => {
      adv[`${row}-${col}`] = { row, col, mode: 6, data: { row2, col2, kcs, delay, socdMode } };
      adv[`${row2}-${col2}`] = { row: row2, col: col2, mode: 6, data: { row2: row, col2: col, kcs: [...kcs].reverse(), delay, socdMode: [0, 2, 1, 3][socdMode] } };
      return wait([]);
    },
    // calibração: "aperta" uma tecla por segundo, na ordem; status 0 nunca, 1 calibrada antes, 2 calibrada agora
    calibrationStart: () => { calDesde = Date.now(); return wait({ key: 'Open' }); }, calibrationEnd: () => { calDesde = 0; return wait({ key: 'Close' }); },
    getCalibrationStatus: ({ row }) => wait({ row, data: codes[row].map((_, c) => (calDesde && calTeclas.indexOf(`${row}-${c}`) >= 0 && calTeclas.indexOf(`${row}-${c}`) < calTempo() - 0.6 ? 2 : row === 4 && c === 0 ? 0 : 1)) }),
    getADCSample: ({ row }) => wait({ row, data: codes[row].map((v, c) => (v ? 2300 + ((row * 31 + c * 17) % 100) - Math.round(calFundo(row, c) * 0.44) : 0)) }),
    getRoute: ({ row }) => wait({ row, data: codes[row].map((_, c) => calDesde ? calFundo(row, c) : demoFundo(row, c)) }),
    getKeyStatus: ({ row }) => wait({ row, data: codes[row].map((_, c) => (row === 2 ? demoFundo(row, c) > 500 && demoSobe(row) : demoFundo(row, c) > 1800) ? 2 : 0) }),
    getLightingSleepTime: () => wait(2), setLightingSleepTime: () => wait(0),
    getRateOfReturnList: () => wait({ total: 4, list: ['R8KHz', 'R4KHz', 'R2KHz', 'R1KHz'] }),
    getRateOfReturn: () => wait({ key: 'R8KHz' }), setRateOfReturn: () => wait({}),
  };
}
