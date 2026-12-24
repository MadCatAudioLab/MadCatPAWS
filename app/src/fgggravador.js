// MADLIONS / FGG: gravação de firmware. Sequência gravada do hub oficial em 24/12/2026, com um teclado simulado ligado nele (MAD68 HE RGB, 1.06, 1447 pacotes):
//   96 96 96 98 (32 bytes) põe o teclado no modo de gravação: ele some e volta com outro número (BOOT), interface 00FF uso 1, 64 bytes
//   AA 01 [páginas de 2 KB, 4] [endereço, 4] apaga · AA 02 [0 0 0 1] [endereço] · AA 03 [endereço] [ordem na página] [tamanho] [1 no último da página] [até 54 bytes] · AA 96 encerra
//   o último byte de cada pacote é o "ou" de todos os outros
// NUNCA PROVADO NUM TECLADO. Não se sabe como o teclado avisa um erro: o hub segue em frente com qualquer resposta. Aqui, silêncio para a gravação; a resposta vai para o Log.
// Só a família do NANO68 (arbiter.js) fica de fora: o arquivo dela não diz de que modelo é, e o hub não mostrou como o teclado entra no modo de gravação.
import { VID_FGG, BOOT, MODELOS } from './fggmodelos.js';

const INICIO = 0x08020000, PAGINA = 2048, BLOCO = 54, CABECA = 14;
const be = (b, i, n) => { let v = 0; for (let k = 0; k < n; k++) v = v * 256 + b[i + k]; return v; }, u32 = (v) => [v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255], dorme = (ms) => new Promise((ok) => setTimeout(ok, ms)), hx = (v) => v.toString(16).toUpperCase().padStart(4, '0');

// O arquivo oficial traz: teclado (4), modo de gravação (4), versão (2), tamanho (4), programa e a soma 0x55555555 menos os bytes do programa (4)
export function examinarFgg(b, pid) {
  if (b.length < 1024 || be(b, 0, 2) !== VID_FGG || be(b, 4, 2) !== VID_FGG || be(b, 10, 4) + CABECA + 4 !== b.length) throw new Error('Este arquivo não é um firmware MADLIONS completo.');
  const modelo = be(b, 2, 2), boot = be(b, 6, 2), dados = b.slice(CABECA, -4);
  let soma = 0; for (const x of dados) soma += x;
  if (((0x55555555 - soma) >>> 0) !== be(b, b.length - 4, 4)) throw new Error('O arquivo está corrompido: a soma de verificação não bate.');
  if (modelo !== pid) throw new Error(`Este firmware é do modelo ${hx(modelo)} (${MODELOS.get(modelo)?.nome ?? 'desconhecido'}), e o seu teclado é o ${hx(pid)} (${MODELOS.get(pid)?.nome ?? 'desconhecido'}).`);
  const pilha = dados[3] * 2 ** 24 + dados[2] * 65536 + dados[1] * 256 + dados[0], partida = dados[7] * 2 ** 24 + dados[6] * 65536 + dados[5] * 256 + dados[4];
  if (Math.floor(pilha / 2 ** 20) !== 0x200 || !(partida & 1) || partida < INICIO || partida > INICIO + dados.length) throw new Error('O conteúdo não parece o programa de um teclado.');
  return { modelo, boot, versao: `${b[8].toString(16)}.${b[9].toString(16).padStart(2, '0')}`, dados };
}
export const PIDS_BOOT = [...new Set([...BOOT.values()].map((x) => x.pid))];
export const ehBoot = (d) => d.vendorId === VID_FGG && PIDS_BOOT.includes(d.productId) && !!d.collections?.some((c) => c.usagePage === 0xff && c.usage === 1);

export function* pacotes(dados) {
  const p = (...b) => { const x = new Uint8Array(64); x.set([0xaa, ...b]); x[63] = x.reduce((a, y) => a | y, 0); return x; };
  yield p(1, ...u32(Math.ceil(dados.length / PAGINA)), ...u32(INICIO));
  yield p(2, ...u32(1), ...u32(INICIO));
  for (let pg = 0; pg < dados.length; pg += PAGINA) { const fim = Math.min(pg + PAGINA, dados.length); for (let o = pg, n = 0; o < fim; o += BLOCO, n++) { const parte = dados.slice(o, Math.min(o + BLOCO, fim)); yield p(3, ...u32(INICIO + o), n, parte.length, o + parte.length === fim ? 1 : 0, ...parte); } }
  yield p(0x96);
}
const falha = (m, etapa) => Object.assign(new Error(m), { etapa });
// dev: o teclado ligado, ou já no modo de gravação. `escolher` pede ao navegador a permissão para o modo de gravação, com um clique
export async function gravarFgg({ hid, dev, fw, passo, escolher, log }) {
  let boot = ehBoot(dev) ? dev : null;
  const achar = async () => (await hid.getDevices()).find((d) => ehBoot(d) && d.productId === fw.boot);
  if (!boot) {
    passo('entrar', 0);
    if (!dev.opened) await dev.open();
    const e = new Uint8Array(32); e.set([0x96, 0x96, 0x96, 0x98]);
    try { await dev.sendReport(0, e); } catch (x) { throw falha(`O teclado não aceitou entrar no modo de gravação (${x?.message || x}).`, 'antes'); }
    try { await dev.close(); } catch {}
    for (let k = 0; k < 12 && !boot; k++) { await dorme(250); boot = await achar(); }
    if (!boot) { await escolher(); boot = await achar(); }
    if (!boot) throw falha('O teclado não apareceu no modo de gravação. Tire e ponha o cabo: ele volta ao normal, porque nada foi gravado.', 'antes');
  }
  if (boot.productId !== fw.boot) throw falha('O arquivo é de outro modelo.', 'antes');
  if (!boot.opened) await boot.open();
  let resposta = null, estranhas = 0, i = 0; const ouvir = (ev) => { const b = new Uint8Array(ev.data.buffer, ev.data.byteOffset, ev.data.byteLength); resposta?.(b.slice()); };
  boot.addEventListener('inputreport', ouvir);
  const total = [...pacotes(fw.dados)];
  try {
    for (const p of total) {
      const fim = p[1] === 0x96;
      const r = new Promise((ok, no) => { const t = setTimeout(() => no(falha('O teclado parou de responder.', i ? 'gravacao' : 'antes')), fim ? 1500 : i < 2 ? 15000 : 4000); resposta = (b) => { clearTimeout(t); ok(b); }; });
      r.catch(() => {});
      try { await boot.sendReport(0, p); } catch (x) { if (!fim) throw falha(`A gravação parou (${x?.message || x}).`, i ? 'gravacao' : 'antes'); }
      let b = null; try { b = await r; } catch (x) { if (!fim) throw x; }
      if (b && (i < 3 || fim || (b[0] !== p[0] || b[1] !== p[1]) && estranhas++ < 5)) log(`gravação ${i}: enviou ${[...p.slice(0, 10)].map((x) => x.toString(16).padStart(2, '0')).join(' ')}, recebeu ${[...b.slice(0, 12)].map((x) => x.toString(16).padStart(2, '0')).join(' ')}`);
      passo('gravar', ++i / total.length);
    }
  } finally { boot.removeEventListener('inputreport', ouvir); try { await boot.close(); } catch {} }
  passo('pronto', 1);
}

// o servidor do fabricante diz qual é a versão mais nova e onde ela está; o arquivo é baixado pela própria pessoa
export async function oficialFgg(pid) {
  const b = BOOT.get(pid); if (!b?.pasta) return null;
  try { const j = await (await fetch(`https://api-hub-cloud.atk.pro/firmware/${VID_FGG}/${b.pid}/${b.pasta}`, { signal: AbortSignal.timeout(8000) })).json(), u = new URL(j.data.file); return u.protocol === 'https:' && /(^|\.)atkgear\.com$/.test(u.hostname) ? { versao: String(j.data.version).slice(0, 12), arquivo: u.href } : null; } catch { return null; }
}
