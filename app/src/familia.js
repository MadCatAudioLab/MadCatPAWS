// Qual família de teclado está ligada. Duas etapas: (1) as interfaces USB que ele oferece; (2) a resposta dele à pergunta de identificação.
//   fgg (MADLIONS, hub.fgg.com.cn): interface FF60, src/fgg.js. Só com VID:PID da lista, antes da v3
//   e a família do NANO68, do mesmo hub: página 1, uso 0, src/arbiter.js, e a variação dela nos VGN FLASH68, src/vgn.js · no modo de gravação: página 00FF, src/fgggravador.js
//   aula (HERO e os outros magnéticos do hub.aulacn.com): ver `AULA` abaixo; só com VID:PID da lista
//   v3 (teclados do qmk.top): interface FFFF, src/v3.js. Só depois das outras duas, e só com VID:PID da lista
//   v2 (MK60, AE64 Pro): interface FFB0, SDK keyboard-v2 · v1 (hub.sparklinkplayjoy.com): interface FFA0, pacotes 5C, src/v1.js
// A interface sozinha não basta: o SDK v1 prevê teclado antigo com uma segunda interface FFB0 (animações). Por isso, havendo FFA0, pergunta antes de decidir.
import { deviceFilters } from './devices.js';
import { TecladoV1 } from './v1.js';
import { TecladoV3 } from './v3.js';
import { paresV3 } from './v3modelos.js';
import { ehBootV3, filtrosBootV3 } from './v3gravador.js';
import { TecladoFgg } from './fgg.js';
import { TecladoArb } from './arbiter.js';
import { TecladoVgn, VGN, VID_VGN } from './vgn.js';
import { ehBoot, PIDS_BOOT } from './fgggravador.js';
import { TecladoHero } from './hero.js';
import { VID_HERO, PIDS_HERO } from './aulamodelos.js';
import { TecladoPhoton, PIDS_PHOTON } from './photon.js';
import { TecladoRlw, VID_RLW, PID_RLW } from './rlw.js';
import { TecladoHfd, VID_HFD, MODELOS_HFD } from './hfd.js';
import { MODELOS as FGG, ARB, VID_FGG } from './fggmodelos.js';

// AULA que não são Sparklink: [VID, PIDs, página, uso, classe]
const AULA = [[VID_HERO, PIDS_HERO, 0xff60, 0x61, TecladoHero], ...VID_HFD.map((v) => [v, Object.keys(MODELOS_HFD).map(Number).filter((p) => (p >> 12 === 8) === (v === 0x0c45)), 0xff68, 0x61, TecladoHfd]), [VID_RLW, [PID_RLW], 0xff1b, 0x91, TecladoRlw], [0x38a6, PIDS_PHOTON, 0xff00, 1, TecladoPhoton]];
const aulaDe = (d) => AULA.find(([v, p, pg, u]) => d.vendorId === v && p.includes(d.productId) && d.collections?.some((c) => c.usagePage === pg && c.usage === u));
const V2 = 0xffb0, V1 = 0xffa0, V3 = 0xffff;
const tem = (d, pagina) => !!d.collections?.some((c) => c.usagePage === pagina && c.usage === 1);
const mesmo = (a, b) => a.vendorId === b.vendorId && a.productId === b.productId;

// Lista do hub antigo, lida em 23/12/2026. Os VIDs da Sparklink entram inteiros (o hub faz isso com cinco deles): quem decide é a resposta do teclado.
const V1_VIDS = [0x1ca2, 0x1ca3, 0x1ca4, 0x1ca5, 0x1ca6, 0x1ca7, 0x1ca8, 0x1ca9];
const V1_OUTROS = [[0x1c4f, 0xee88], [0x373b, 0x1089], [0x373b, 0x108a], [0x373b, 0x2039], [0x373b, 0x10b4], [0x373b, 0x205a], [0x373b, 0x109f], [0x373b, 0x10a0], [0x373b, 0x10a1], [0x25aa, 0x1001], [0x8800, 0x0c45]];
export const filtros = [...deviceFilters,
  ...V1_VIDS.map((vendorId) => ({ vendorId, usagePage: V1, usage: 1 })),
  ...V1_OUTROS.map(([vendorId, productId]) => ({ vendorId, productId, usagePage: V1, usage: 1 }))];
const filtrosV3 = paresV3.flatMap(([vendorId, productId]) => [1, 2].map((usage) => ({ vendorId, productId, usagePage: V3, usage })));
const daVgn = (d) => d.vendorId === VID_VGN && VGN.has(d.productId) && !!d.collections?.some((c) => c.usagePage === 1 && c.usage === 0);
const daArb = (d) => d.vendorId === VID_FGG && ARB.has(d.productId) && !!d.collections?.some((c) => c.usagePage === 1 && c.usage === 0);
const daFgg = (d) => daArb(d) || daVgn(d) || ehBoot(d) || d.vendorId === VID_FGG && FGG.has(d.productId) && !!d.collections?.some((c) => c.usagePage === 0xff60 && c.usage === 0x61);
const todosFiltros = [...filtros, ...filtrosBootV3, ...AULA.flatMap(([vendorId, ps, usagePage, usage]) => ps.map((productId) => ({ vendorId, productId, usagePage, usage }))), ...filtrosV3, ...[...FGG.keys()].map((productId) => ({ vendorId: VID_FGG, productId, usagePage: 0xff60, usage: 0x61 })),
  ...[...ARB.keys()].map((productId) => ({ vendorId: VID_FGG, productId, usagePage: 1, usage: 0 })), ...[...VGN.keys()].map((productId) => ({ vendorId: VID_VGN, productId, usagePage: 1, usage: 0 })), ...PIDS_BOOT.map((productId) => ({ vendorId: VID_FGG, productId, usagePage: 0xff, usage: 1 }))];
const daV3 = (d) => paresV3.some(([v, p]) => v === d.vendorId && p === d.productId) && !!d.collections?.some((c) => c.usagePage === V3 && (c.usage === 1 || c.usage === 2) && c.featureReports?.length !== 0);

const conhecido = (d) => filtros.some((f) => f.vendorId === d.vendorId && (f.productId == null || f.productId === d.productId) && tem(d, f.usagePage));
export const interfaces = (lista) => [...new Set(lista.flatMap((d) => [...(d.collections ?? [])].map((c) => c.usagePage.toString(16).toUpperCase().padStart(4, '0'))))].join(', ');

// as interfaces do teclado a usar: o escolhido, ou o primeiro autorizado (os da v2 antes, como sempre foi). Sem nenhum, abre a lista do navegador
export async function acharTeclado(hid, escolhido) {
  let todos = await hid.getDevices(), dev = escolhido;
  const primeiro = (l) => l.find((d) => conhecido(d) && tem(d, V2)) ?? l.find(conhecido) ?? l.find(daFgg) ?? l.find(aulaDe) ?? l.find(daV3) ?? l.find(ehBootV3);
  dev ??= primeiro(todos);
  if (!dev) {
    const novos = await hid.requestDevice({ filters: todosFiltros });
    dev = primeiro(novos);
    todos = [...new Set([...(await hid.getDevices()), ...novos])];
  }
  return dev ? todos.filter((d) => mesmo(d, dev)) : [];
}
export const escolher = async (hid) => { const l = await hid.requestDevice({ filters: todosFiltros }); return l.find(conhecido) ?? l.find(daFgg) ?? l.find(aulaDe) ?? l.find(daV3) ?? l.find(ehBootV3) ?? null; };

// { familia: 'v1', teclado } | { familia: 'v3', teclado } | { familia: 'v2', dev } | { familia: null }. Só lê; na dúvida, null e nada mais é enviado
export async function identificar(lista) {
  for (const d of lista.filter((x) => tem(x, V1))) {
    const teclado = new TecladoV1(d);
    try { await teclado.abrir(); await teclado.identificar(); return { familia: 'v1', teclado }; } catch (e) { await teclado.fechar(); var motivo = e?.message || String(e); }
  }
  const dev = lista.find((x) => tem(x, V2));
  if (dev) return { familia: 'v2', dev, motivo };
  const boot3 = lista.find(ehBootV3); if (boot3) return { familia: 'v3boot', dev: boot3, motivo };
  for (const d of lista.filter(daFgg)) {
    if (ehBoot(d)) return { familia: 'fggboot', dev: d };
    const teclado = daVgn(d) ? new TecladoVgn(d) : daArb(d) ? new TecladoArb(d) : new TecladoFgg(d);
    try { await teclado.abrir(); await teclado.identificar(); return { familia: 'fgg', teclado, motivo }; } catch (e) { await teclado.fechar(); return { familia: null, motivo, motivoFgg: e?.message || String(e) }; }
  }
  for (const d of lista.filter(aulaDe)) {
    const teclado = new (aulaDe(d)[4])(d);
    try { await teclado.abrir(); await teclado.identificar(); return { familia: 'aula', teclado, motivo }; } catch (e) { await teclado.fechar(); return { familia: null, motivo, motivoAula: e?.message || String(e) }; }
  }
  const uso = (d) => (d.collections.some((c) => c.usagePage === V3 && c.usage === 2) ? 0 : 1); // a de uso 2 é a dos comandos; a de uso 1 costuma ser só o curso ao vivo
  for (const d of lista.filter(daV3).sort((a, b) => uso(a) - uso(b))) {
    const teclado = new TecladoV3(d, lista);
    try { await teclado.abrir(); await teclado.identificar(); return { familia: 'v3', teclado, motivo }; } catch (e) { await teclado.fechar(); var motivo3 = e?.message || String(e); }
  }
  return { familia: null, motivo, motivo3 };
}
