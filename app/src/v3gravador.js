// Terceira família: gravação de firmware pelo app. Só no MonsGeek FUN60 Pro (2304). FALTA PROVAR num teclado de verdade.
// O site oficial (qmk.top, monsgeek.com) grava por um programa instalado, não pelo navegador: não há o que capturar. A sequência vem do bootloader do próprio firmware,
// rodando no simulador, e confere com a documentação do projeto ry5088-flasher (dot-agi, licença MIT).
//   normal, 3151:502D: C5 3A, e 7F 55 AA 55 AA: apaga os ajustes (não a calibração) e reinicia no modo de gravação
//   gravação, 3151:502A, página FF01: ao entrar, o bootloader já apaga o firmware. BA C0 pacotes tamanho · blocos crus de 64 bytes, de 0x5000 em diante · BA C2 pacotes soma · resposta AB .. 55 = certo, AA = falhou
// Falhou ou caiu no meio: o teclado continua no modo de gravação, mas é preciso tirar e pôr o cabo antes de recomeçar (sem isso, o bootloader conta o começo novo como dados do antigo). Nesse modo ele NÃO diz que modelo é: por isso só entram arquivos conhecidos, pela SHA-256.
// Tempos e número 502D conferidos com o projeto W-Nana/fun60pro_cfw (MIT), que gravou e voltou ao oficial num 2304 de verdade: 5 ms entre blocos, pausa depois de entrar no modo e resposta AB C0 ao começo.
// A v7 não arma a caixa do bootloader: se um firmware gravado inteiro travar ao ligar, não há volta pelo cabo.
import { montarV3 } from './v3.js';

export const GRAVADOR_V3 = true; // false esconde a tela
export const MODELO_PRO = 2304;
const VID = 0x3151, NORMAIS = [0x502d, 0x5030], BOOT = 0x502a, INICIO = 0x5000, LIMITE = 0x28000, BLOCO = 64;
const CONHECIDOS = {
  '237bbe74f2f718a08bf2b8bb9caf6ca026b86817b6baae6130e0a7794d72a6ac': { nome: 'Oficial 3.09 do FUN60 Pro' },
  // as v1 a v3 não entram: a v2 escreve fora do quadro da luz, e as camadas da v3 têm outros números
  // a v5, com remendos, saiu: a v6 e a v7 são a mesma base reescrita em C, com mais funções. Elas não têm a primeira partida em teste (escolha do Victor)
  '1d4812e2011e7de6c149df316100b4fea87d4de3c6a1e9aacb0db58dd07a30cc': { nome: 'Oficial 3.09 reescrito em C, sem funções novas (FUN60 Pro)', teste: true, semVolta: true },
  '41df5446bbc03b54ec4477b11e3f743990aa03cdebfe70d8b9061b424fddbdaf': { nome: 'MadCatPAWS v7 do FUN60 Pro (sobre a 3.09)', teste: true, semVolta: true },
};
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const u16 = (v) => [v & 255, (v >> 8) & 255], u24 = (v) => [...u16(v), (v >> 16) & 255];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
// aceita o .bin inteiro ou o .pacote do fabricante (comprimido). Joga erro com a explicação, antes de tocar no teclado
export async function examinarFw(dados) {
  let bin = dados;
  if (String.fromCharCode(...bin.slice(INICIO, INICIO + 8)) !== 'AT32F405') try { bin = new Uint8Array(await new Response(new Blob([dados]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch { bin = dados; }
  const f = CONHECIDOS[hex(await crypto.subtle.digest('SHA-256', bin))];
  if (!f) throw new Error('Este arquivo não é um firmware do FUN60 Pro que o app conhece. Nada foi gravado.');
  if (bin.length > LIMITE) throw new Error('O firmware é maior que o espaço do teclado.');
  return { ...f, bin };
}
// os quadros da gravação, na ordem. Só esta função os monta
export function quadros(bin) {
  const im = bin.slice(INICIO), n = Math.ceil(im.length / BLOCO), tudo = new Uint8Array(n * BLOCO).fill(255); tudo.set(im);
  const q = (...b) => { const p = new Uint8Array(BLOCO); p.set(b); return p; };
  return { inicio: q(0xba, 0xc0, ...u16(n), ...u24(im.length)), blocos: Array.from({ length: n }, (_, i) => tudo.slice(i * BLOCO, (i + 1) * BLOCO)), fim: q(0xba, 0xc2, ...u16(n), ...u24(tudo.reduce((s, x) => s + x, 0))) };
}
export const ehBootV3 = (d) => d.vendorId === VID && d.productId === BOOT && !!d.collections?.some((c) => c.usagePage === 0xff01);
export const filtrosBootV3 = [{ vendorId: VID, productId: BOOT, usagePage: 0xff01 }];
export const filtrosNormalV3 = NORMAIS.map((productId) => ({ vendorId: VID, productId, usagePage: 0xffff }));
const ehNormal = (d) => d.vendorId === VID && NORMAIS.includes(d.productId) && !!d.collections?.some((c) => c.usagePage === 0xffff && c.usage === 2);
export class FalhaFw extends Error { constructor(msg, etapa) { super(msg); this.etapa = etapa; } }

const ler = async (dev) => { const v = await dev.receiveFeatureReport(0); let r = new Uint8Array(v.buffer, v.byteOffset, v.byteLength); if (r.length === BLOCO + 1 && !r[0]) r = r.slice(1); return r; };
const perguntar = async (dev, cmd, args = []) => { for (let i = 0; i < 4; i++) { await dev.sendFeatureReport(0, montarV3(cmd, args)); await espera(25); const r = await ler(dev); if (r[0] === cmd) return r; await espera(25); } return null; };
async function achar(hid, serve, ms, escolher, pronto = async () => true) {
  const fim = Date.now() + ms; let pediu = false;
  while (Date.now() < fim) {
    for (const d of (await hid.getDevices()).filter(serve)) { try { if (!d.opened) await d.open(); if (await pronto(d)) return d; } catch {} try { await d.close(); } catch {} }
    if (!pediu && escolher && fim - Date.now() < ms - 4000 && !(await hid.getDevices()).some(serve)) { pediu = true; await escolher(); return achar(hid, serve, ms, null, pronto); } // o Chrome só libera o "novo" teclado depois de um clique
    await espera(250);
  }
  return null;
}

// etapa do erro: 'antes' = nada mudou; 'gravacao' = o teclado precisa receber um firmware inteiro; 'depois' = gravado, só não voltou
export async function gravarFw({ hid, dev, arquivo, passo = () => {}, escolher = null, esperaMs = 25000 }) {
  let etapa = 'antes', c = null; const erro = (m) => new FalhaFw(m, etapa);
  try {
    const { bin, partida } = await examinarFw(arquivo); // de novo, em cima da hora
    passo('entrar', 0);
    const ligados = await hid.getDevices(), normal = !!dev && ehNormal(dev) && ligados.includes(dev);
    let boot = normal ? null : ligados.find(ehBootV3) ?? (dev && ehBootV3(dev) ? dev : null); // com o teclado ligado normalmente, um outro parado no modo de gravação não entra na conta
    if (!boot) {
      if (!normal) throw erro('O teclado não está ligado. Nada foi gravado.');
      c = dev; if (!c.opened) await c.open();
      const r = await perguntar(c, 0x8f);
      if (!r || (r[1] | (r[2] << 8)) !== MODELO_PRO) throw erro('Este teclado não é o FUN60 Pro. Nada foi gravado.');
      await c.sendFeatureReport(0, montarV3(0xc5, [0x3a])); await espera(100);
      etapa = 'gravacao';
      try { await c.sendFeatureReport(0, montarV3(0x7f, [0x55, 0xaa, 0x55, 0xaa])); } catch {} // reinicia na hora: pode nem confirmar
      await espera(800); try { await c.close(); } catch {}
      boot = await achar(hid, ehBootV3, esperaMs, escolher);
      if (!boot) throw erro('O teclado não apareceu no modo de gravação.');
    }
    etapa = 'gravacao'; c = boot; if (!c.opened) await c.open();
    await espera(350); // acabou de ligar: ainda pode estar apagando o programa
    const q = quadros(bin);
    passo('gravar', 0);
    await c.sendFeatureReport(0, q.inicio); await espera(50);
    { let a = null; try { a = await ler(c); } catch {} if (a?.[0] && !(a[0] === 0xab && a[1] === 0xc0)) throw erro('O teclado não aceitou o começo da gravação.'); } await espera(20);
    for (let i = 0; i < q.blocos.length; i++) { await c.sendFeatureReport(0, q.blocos[i]); await espera(5); if (i % 16 === 15) passo('gravar', (i + 1) / q.blocos.length); }
    passo('validar', 1); await espera(50);
    await c.sendFeatureReport(0, q.fim); await espera(100);
    let r = null; try { r = await ler(c); } catch {} // certo: ele reinicia, às vezes antes de responder. Quem confirma é a volta
    if (r?.[0] === 0xab && r[4] === 0xaa) throw erro('A conferência do que foi gravado não bateu.');
    const certo = r?.[0] === 0xab && r[4] === 0x55;
    if (certo) etapa = 'depois';
    try { await c.close(); } catch {} c = null;
    passo('voltar', 1); await espera(1200);
    let info = null;
    c = await achar(hid, ehNormal, esperaMs, escolher, async (d) => { info = await perguntar(d, 0x8f); return !!info && (info[1] | (info[2] << 8)) === MODELO_PRO; });
    if (!c) throw erro(certo ? 'O firmware foi gravado e conferido, mas o teclado não voltou.' : 'O teclado não confirmou a gravação.');
    etapa = 'depois';
    if (partida) { // o firmware só se dá por provado depois de 1 s ligado e de um comando nosso
      let ok = false; for (let i = 0; i < 40 && !ok; i++) { const p = await perguntar(c, 0xd7, [0]); ok = !!p && p[2] === 77 && p[3] === 80 && p[4] >= 4 && !p[17]; if (!ok) await espera(250); }
      if (!ok) throw erro('O teclado voltou, mas o firmware não terminou o teste da primeira partida.');
    }
    passo('pronto', 1);
    return { versao: (info[7] | (info[8] << 8)).toString(16) };
  } catch (e) {
    if (e instanceof FalhaFw) throw e;
    throw erro(`A gravação parou (${e?.message || e}).${etapa === 'antes' ? ' Nada foi gravado.' : ''}`);
  } finally { try { await c?.close(); } catch {} }
}
